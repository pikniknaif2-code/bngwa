const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Ensure directory for golong karet
const ensureGolongKaretDir = () => {
  const dir = path.join(__dirname, '../golong_karet');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

// Generate next filename g karet N.xlsx
const getNextGKaretFilename = (dir) => {
  let counter = 1;
  let name = `g karet ${counter}.xlsx`;
  let fp = path.join(dir, name);
  while (fs.existsSync(fp)) {
    counter++;
    name = `g karet ${counter}.xlsx`;
    fp = path.join(dir, name);
  }
  return { filePath: fp };
};

// Create G Karet Excel (lines: karyawan,BP,qty,BahanBaku,harga)
const createGKaretExcelFile = async (lines = []) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Data G Karet');

  ws.columns = [
    { header: 'No.', key: 'no', width: 5 },
    { header: 'Karyawan', key: 'karyawan', width: 14 }, // diperkecil
    { header: 'BP', key: 'bp', width: 12 }, // diperkecil
    { header: 'Qty', key: 'qty', width: 8 },
    { header: 'Bahan Baku', key: 'bahan', width: 16 },
    { header: 'Harga', key: 'harga', width: 12 },
    { header: 'Total', key: 'total', width: 14 }
  ];

  ws.columns.forEach(c => c.alignment = { vertical: 'middle', horizontal: 'center' });

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E88E5' } };
    cell.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
  });

  let no = 1;
  let grandTotal = 0;
  lines.forEach(l => {
    if (!l.trim()) return;
    const parts = l.split(',').map(p => p.trim());
    if (parts.length >= 5) {
      const [karyawan, bp, qtyStr, bahan, hargaStr] = parts;
      const qty = parseInt(qtyStr, 10) || 0;
      const harga = parseInt(hargaStr, 10) || 0;
      const total = qty * harga;
      grandTotal += total;
      const row = ws.addRow({ no, karyawan, bp, qty, bahan, harga, total });
      row.eachCell(c => c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} });
      no++;
    }
  });

  // Tambah baris TOTAL S (label di kolom Harga / index 6, nilai di kolom Total / index 7)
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

  // Format number columns
  ws.getColumn('harga').numFmt = '"Rp "#,##0';
  ws.getColumn('total').numFmt = '"Rp "#,##0';

  const dir = ensureGolongKaretDir();
  const { filePath } = getNextGKaretFilename(dir);
  await wb.xlsx.writeFile(filePath);
  return filePath;
};

module.exports = { createGKaretExcelFile };
