const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Get list of Excel files from ANH folder
const getExcelFiles = () => {
    const anhDir = path.join(__dirname, '../anh');
    if (!fs.existsSync(anhDir)) {
        return [];
    }
    
    const files = fs.readdirSync(anhDir);
    return files.filter(file => file.endsWith('.xlsx'));
};

// Add new data to existing Excel file
const addDataToExcelFile = async (fileName, newDataLines) => {
    try {
        const anhDir = path.join(__dirname, '../anh');
        const filePath = path.join(anhDir, fileName);
        
        if (!fs.existsSync(filePath)) {
            return {
                success: false,
                message: 'File tidak ditemukan'
            };
        }
        
        // Load workbook
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(filePath);
        const worksheet = workbook.getWorksheet('Data Baru');
        
        if (!worksheet) {
            return {
                success: false,
                message: 'Worksheet tidak ditemukan'
            };
        }
        
        // Find the last row with data and get the highest number
        let lastDataRow = 1; // Start from header
        let highestRowNumber = 0;
        
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) { // Skip header
                const cellValue = row.getCell(2).value; // Check column B (TGL) instead of No column
                if (cellValue && cellValue !== 'TOTAL L' && cellValue !== 'TOTAL BL' && cellValue !== 'TOTAL SEMUA') {
                    lastDataRow = rowNumber;
                    const currentNo = parseInt(row.getCell(1).value, 10) || 0;
                    if (currentNo > highestRowNumber) {
                        highestRowNumber = currentNo;
                    }
                }
            }
        });
        
        let rowsAdded = 0;
        let totalLunas = 0;
        let totalBelumLunas = 0;
        
        // Parse and add new data
        newDataLines.forEach(line => {
            // Skip empty lines
            if (!line.trim()) return;
            
            console.log('Processing line:', line); // Debug log
            
            // Parse the CSV format: tanggal,customer,barang,qty,harga,status
            const parts = line.split(',').map(part => part.trim());
            console.log('Parts:', parts); // Debug log
            
            if (parts.length >= 6) {
                const [tgl, customer, barang, qtyStr, hargaStr, status] = parts;
                
                // Convert numeric values
                const qty = parseInt(qtyStr, 10) || 0;
                const harga = parseInt(hargaStr, 10) || 0;
                const total = qty * harga;
                
                console.log('Adding data:', { tgl, customer, barang, qty, harga, total, status }); // Debug log
                
                // Set BN and ST based on status
                let bn = 0;
                let st = 0;
                
                if (status.toUpperCase() === 'L') {
                    bn = total;
                    st = 0;
                    totalLunas += total;
                } else {
                    bn = 0;
                    st = total;
                    totalBelumLunas += total;
                }
                
                // Get next row number (for display)
                const nextRowNumber = highestRowNumber + rowsAdded + 1;
                
                // Insert the new row at the correct position (before totals)
                const insertRowNumber = lastDataRow + rowsAdded + 1;
                worksheet.spliceRows(insertRowNumber, 0, []);
                const newRow = worksheet.getRow(insertRowNumber);
                
                // Set cell values manually
                newRow.getCell(1).value = nextRowNumber; // No.
                newRow.getCell(2).value = tgl; // TGL
                newRow.getCell(3).value = customer; // Customer
                newRow.getCell(4).value = barang; // Barang
                newRow.getCell(5).value = qty; // Qty
                newRow.getCell(6).value = harga; // Harga
                newRow.getCell(7).value = total; // Total
                newRow.getCell(8).value = bn; // BN
                newRow.getCell(9).value = st; // ST
                newRow.getCell(10).value = status.toUpperCase(); // L/BL
                
                // Add borders to the new row
                newRow.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
                
                console.log(`Row added: No.${nextRowNumber}, rowsAdded: ${rowsAdded + 1}`); // Debug log
                
                rowsAdded++;
            } else {
                console.log('Invalid data format, skipping:', parts); // Debug log
            }
        });
        
        if (rowsAdded === 0) {
            return {
                success: false,
                message: 'Tidak ada data valid yang ditambahkan'
            };
        }
        
        // Recalculate totals
        await recalculateTotals(worksheet);
        
        // Save file with retry mechanism
        let saveAttempts = 0;
        const maxAttempts = 3;
        
        while (saveAttempts < maxAttempts) {
            try {
                await workbook.xlsx.writeFile(filePath);
                break; // Success, exit loop
            } catch (saveError) {
                saveAttempts++;
                if (saveError.code === 'EBUSY' && saveAttempts < maxAttempts) {
                    // File is busy, wait and retry
                    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
                    continue;
                } else {
                    throw saveError; // Rethrow if not EBUSY or max attempts reached
                }
            }
        }
        
        return {
            success: true,
            message: `Berhasil menambahkan ${rowsAdded} data baru`,
            filePath: filePath,
            rowsAdded: rowsAdded
        };
        
    } catch (error) {
        console.error('Error adding data to Excel file:', error);
        return {
            success: false,
            message: 'Terjadi kesalahan saat menambah data'
        };
    }
};

// Edit Excel file
const editExcelFile = async (fileName, editOptions) => {
    try {
        const anhDir = path.join(__dirname, '../anh');
        const filePath = path.join(anhDir, fileName);
        
        if (!fs.existsSync(filePath)) {
            return {
                success: false,
                message: 'File tidak ditemukan'
            };
        }
        
        // Load workbook
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(filePath);
        const worksheet = workbook.getWorksheet('Data Baru');
        
        if (!worksheet) {
            return {
                success: false,
                message: 'Worksheet tidak ditemukan'
            };
        }
        
        const { type, rowNumber } = editOptions;
        const dataRowNumber = rowNumber + 1; // +1 because header is row 1
        
        // Check if row exists
        const row = worksheet.getRow(dataRowNumber);
        if (!row || !row.getCell(1).value) {
            return {
                success: false,
                message: `Baris ${rowNumber} tidak ditemukan`
            };
        }
        
        let message = '';
        
        if (type === 'status') {
            // Edit L/BL status
            const { newStatus } = editOptions;
            const oldStatus = row.getCell(10).value; // Column J (L/BL)
            const total = row.getCell(7).value || 0; // Column G (Total)
            
            row.getCell(10).value = newStatus; // Update status
            
            // Update BN and ST based on new status
            if (newStatus === 'L') {
                // Status Lunas: BN = Total, ST = 0
                row.getCell(8).value = total; // Column H (BN) = Total
                row.getCell(9).value = 0;     // Column I (ST) = 0
            } else if (newStatus === 'BL') {
                // Status Belum Lunas: BN = 0, ST = Total
                row.getCell(8).value = 0;     // Column H (BN) = 0
                row.getCell(9).value = total; // Column I (ST) = Total
            }
            
            message = `Status baris ${rowNumber} diubah dari ${oldStatus} ke ${newStatus}. BN: ${row.getCell(8).value}, ST: ${row.getCell(9).value}`;
            
        } else if (type === 'bayar_nota') {
            // Edit bayar nota
            const { amount } = editOptions;
            const oldBN = parseInt(row.getCell(8).value, 10) || 0; // Column H (BN)
            const oldST = parseInt(row.getCell(9).value, 10) || 0; // Column I (ST)
            const total = parseInt(row.getCell(7).value, 10) || 0; // Column G (Total)
            
            // Add amount to existing BN (tidak replace, tapi tambah)
            const newBN = oldBN + amount;
            row.getCell(8).value = newBN;
            
            // Calculate new ST (sisa tagihan berkurang sesuai pembayaran)
            const newST = Math.max(0, oldST - amount);
            row.getCell(9).value = newST;
            
            // Update status based on payment
            if (newST === 0) {
                row.getCell(10).value = 'L'; // Lunas
            } else {
                row.getCell(10).value = 'BL'; // Belum Lunas
            }
            
            console.log(`Payment processed - Row ${rowNumber}: BN ${oldBN} → ${newBN}, ST ${oldST} → ${newST}, Status: ${newST === 0 ? 'L' : 'BL'}`);
            message = `Bayar nota baris ${rowNumber}: +Rp ${amount.toLocaleString()}. BN: Rp ${oldBN.toLocaleString()} → Rp ${newBN.toLocaleString()}. ST: Rp ${oldST.toLocaleString()} → Rp ${newST.toLocaleString()}`;
        }
        
        // Recalculate totals
        await recalculateTotals(worksheet);
        
        // Save file with retry mechanism
        let saveAttempts = 0;
        const maxAttempts = 3;
        
        while (saveAttempts < maxAttempts) {
            try {
                await workbook.xlsx.writeFile(filePath);
                break; // Success, exit loop
            } catch (saveError) {
                saveAttempts++;
                if (saveError.code === 'EBUSY' && saveAttempts < maxAttempts) {
                    // File is busy, wait and retry
                    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
                    continue;
                } else {
                    throw saveError; // Rethrow if not EBUSY or max attempts reached
                }
            }
        }
        
        return {
            success: true,
            message: message,
            filePath: filePath
        };
        
    } catch (error) {
        console.error('Error editing Excel file:', error);
        return {
            success: false,
            message: 'Terjadi kesalahan saat mengedit file'
        };
    }
};

// Recalculate totals at the bottom of the worksheet
const recalculateTotals = async (worksheet) => {
    let totalLunas = 0;
    let totalBelumLunas = 0;
    
    // Find all data rows (skip header and summary rows)
    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) { // Skip header
            const cellValue = row.getCell(6).value; // Check column F for summary markers
            // Skip summary rows (TOTAL L, TOTAL BL, TOTAL S)
            if (cellValue === 'TOTAL L' || cellValue === 'TOTAL BL' || cellValue === 'TOTAL S') {
                return;
            }
            
            const noValue = row.getCell(1).value; // Column A (No)
            if (noValue && typeof noValue === 'number') { // Valid data row with number
                const status = row.getCell(10).value; // L/BL column
                const bn = parseInt(row.getCell(8).value, 10) || 0;   // BN column (bayar nota)
                const st = parseInt(row.getCell(9).value, 10) || 0;   // ST column (sisa tagihan)
                
                if (status === 'L') {
                    totalLunas += bn; // Sum all payments for completed orders
                } else if (status === 'BL') {
                    totalLunas += bn; // Sum payments made so far
                    totalBelumLunas += st; // Sum remaining balances
                }
            }
        }
    });
    
    // Find summary rows and update them
    let summaryStartRow = null;
    worksheet.eachRow((row, rowNumber) => {
        const cellValue = row.getCell(6).value; // Column F
        if (cellValue === 'TOTAL L') {
            summaryStartRow = rowNumber;
            return false; // Break loop
        }
    });
    
    if (summaryStartRow) {
        // Update TOTAL L (total payments made)
        const totalLRow = worksheet.getRow(summaryStartRow);
        totalLRow.getCell(7).value = totalLunas;
        totalLRow.getCell(7).numFmt = '"Rp "#,##0';
        
        // Update TOTAL BL (total remaining balances)
        const totalBLRow = worksheet.getRow(summaryStartRow + 1);
        totalBLRow.getCell(7).value = totalBelumLunas;
        totalBLRow.getCell(7).numFmt = '"Rp "#,##0';
        
        // Update TOTAL S (total of all orders)
        const totalSRow = worksheet.getRow(summaryStartRow + 2);
        totalSRow.getCell(7).value = totalLunas + totalBelumLunas;
        totalSRow.getCell(7).numFmt = '"Rp "#,##0';
    }
};

module.exports = {
    getExcelFiles,
    editExcelFile,
    addDataToExcelFile
};
