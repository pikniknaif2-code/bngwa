const ExcelJS = require('exceljs');

async function addDataToPesantrenFile(filePath, data) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.getWorksheet(1);

  // Find the next available row (skip header and empty rows, look for totals section)
  let dataRow = 2; // Start from row 2 (after header)
  
  // Find where totals start
  while (dataRow <= worksheet.rowCount) {
    const cellValue = worksheet.getCell(dataRow, 4).value;
    if (cellValue && cellValue.toString().includes('Total')) {
      break;
    }
    if (!worksheet.getCell(dataRow, 1).value) {
      break;
    }
    dataRow++;
  }

  // Calculate row number
  const rowNumber = dataRow - 1; // Subtract 1 because we start from row 2

  // Insert new row and add data
  worksheet.spliceRows(dataRow, 0, []);
  
  // Add data with borders
  const cells = [
    { col: 1, value: rowNumber },
    { col: 2, value: data.tanggal },
    { col: 3, value: data.jamaah },
    { col: 4, value: data.pembayaran },
    { col: 5, value: data.jumlah },
    { col: 6, value: data.status }
  ];

  cells.forEach(({ col, value }) => {
    const cell = worksheet.getCell(dataRow, col);
    cell.value = value;
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' },
      bottom: { style: 'thin' }
    };
    
    // Format amount column
    if (col === 5) {
      cell.numFmt = '"Rp "#,##0';
    }
    
    // Center align for No, Status
    if (col === 1 || col === 6) {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  });

  // Recalculate totals
  await recalculatePesantrenTotals(worksheet);

  await workbook.xlsx.writeFile(filePath);
}

async function editPesantrenFile(filePath, rowIndex, data) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.getWorksheet(1);

  // Find the actual data row (skip header)
  let currentDataRow = 0;
  let targetRow = 0;
  
  for (let i = 2; i <= worksheet.rowCount; i++) {
    const cellValue = worksheet.getCell(i, 4).value;
    if (cellValue && cellValue.toString().includes('Total')) {
      break;
    }
    if (worksheet.getCell(i, 1).value) {
      currentDataRow++;
      if (currentDataRow === rowIndex) {
        targetRow = i;
        break;
      }
    }
  }

  if (targetRow === 0) {
    throw new Error('Data row not found');
  }

  // Update the row
  const cells = [
    { col: 2, value: data.tanggal },
    { col: 3, value: data.jamaah },
    { col: 4, value: data.pembayaran },
    { col: 5, value: data.jumlah },
    { col: 6, value: data.status }
  ];

  cells.forEach(({ col, value }) => {
    const cell = worksheet.getCell(targetRow, col);
    cell.value = value;
    
    // Format amount column
    if (col === 5) {
      cell.numFmt = '"Rp "#,##0';
    }
  });

  // Recalculate totals
  await recalculatePesantrenTotals(worksheet);

  await workbook.xlsx.writeFile(filePath);
}

async function recalculatePesantrenTotals(worksheet) {
  let totalNabung = 0;
  let totalCash = 0;
  
  // Find totals section
  let totalRowStart = 0;
  for (let i = 2; i <= worksheet.rowCount; i++) {
    const cellValue = worksheet.getCell(i, 4).value;
    if (cellValue && cellValue.toString().includes('Total')) {
      totalRowStart = i;
      break;
    }
  }

  // Calculate totals from data rows
  for (let i = 2; i < totalRowStart; i++) {
    const pembayaran = worksheet.getCell(i, 4).value;
    const jumlah = worksheet.getCell(i, 5).value;
    
    if (pembayaran && jumlah) {
      const amount = parseInt(jumlah) || 0;
      if (pembayaran.toString().toUpperCase() === 'NABUNG') {
        totalNabung += amount;
      } else if (pembayaran.toString().toUpperCase() === 'CASH') {
        totalCash += amount;
      }
    }
  }

  const totalSemua = totalNabung + totalCash;

  // Update totals
  if (totalRowStart > 0) {
    // Total Nabung
    const totalNabungCell = worksheet.getCell(totalRowStart, 5);
    totalNabungCell.value = totalNabung;
    totalNabungCell.numFmt = '"Rp "#,##0';

    // Total Cash
    const totalCashCell = worksheet.getCell(totalRowStart + 1, 5);
    totalCashCell.value = totalCash;
    totalCashCell.numFmt = '"Rp "#,##0';

    // Total Semua
    const totalSemuaCell = worksheet.getCell(totalRowStart + 2, 5);
    totalSemuaCell.value = totalSemua;
    totalSemuaCell.numFmt = '"Rp "#,##0';
  }
}

module.exports = {
  addDataToPesantrenFile,
  editPesantrenFile,
  recalculatePesantrenTotals
};
