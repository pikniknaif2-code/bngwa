const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Ensure directory for keuangan
const ensureKeuanganDir = () => {
  const dir = path.join(__dirname, '../keuangan');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

// Generate next filename keuangan N.xlsx
const getNextKeuanganFilename = (dir) => {
  let counter = 1;
  let name = `keuangan ${counter}.xlsx`;
  let fp = path.join(dir, name);
  while (fs.existsSync(fp)) {
    counter++;
    name = `keuangan ${counter}.xlsx`;
    fp = path.join(dir, name);
  }
  return { filePath: fp };
};

// Create Keuangan Excel (lines: PM/PL,nama,alasan,jumlah)
const createKeuanganExcelFile = async (lines = []) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Data Keuangan');

  ws.columns = [
    { header: 'No.', key: 'no', width: 5 },
    { header: 'PM/PL', key: 'type', width: 8 },
    { header: 'Nama', key: 'nama', width: 20 },
    { header: 'Alasan', key: 'alasan', width: 25 },
    { header: 'Jumlah', key: 'jumlah', width: 15 }
  ];

  ws.columns.forEach(c => c.alignment = { vertical: 'middle', horizontal: 'center' });

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E88E5' } };
    cell.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
  });

  let no = 1;
  let totalPM = 0;
  let totalPL = 0;
  
  // Parse and sort lines (PM first, then PL)
  const parsedData = [];
  lines.forEach(l => {
    if (!l.trim()) return;
    const parts = l.split(',').map(p => p.trim());
    if (parts.length >= 4) {
      const [type, nama, alasan, jumlahStr] = parts;
      const jumlah = parseInt(jumlahStr, 10) || 0;
      
      // Validate type (PM or PL)
      const validType = type.toUpperCase();
      if (validType === 'PM' || validType === 'PL') {
        parsedData.push({ type: validType, nama, alasan, jumlah });
      }
    }
  });
  
  // Sort: PM first, then PL
  const pmData = parsedData.filter(d => d.type === 'PM');
  const plData = parsedData.filter(d => d.type === 'PL');
  const sortedData = [...pmData, ...plData];
  
  sortedData.forEach(data => {
    if (data.type === 'PM') {
      totalPM += data.jumlah;
    } else {
      totalPL += data.jumlah;
    }
    
    const row = ws.addRow({ no, type: data.type, nama: data.nama, alasan: data.alasan, jumlah: data.jumlah });
    row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });
    no++;
  });

  // Add summary rows
  const totalHasil = totalPM - totalPL;
  
  // Add empty row for spacing
  ws.addRow({});
  
  // TOTAL PM row
  const totalPMRow = ws.addRow({});
  totalPMRow.getCell(4).value = 'TOTAL PM';
  totalPMRow.getCell(5).value = totalPM;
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
  totalHasilRow.getCell(4).font = { bold: true };
  totalHasilRow.getCell(5).font = { bold: true };
  totalHasilRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
  totalHasilRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
  [4,5].forEach(ci => {
    const c = totalHasilRow.getCell(ci);
    c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
  });

  // Format number column
  ws.getColumn('jumlah').numFmt = '"Rp "#,##0';
  totalPMRow.getCell(5).numFmt = '"Rp "#,##0';
  totalPLRow.getCell(5).numFmt = '"Rp "#,##0';
  totalHasilRow.getCell(5).numFmt = '"Rp "#,##0';

  const dir = ensureKeuanganDir();
  const { filePath } = getNextKeuanganFilename(dir);
  await wb.xlsx.writeFile(filePath);
  return filePath;
};

module.exports = { createKeuanganExcelFile };
