const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Ensure KARET dir
const ensureKaretDir = () => {
  const dir = path.join(__dirname, '../karet');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

// Get next sequential filename for karet data
const getNextKaretFilename = (dir) => {
  let counter = 1;
  let filename = `karet ${counter}.xlsx`;
  let fp = path.join(dir, filename);
  while (fs.existsSync(fp)) {
    counter++;
    filename = `karet ${counter}.xlsx`;
    fp = path.join(dir, filename);
  }
  return { filename, filePath: fp };
};

// Create Karet Excel file
// dataLines: array of lines "barang,server,actual,fadilah,tasik"
const createKaretExcelFile = async (dataLines = []) => {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Data Karet');

  ws.columns = [
    { header: 'No.', key: 'no', width: 5 },
    { header: 'Barang', key: 'barang', width: 25 },
    { header: 'Server', key: 'server', width: 10 },
    { header: 'Actual', key: 'actual', width: 10 },
    { header: 'Fadilah', key: 'fadilah', width: 10 },
    { header: 'Tasik', key: 'tasik', width: 10 }
  ];

  // Alignment
  ws.columns.forEach(c => { c.alignment = { vertical: 'middle', horizontal: 'center' }; });

  // Header style (blue, white, bold, border)
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E88E5' } };
    cell.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
  });

  let rowNumber = 1;
  dataLines.forEach(line => {
    if (!line.trim()) return;
    const parts = line.split(',').map(p => p.trim());
    if (parts.length >= 5) {
      const [barang, serverStr, actualStr, fadilahStr, tasikStr] = parts;
      const row = ws.addRow({
        no: rowNumber,
        barang,
        server: parseInt(serverStr, 10) || 0,
        actual: parseInt(actualStr, 10) || 0,
        fadilah: parseInt(fadilahStr, 10) || 0,
        tasik: parseInt(tasikStr, 10) || 0
      });
      row.eachCell(cell => {
        cell.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
      });
      rowNumber++;
    }
  });

  const dir = ensureKaretDir();
  const { filePath } = getNextKaretFilename(dir);
  await workbook.xlsx.writeFile(filePath);
  return filePath;
};

module.exports = { createKaretExcelFile };
