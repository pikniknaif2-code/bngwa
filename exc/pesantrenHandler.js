const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function createPesantrenExcelFile(fileName) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Pesantren Data');

  // Set column widths
  worksheet.getColumn(1).width = 5;   // No
  worksheet.getColumn(2).width = 12;  // Tanggal
  worksheet.getColumn(3).width = 20;  // Jamaah
  worksheet.getColumn(4).width = 15;  // Pembayaran
  worksheet.getColumn(5).width = 15;  // Jumlah
  worksheet.getColumn(6).width = 12;  // L/BL

  // Create headers
  const headers = ['No', 'Tanggal', 'Jamaah', 'Pembayaran', 'Jumlah', 'L/BL'];
  
  headers.forEach((header, index) => {
    const cell = worksheet.getCell(1, index + 1);
    cell.value = header;
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E88E5' }
    };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' },
      bottom: { style: 'thin' }
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Add totals section (starting from row 3, leaving row 2 empty)
  const totalRow = 3;
  
  // Total Nabung
  const totalNabungCell = worksheet.getCell(totalRow, 4);
  totalNabungCell.value = 'Total Nabung :';
  totalNabungCell.font = { bold: true };
  totalNabungCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };
  
  const totalNabungValueCell = worksheet.getCell(totalRow, 5);
  totalNabungValueCell.value = 0;
  totalNabungValueCell.numFmt = '"Rp "#,##0';
  totalNabungValueCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };

  // Total Cash
  const totalCashCell = worksheet.getCell(totalRow + 1, 4);
  totalCashCell.value = 'Total Cash :';
  totalCashCell.font = { bold: true };
  totalCashCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };
  
  const totalCashValueCell = worksheet.getCell(totalRow + 1, 5);
  totalCashValueCell.value = 0;
  totalCashValueCell.numFmt = '"Rp "#,##0';
  totalCashValueCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };

  // Total Semua
  const totalSemuaCell = worksheet.getCell(totalRow + 2, 4);
  totalSemuaCell.value = 'Total Semua :';
  totalSemuaCell.font = { bold: true };
  totalSemuaCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };
  
  const totalSemuaValueCell = worksheet.getCell(totalRow + 2, 5);
  totalSemuaValueCell.value = 0;
  totalSemuaValueCell.numFmt = '"Rp "#,##0';
  totalSemuaValueCell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
    bottom: { style: 'thin' }
  };

  // Create pesantren folder if it doesn't exist
  const pesantrenDir = path.join(__dirname, '..', 'pesantren');
  if (!fs.existsSync(pesantrenDir)) {
    fs.mkdirSync(pesantrenDir, { recursive: true });
  }

  // Save the file
  const filePath = path.join(pesantrenDir, fileName);
  await workbook.xlsx.writeFile(filePath);
  
  return filePath;
}

module.exports = { createPesantrenExcelFile };
