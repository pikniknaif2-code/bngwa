const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const DIR = path.join(__dirname, '../keuangan');

const ensureDir = () => { if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true }); };

const getKeuanganFiles = () => {
  ensureDir();
  return fs.readdirSync(DIR).filter(f => f.endsWith('.xlsx'));
};

const loadSheet = async (fileName) => {
  const filePath = path.join(DIR, fileName);
  if (!fs.existsSync(filePath)) return { error: 'File tidak ditemukan' };
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.getWorksheet('Data Keuangan');
  if (!ws) return { error: 'Worksheet tidak ditemukan' };
  return { wb, ws, filePath };
};

// Add new data rows; lines format: PM/PL,nama,alasan,jumlah
const addDataToKeuanganFile = async (fileName, lines) => {
  try {
    const ctx = await loadSheet(fileName);
    if (ctx.error) return { success:false, message: ctx.error };
    const { wb, ws, filePath } = ctx;

    // Collect current data rows (skip header and summary rows)
    const dataRows = [];
    ws.eachRow((row, rn) => {
      if (rn > 1) {
        const cellAlasan = row.getCell(4).value;
        const cellJumlah = row.getCell(5).value;
        // Skip if it's a summary row (TOTAL PM, TOTAL PL, TOTAL HASIL in column 4) or empty data row
        if (cellAlasan === 'TOTAL PM' || cellAlasan === 'TOTAL PL' || cellAlasan === 'TOTAL HASIL' || (!row.getCell(1).value && !row.getCell(2).value)) {
          return;
        }
        if (row.getCell(1).value || row.getCell(2).value) { // Valid data row
          dataRows.push({
            type: row.getCell(2).value,
            nama: row.getCell(3).value,
            alasan: row.getCell(4).value,
            jumlah: parseInt(row.getCell(5).value,10) || 0
          });
        }
      }
    });

    let added = 0;
    lines.forEach(line => {
      if (!line.trim()) return;
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 4) {
        const [type, nama, alasan, jumlahStr] = parts;
        const jumlah = parseInt(jumlahStr,10) || 0;
        const validType = type.toUpperCase();
        if (validType === 'PM' || validType === 'PL') {
          dataRows.push({ type: validType, nama, alasan, jumlah });
          added++;
        }
      }
    });

    if (!added) return { success:false, message:'Tidak ada data valid ditambahkan' };

    // Clear existing data rows (keep header, remove all data and summary)
    let rowsToDelete = [];
    ws.eachRow((row, rn) => {
      if (rn > 1) { // Not header
        rowsToDelete.push(rn);
      }
    });
    
    // Delete from bottom to top to avoid index shifting
    for (let i = rowsToDelete.length - 1; i >= 0; i--) {
      ws.spliceRows(rowsToDelete[i], 1);
    }

    // Sort data so PM rows appear before PL rows
    const pmRows = dataRows.filter(r => r.type === 'PM');
    const plRows = dataRows.filter(r => r.type === 'PL');
    const sortedRows = [...pmRows, ...plRows];

    // Re-insert rows with new numbering
    let totalPM = 0;
    let totalPL = 0;
    sortedRows.forEach((r, index) => {
      if (r.type === 'PM') {
        totalPM += r.jumlah;
      } else {
        totalPL += r.jumlah;
      }
      
      const row = ws.addRow([]);
      row.getCell(1).value = index + 1; // No
      row.getCell(2).value = r.type; // PM/PL
      row.getCell(3).value = r.nama; // Nama
      row.getCell(4).value = r.alasan; // Alasan
      row.getCell(5).value = r.jumlah; // Jumlah
      
      // Apply formatting
      row.getCell(5).numFmt = '"Rp "#,##0';
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
      row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });
    });

    // Add summary rows with spacing
    const totalHasil = totalPM - totalPL;
    
    // Add empty row for spacing
    ws.addRow({});
    
    // TOTAL PM row
    const totalPMRow = ws.addRow({});
    totalPMRow.getCell(4).value = 'TOTAL PM';
    totalPMRow.getCell(5).value = totalPM;
    totalPMRow.getCell(5).numFmt = '"Rp "#,##0';
    totalPMRow.getCell(4).font = { bold: true };
    totalPMRow.getCell(5).font = { bold: true };
    totalPMRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalPMRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalPMRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // TOTAL PL row
    const totalPLRow = ws.addRow({});
    totalPLRow.getCell(4).value = 'TOTAL PL';
    totalPLRow.getCell(5).value = totalPL;
    totalPLRow.getCell(5).numFmt = '"Rp "#,##0';
    totalPLRow.getCell(4).font = { bold: true };
    totalPLRow.getCell(5).font = { bold: true };
    totalPLRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalPLRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalPLRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // TOTAL HASIL row
    const totalHasilRow = ws.addRow({});
    totalHasilRow.getCell(4).value = 'TOTAL HASIL';
    totalHasilRow.getCell(5).value = totalHasil;
    totalHasilRow.getCell(5).numFmt = '"Rp "#,##0';
    totalHasilRow.getCell(4).font = { bold: true };
    totalHasilRow.getCell(5).font = { bold: true };
    totalHasilRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalHasilRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalHasilRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // Save
    await wb.xlsx.writeFile(filePath);
    return { success:true, message:`Berhasil menambah ${added} data keuangan`, filePath };
  } catch (e) {
    console.error('Error add Keuangan:', e);
    return { success:false, message:'Kesalahan saat menambah data' };
  }
};

// Edit existing rowNumber: starting 1 for first data row (row 2 excel)
// updates: { type?, nama?, alasan?, jumlah? }
const editKeuanganFile = async (fileName, rowNumber, updates) => {
  try {
    const ctx = await loadSheet(fileName);
    if (ctx.error) return { success:false, message: ctx.error };
    const { wb, ws, filePath } = ctx;

    const excelRowNumber = rowNumber + 1; // account for header
    const row = ws.getRow(excelRowNumber);
    if (!row || !row.getCell(1).value) return { success:false, message:`Baris ${rowNumber} tidak ditemukan` };

    const changes = [];
    const apply = (col, key, newVal) => {
      const oldVal = row.getCell(col).value;
      row.getCell(col).value = newVal;
      changes.push(`${key}: ${oldVal} → ${newVal}`);
    };

    if (updates.type !== undefined) {
      const validType = updates.type.toUpperCase();
      if (validType === 'PM' || validType === 'PL') {
        apply(2,'PM/PL', validType);
      }
    }
    if (updates.nama !== undefined) apply(3,'nama', updates.nama);
    if (updates.alasan !== undefined) apply(4,'alasan', updates.alasan);
    if (updates.jumlah !== undefined) apply(5,'jumlah', parseInt(updates.jumlah,10)||0);

    if (!changes.length) return { success:false, message:'Tidak ada perubahan valid' };

    // Apply formatting to updated row
    row.getCell(5).numFmt = '"Rp "#,##0';
    row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });

    // Re-sort all data rows to maintain PM-first order
    const allDataRows = [];
    ws.eachRow((r, rn) => {
      if (rn === 1) return; // header
      const cellAlasan = r.getCell(4).value;
      if (cellAlasan === 'TOTAL PM' || cellAlasan === 'TOTAL PL' || cellAlasan === 'TOTAL HASIL') return;
      const noCell = r.getCell(1).value;
      const typeCell = r.getCell(2).value;
      if (!noCell && !typeCell) return; // empty row
      allDataRows.push({
        type: r.getCell(2).value,
        nama: r.getCell(3).value,
        alasan: r.getCell(4).value,
        jumlah: parseInt(r.getCell(5).value,10) || 0
      });
    });
    
    // Sort and rebuild data section
    const pmRows = allDataRows.filter(r => r.type === 'PM');
    const plRows = allDataRows.filter(r => r.type === 'PL');
    const sortedAllRows = [...pmRows, ...plRows];
    
    // Clear all data and summary rows
    let rowsToDelete = [];
    ws.eachRow((r, rn) => {
      if (rn > 1) rowsToDelete.push(rn);
    });
    for (let i = rowsToDelete.length - 1; i >= 0; i--) {
      ws.spliceRows(rowsToDelete[i], 1);
    }
    
    // Re-insert sorted rows
    sortedAllRows.forEach((r, index) => {
      const newRow = ws.addRow([]);
      newRow.getCell(1).value = index + 1;
      newRow.getCell(2).value = r.type;
      newRow.getCell(3).value = r.nama;
      newRow.getCell(4).value = r.alasan;
      newRow.getCell(5).value = r.jumlah;
      newRow.getCell(5).numFmt = '"Rp "#,##0';
      newRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      newRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
      newRow.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
      newRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
      newRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
      newRow.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });
    });

    // Recalc totals from sorted data
    let totalPM = 0;
    let totalPL = 0;
    sortedAllRows.forEach(r => {
      if (r.type === 'PM') {
        totalPM += r.jumlah;
      } else if (r.type === 'PL') {
        totalPL += r.jumlah;
      }
    });

    // Add summary rows
    const totalHasil = totalPM - totalPL;
    
    // Add empty row for spacing
    ws.addRow({});
    
    // TOTAL PM row
    const totalPMRow = ws.addRow({});
    totalPMRow.getCell(4).value = 'TOTAL PM';
    totalPMRow.getCell(5).value = totalPM;
    totalPMRow.getCell(5).numFmt = '"Rp "#,##0';
    totalPMRow.getCell(4).font = { bold: true };
    totalPMRow.getCell(5).font = { bold: true };
    totalPMRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalPMRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalPMRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // TOTAL PL row
    const totalPLRow = ws.addRow({});
    totalPLRow.getCell(4).value = 'TOTAL PL';
    totalPLRow.getCell(5).value = totalPL;
    totalPLRow.getCell(5).numFmt = '"Rp "#,##0';
    totalPLRow.getCell(4).font = { bold: true };
    totalPLRow.getCell(5).font = { bold: true };
    totalPLRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalPLRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalPLRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // TOTAL HASIL row
    const totalHasilRow = ws.addRow({});
    totalHasilRow.getCell(4).value = 'TOTAL HASIL';
    totalHasilRow.getCell(5).value = totalHasil;
    totalHasilRow.getCell(5).numFmt = '"Rp "#,##0';
    totalHasilRow.getCell(4).font = { bold: true };
    totalHasilRow.getCell(5).font = { bold: true };
    totalHasilRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
    totalHasilRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
    [4,5].forEach(ci => {
      const c = totalHasilRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    await wb.xlsx.writeFile(filePath);

    return { success:true, message:`Baris ${rowNumber} diubah: ${changes.join(', ')}`, filePath };
  } catch (e) {
    console.error('Error edit Keuangan:', e);
    return { success:false, message:'Kesalahan saat edit data' };
  }
};

module.exports = { getKeuanganFiles, addDataToKeuanganFile, editKeuanganFile };
