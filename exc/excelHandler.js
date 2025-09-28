const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Ensure the ANH directory exists
const ensureANHDir = () => {
    const anhDir = path.join(__dirname, '../anh');
    if (!fs.existsSync(anhDir)) {
        fs.mkdirSync(anhDir, { recursive: true });
    }
    return anhDir;
};

// Generate next available filename
const getNextFileName = (anhDir) => {
    let counter = 1;
    let filename = `data anh ${counter}.xlsx`;
    let filePath = path.join(anhDir, filename);
    
    // Find next available number
    while (fs.existsSync(filePath)) {
        counter++;
        filename = `data anh ${counter}.xlsx`;
        filePath = path.join(anhDir, filename);
    }
    
    return { filename, filePath };
};

// Create a simple Excel file with basic data
const createExcelFile = async (userData = []) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Data Baru');
        
    // Add headers with number column
        worksheet.columns = [
            { header: 'No.', key: 'no', width: 4 },
            { header: 'TGL', key: 'tgl', width: 8 },
            { header: 'Customer', key: 'customer', width: 10 },
            { header: 'Barang', key: 'barang', width: 12 },
            { header: 'Qty', key: 'qty', width: 5 },
            { header: 'Harga', key: 'harga', width: 11 },
            { header: 'Total', key: 'total', width: 11 },
            { header: 'BN', key: 'bn', width: 11 },
            { header: 'ST', key: 'st', width: 11 },
            { header: 'L/BL', key: 'status', width: 5 }
        ];
        
        // Center-align all cells in the worksheet
        worksheet.columns.forEach(column => {
            column.alignment = { vertical: 'middle', horizontal: 'center' };
        });
        
        // Style header: blue fill, white bold font, thin border
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.eachCell(cell => {
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF1E88E5' }
            };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
        });
        
        // Format as currency for money columns
        worksheet.getColumn('harga').numFmt = '"Rp "#,##0';
        worksheet.getColumn('total').numFmt = '"Rp "#,##0';
        worksheet.getColumn('bn').numFmt = '"Rp "#,##0';
        worksheet.getColumn('st').numFmt = '"Rp "#,##0';
        
        // Add user-provided data or use sample data if none provided
        let dataAdded = false;
        let rowIndex = 2;
        let totalLunas = 0;
        let totalBelumLunas = 0;
        let rowNumber = 1;

        if (userData && userData.length > 0) {
            // Process user-provided data
            userData.forEach(line => {
                // Skip empty lines
                if (!line.trim()) return;
                
                // Parse the CSV format: tanggal,customer,barang,qty,harga,status
                const parts = line.split(',').map(part => part.trim());
                if (parts.length >= 6) {
                    const [tgl, customer, barang, qtyStr, hargaStr, status] = parts;
                    
                    // Convert numeric values
                    const qty = parseInt(qtyStr, 10) || 0;
                    const harga = parseInt(hargaStr, 10) || 0;
                    const total = qty * harga;
                    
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
                    
                    // Add the row with number
                    const row = worksheet.addRow({
                        no: rowNumber,
                        tgl,
                        customer,
                        barang,
                        qty,
                        harga,
                        total,
                        bn,
                        st,
                        status: status.toUpperCase()
                    });
                    
                    // Add thin border to each added data row
                    row.eachCell(cell => {
                        cell.border = {
                            top: { style: 'thin' },
                            left: { style: 'thin' },
                            bottom: { style: 'thin' },
                            right: { style: 'thin' }
                        };
                    });
                    
                    rowIndex++;
                    rowNumber++;
                    dataAdded = true;
                }
            });
        }
        
        // If no data was added from user input, use sample data
        if (!dataAdded) {
            const today = new Date().toLocaleDateString('id-ID');
            
            // Sample data - Lunas
            const row1 = worksheet.addRow({
                no: 1,
                tgl: today,
                customer: 'Customer A',
                barang: 'Barang 1',
                qty: 5,
                harga: 50000,
                total: 250000,
                bn: 250000,
                st: 0,
                status: 'L'
            });
            row1.eachCell(cell => { cell.border = { top: {style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} }; });
            
            // Sample data - Belum Lunas
            const row2 = worksheet.addRow({
                no: 2,
                tgl: today,
                customer: 'Customer B',
                barang: 'Barang 2',
                qty: 3,
                harga: 75000,
                total: 225000,
                bn: 100000,
                st: 125000,
                status: 'BL'
            });
            row2.eachCell(cell => { cell.border = { top: {style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} }; });
            
            // More sample data
            const row3 = worksheet.addRow({
                no: 3,
                tgl: today,
                customer: 'Customer C',
                barang: 'Barang 3',
                qty: 2,
                harga: 100000,
                total: 200000,
                bn: 0,
                st: 200000,
                status: 'BL'
            });
            row3.eachCell(cell => { cell.border = { top: {style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} }; });
            
            // Calculate totals for sample data
            totalLunas = 250000;
            totalBelumLunas = 425000;
            rowIndex = 5;
            
            // No colors applied - plain table
        }
        
        // Add a few empty rows before summary
        worksheet.addRow({});
        
        // Add summary rows with labels under Harga column (column 6) and values under Total column (column 7)
        const summaryRow1 = worksheet.addRow({});
        summaryRow1.getCell(6).value = 'TOTAL L';
        summaryRow1.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
        summaryRow1.getCell(6).font = { bold: true };
        summaryRow1.getCell(7).value = totalLunas;
        summaryRow1.getCell(7).numFmt = '"Rp "#,##0';
        summaryRow1.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
        
        const summaryRow2 = worksheet.addRow({});
        summaryRow2.getCell(6).value = 'TOTAL BL';
        summaryRow2.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
        summaryRow2.getCell(6).font = { bold: true };
        summaryRow2.getCell(7).value = totalBelumLunas;
        summaryRow2.getCell(7).numFmt = '"Rp "#,##0';
        summaryRow2.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };
        
        const summaryRow3 = worksheet.addRow({});
        summaryRow3.getCell(6).value = 'TOTAL S';
        summaryRow3.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
        summaryRow3.getCell(6).font = { bold: true };
        summaryRow3.getCell(7).value = totalLunas + totalBelumLunas;
        summaryRow3.getCell(7).numFmt = '"Rp "#,##0';
        summaryRow3.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };

        // Apply thin borders to summary rows cells (columns 6 and 7)
        [summaryRow1, summaryRow2, summaryRow3].forEach(r => {
            [6,7].forEach(ci => {
                const c = r.getCell(ci);
                c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
            });
        });
        
        // Save file with sequential naming
        const anhDir = ensureANHDir();
        
        // Get next available filename (data anh 1.xlsx, data anh 2.xlsx, etc.)
        const { filename, filePath } = getNextFileName(anhDir);
        
        await workbook.xlsx.writeFile(filePath);
        
        return filePath;
    } catch (error) {
        console.error('Error creating Excel file:', error);
        throw error;
    }
};

module.exports = {
    createExcelFile
};
      
