const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Ambil daftar file karet
const getKaretFiles = () => {
  const dir = path.join(__dirname, '../karet');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.xlsx'));
};

// Edit file karet
// options: { rowNumber: number, updates: { server?, actual?, fadilah?, tasik? } }
const editKaretFile = async (fileName, options) => {
  try {
    const dir = path.join(__dirname, '../karet');
    const filePath = path.join(dir, fileName);
    if (!fs.existsSync(filePath)) return { success:false, message:'File tidak ditemukan' };

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const ws = workbook.getWorksheet('Data Karet');
    if (!ws) return { success:false, message:'Worksheet tidak ditemukan' };

    // Pastikan baris ada
    const maxDataRow = ws.actualRowCount - 0; // actualRowCount sudah termasuk header
    const dataRowNumber = options.rowNumber + 1; // header = 1, data mulai 2
    if (dataRowNumber < 2 || dataRowNumber > maxDataRow) {
      return { success:false, message:`Baris ${options.rowNumber} tidak ditemukan` };
    }
    const row = ws.getRow(dataRowNumber);
    if (!row || !row.getCell(1).value) return { success:false, message:`Baris ${options.rowNumber} tidak ditemukan` };

    const colMap = { server:3, actual:4, fadilah:5, tasik:6 };
    const changes = [];
    Object.entries(options.updates).forEach(([k,v]) => {
      if (v === undefined || v === null) return;
      const col = colMap[k];
      if (!col) return;
      const oldVal = parseInt(row.getCell(col).value,10) || 0;
      row.getCell(col).value = v;
      changes.push(`${k}: ${oldVal} → ${v}`);
    });

    if (!changes.length) return { success:false, message:'Tidak ada perubahan' };

    // Border ulang baris
    row.eachCell(c => { c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} }; });

    // Simpan dengan retry (antisipasi file sedang dibuka)
    let attempts = 0;
    const maxAttempts = 3;
    while (attempts < maxAttempts) {
      try {
        await workbook.xlsx.writeFile(filePath);
        break;
      } catch (err) {
        attempts++;
        if (err.code === 'EBUSY' && attempts < maxAttempts) {
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
        throw err;
      }
    }

  return { success:true, message:`Baris ${options.rowNumber}: ${changes.join(', ')}` , filePath };
  } catch (e) {
    console.error('Error edit karet:', e);
    return { success:false, message:'Kesalahan saat edit file' };
  }
};

module.exports = { getKaretFiles, editKaretFile };
