const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Edit Excel file
const editExcelFile = async (filename, rowNumber, editType, value) => {
    try {
        const anhDir = path.join(__dirname, '../anh');
        const filePath = path.join(anhDir, filename);
        
        if (!fs.existsSync(filePath)) {
            return { success: false, message: 'File tidak ditemukan' };
        }
        
        // Load existing workbook
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(filePath);
        
        const worksheet = workbook.getWorksheet('Data Baru');
        if (!worksheet) {
            return { success: false, message: 'Worksheet "Data Baru" tidak ditemukan' };
        }
        
        // Find the data row (rowNumber + 1 because header is row 1)
        const targetRow = worksheet.getRow(rowNumber + 1);
        
        if (!targetRow || !targetRow.getCell(1).value) {
            return { success: false, message: `Baris ${rowNumber} tidak ditemukan atau kosong` };
        }
        
        let message = '';
        
        if (editType === 'status') {
            // Edit L/BL status
            const oldStatus = targetRow.getCell(10).value; // L/BL column
            targetRow.getCell(10).value = value;
            
            const total = targetRow.getCell(7).value || 0; // Total column
            
            if (value === 'L') {
                // Set as Lunas: BN = total, ST = 0
                targetRow.getCell(8).value = total; // BN column
                targetRow.getCell(9).value = 0; // ST column
                message = `Status diubah ke LUNAS\n• Bayar Nota: Rp ${total.toLocaleString('id-ID')}\n• Sisa Tagihan: Rp 0`;
            } else {
                // Set as Belum Lunas: BN = 0, ST = total
                targetRow.getCell(8).value = 0; // BN column
                targetRow.getCell(9).value = total; // ST column
                message = `Status diubah ke BELUM LUNAS\n• Bayar Nota: Rp 0\n• Sisa Tagihan: Rp ${total.toLocaleString('id-ID')}`;
            }
            
        } else if (editType === 'bayarNota') {
            // Edit Bayar Nota
            const oldBN = targetRow.getCell(8).value || 0;
            const oldST = targetRow.getCell(9).value || 0;
            const total = targetRow.getCell(7).value || 0;
            
            // Validate that BN + ST = Total
            if (value > total) {
                return { success: false, message: `Bayar nota tidak boleh lebih dari total (Rp ${total.toLocaleString('id-ID')})` };
            }
            
            const newST = total - value;
            
            targetRow.getCell(8).value = value; // BN column
            targetRow.getCell(9).value = newST; // ST column
            
            // Update status based on payment
            if (newST === 0) {
                targetRow.getCell(10).value = 'L'; // Set to Lunas
                message = `Bayar Nota diubah ke Rp ${value.toLocaleString('id-ID')}\n• Sisa Tagihan: Rp 0\n• Status: LUNAS`;
            } else {
                targetRow.getCell(10).value = 'BL'; // Set to Belum Lunas
                message = `Bayar Nota diubah ke Rp ${value.toLocaleString('id-ID')}\n• Sisa Tagihan: Rp ${newST.toLocaleString('id-ID')}\n• Status: BELUM LUNAS`;
            }
        }
        
        // Recalculate totals
        let totalLunas = 0;
        let totalBelumLunas = 0;
        
        // Loop through all data rows to recalculate totals
        worksheet.eachRow((row, rowIndex) => {
            if (rowIndex > 1 && row.getCell(1).value) { // Skip header and empty rows
                const status = row.getCell(10).value;
                const bnValue = row.getCell(8).value || 0;
                const stValue = row.getCell(9).value || 0;
                
                if (status === 'L') {
                    totalLunas += bnValue;
                } else {
                    totalBelumLunas += stValue;
                }
            }
        });
        
        // Update summary rows (find summary rows and update them)
        let summaryStartRow = null;
        worksheet.eachRow((row, rowIndex) => {
            if (row.getCell(6).value === 'TOTAL L') {
                summaryStartRow = rowIndex;
                return false; // Break the loop
            }
        });
        
        if (summaryStartRow) {
            // Update TOTAL L
            worksheet.getRow(summaryStartRow).getCell(7).value = totalLunas;
            
            // Update TOTAL BL
            worksheet.getRow(summaryStartRow + 1).getCell(7).value = totalBelumLunas;
            
            // Update TOTAL S (pendek dari TOTAL SEMUA)
            worksheet.getRow(summaryStartRow + 2).getCell(6).value = 'TOTAL S';
            worksheet.getRow(summaryStartRow + 2).getCell(7).value = totalLunas + totalBelumLunas;
        }
        
        // Add borders to edited row
        targetRow.eachCell((cell) => {
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
        });

        // Header styling: border + fill biru + font putih tebal
        const headerRow = worksheet.getRow(1);
        headerRow.eachCell((cell) => {
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF1E88E5' }
            };
            cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
        });

        // Border thin untuk semua baris data yang terisi
        worksheet.eachRow((row, rowIndex) => {
            if (rowIndex > 1 && row.getCell(1).value) {
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            }
        });
        
        // Save the file
        await workbook.xlsx.writeFile(filePath);
        
        return { 
            success: true, 
            message: `${message}\n\n📊 Total Keseluruhan:\n• Total Lunas: Rp ${totalLunas.toLocaleString('id-ID')}\n• Total Belum Lunas: Rp ${totalBelumLunas.toLocaleString('id-ID')}`
        };
        
    } catch (error) {
        console.error('Error editing Excel file:', error);
        return { success: false, message: `Error: ${error.message}` };
    }
};

module.exports = {
    editExcelFile
};
