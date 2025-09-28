const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

const DIR = path.join(__dirname, '../golong_karet');

const ensureDir = () => { if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true }); };

const getGKaretFiles = () => {
  ensureDir();
  return fs.readdirSync(DIR).filter(f => f.endsWith('.xlsx'));
};

const loadSheet = async (fileName) => {
  const filePath = path.join(DIR, fileName);
  if (!fs.existsSync(filePath)) return { error: 'File tidak ditemukan' };
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const ws = wb.getWorksheet('Data G Karet');
  if (!ws) return { error: 'Worksheet tidak ditemukan' };
  return { wb, ws, filePath };
};

// Add new data rows; lines format: karyawan,BP,qty,Bahan Baku,harga
const addDataToGKaretFile = async (fileName, lines) => {
  try {
    const ctx = await loadSheet(fileName);
    if (ctx.error) return { success:false, message: ctx.error };
    const { wb, ws, filePath } = ctx;

    // Collect current data rows (skip header row 1 and summary rows)
    const dataRows = [];
    ws.eachRow((row, rn) => {
      if (rn > 1) {
        const noCell = row.getCell(1).value;
        const karyawanCell = row.getCell(2).value;
        // Skip if it's a summary row (TOTAL S in column 6) or empty data row
        if (row.getCell(6).value === 'TOTAL S' || (!noCell && !karyawanCell)) {
          return;
        }
        if (noCell || karyawanCell) { // Valid data row
          dataRows.push({
            karyawan: karyawanCell,
            bp: row.getCell(3).value,
            qty: parseInt(row.getCell(4).value,10) || 0,
            bahan: row.getCell(5).value,
            harga: parseInt(row.getCell(6).value,10) || 0
          });
        }
      }
    });

    let added = 0;
    lines.forEach(line => {
      if (!line.trim()) return;
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >=5) {
        const [karyawan, bp, qtyStr, bahan, hargaStr] = parts;
        const qty = parseInt(qtyStr,10) || 0;
        const harga = parseInt(hargaStr,10) || 0;
        dataRows.push({ karyawan, bp, qty, bahan, harga });
        added++;
      }
    });

    if (!added) return { success:false, message:'Tidak ada data valid ditambahkan' };

    // Sort by karyawan (case-insensitive)
    dataRows.sort((a,b)=> (a.karyawan||'').toString().localeCompare((b.karyawan||'').toString(), 'id', { sensitivity:'base' }));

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

    // Re-insert sorted rows with new numbering and total
    dataRows.forEach((r, index) => {
      const total = r.qty * r.harga;
      const row = ws.addRow([]);
      row.getCell(1).value = index + 1; // No
      row.getCell(2).value = r.karyawan; // Karyawan
      row.getCell(3).value = r.bp; // BP
      row.getCell(4).value = r.qty; // Qty
      row.getCell(5).value = r.bahan; // Bahan Baku
      row.getCell(6).value = r.harga; // Harga
      row.getCell(7).value = total; // Total
      
      // Apply formatting
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' }; // No
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }; // Karyawan
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' }; // BP
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' }; // Qty
      row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }; // Bahan
      row.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' }; // Harga
      row.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' }; // Total
      row.getCell(6).numFmt = '"Rp "#,##0';
      row.getCell(7).numFmt = '"Rp "#,##0';
      row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });
    });

    // Add summary row (TOTAL S)
    const grandTotal = dataRows.reduce((sum,r)=> sum + (r.qty * r.harga), 0);
    
    const summaryRow = ws.addRow({});
    summaryRow.getCell(6).value = 'TOTAL S';
    summaryRow.getCell(7).value = grandTotal;
    summaryRow.getCell(7).numFmt = '"Rp "#,##0';
    summaryRow.getCell(6).font = { bold: true };
    summaryRow.getCell(7).font = { bold: true };
    summaryRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
    summaryRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
    [6,7].forEach(ci => {
      const c = summaryRow.getCell(ci);
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });

    // Save
    await wb.xlsx.writeFile(filePath);
    return { success:true, message:`Berhasil menambah ${added} data dan mengurutkan berdasarkan karyawan`, filePath };
  } catch (e) {
    console.error('Error add G Karet:', e);
    return { success:false, message:'Kesalahan saat menambah data' };
  }
};

// Edit existing rowNumber: starting 1 for first data row (row 2 excel)
// updates: { karyawan?, bp?, qty?, bahan?, harga? }
const editGKaretFile = async (fileName, rowNumber, updates) => {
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

    if (updates.karyawan !== undefined) apply(2,'karyawan', updates.karyawan);
    if (updates.bp !== undefined) apply(3,'bp', updates.bp);
    if (updates.qty !== undefined) apply(4,'qty', parseInt(updates.qty,10)||0);
    if (updates.bahan !== undefined) apply(5,'bahan', updates.bahan);
    if (updates.harga !== undefined) apply(6,'harga', parseInt(updates.harga,10)||0);

    // Recalc total if qty or harga changed
    if (updates.qty !== undefined || updates.harga !== undefined) {
      const qty = parseInt(row.getCell(4).value,10)||0;
      const harga = parseInt(row.getCell(6).value,10)||0;
      row.getCell(7).value = qty * harga;
    }

    if (!changes.length) return { success:false, message:'Tidak ada perubahan valid' };

    row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });

    // Recalc grand total & update summary row (TOTAL S)
    let grandTotal = 0;
    ws.eachRow((r, rn) => {
      if (rn === 1) return; // header
      // skip summary row if exists (identified by cell 6 == 'TOTAL S')
      if (r.getCell(6).value === 'TOTAL S') return;
      const noCell = r.getCell(1).value;
      const karyawanCell = r.getCell(2).value;
      if (!noCell && !karyawanCell) return; // empty row
      const t = parseInt(r.getCell(7).value,10) || 0;
      grandTotal += t;
    });

    // Find and update existing summary row, or create new one
    let summaryRow = null;
    ws.eachRow((r, rn) => {
      if (r.getCell(6).value === 'TOTAL S') {
        summaryRow = r;
      }
    });
    
    if (summaryRow) {
      summaryRow.getCell(7).value = grandTotal;
      summaryRow.getCell(7).numFmt = '"Rp "#,##0';
      summaryRow.getCell(6).font = { bold: true };
      summaryRow.getCell(7).font = { bold: true };
      summaryRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
      summaryRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
      [6,7].forEach(ci => {
        const c = summaryRow.getCell(ci);
        c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
      });
    } else {
      summaryRow = ws.addRow({});
      summaryRow.getCell(6).value = 'TOTAL S';
      summaryRow.getCell(7).value = grandTotal;
      summaryRow.getCell(7).numFmt = '"Rp "#,##0';
      summaryRow.getCell(6).font = { bold: true };
      summaryRow.getCell(7).font = { bold: true };
      summaryRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
      summaryRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
      [6,7].forEach(ci => {
        const c = summaryRow.getCell(ci);
        c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
      });
    }

    await wb.xlsx.writeFile(filePath);

    return { success:true, message:`Baris ${rowNumber} diubah: ${changes.join(', ')}`, filePath };
  } catch (e) {
    console.error('Error edit G Karet:', e);
    return { success:false, message:'Kesalahan saat edit data' };
  }
};

module.exports = { getGKaretFiles, addDataToGKaretFile, editGKaretFile };
