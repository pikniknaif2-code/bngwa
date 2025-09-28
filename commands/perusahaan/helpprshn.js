const { toSmallCaps, formatInfo } = require('../../lib/font')

const handler = async (m, { conn, usedPrefix }) => {
  const p = usedPrefix // alias
  const helpText = `
🏢 ${toSmallCaps('Sistem Perusahaan')}
${toSmallCaps('Portal Rajawali Elastis - Fitur Otomasi')}

${toSmallCaps('🔑 Authentication & Session:')}
• ${p}login - ${toSmallCaps('Login ke sistem perusahaan')}
• ${p}logout - ${toSmallCaps('Logout dari sistem perusahaan')}
• ${p}sesi - ${toSmallCaps('Status sesi (expiry 1 jam)')}

${toSmallCaps('📦 Stok:')}
• ${p}stok [nama] - ${toSmallCaps('Cari stok barang. Multi: nama1,nama2')}

${toSmallCaps('📄 PPR:')}
• ${p}ppr - ${toSmallCaps('List PPR (page 1)')}
• ${p}ppr <page> - ${toSmallCaps('Halaman tertentu')}
• ${p}ppr detail <ID> - ${toSmallCaps('Screenshot detail PPR')}
• ${p}ppr refresh - ${toSmallCaps('Refresh (hapus cache)')}

${toSmallCaps('✅ Konfirmasi PPR:')}
• ${p}confirmppr - ${toSmallCaps('List PPR pending')}
• ${p}confirmppr <page> - ${toSmallCaps('Page tertentu')}
• ${p}confirmppr refresh - ${toSmallCaps('Refresh data pending')}
• ${p}confirmppr id <ID> - ${toSmallCaps('Buka modal konfirmasi')} 
  ${toSmallCaps('Lalu jawab: Nama Pengirim,No Kendaraan,Qty1[,Qty2,...]')}

${toSmallCaps('🛒 Purchase (Daftar):')}
• ${p}purchase - ${toSmallCaps('List purchase (page 1)')}
• ${p}purchase <page> - ${toSmallCaps('Halaman tertentu')}
• ${p}purchase detail <ID> - ${toSmallCaps('Screenshot detail purchase')}
• ${p}purchase refresh - ${toSmallCaps('Refresh data')}

${toSmallCaps('➕ Purchase Transaksi (Tambah):')}
• ${p}purchasetrx PL,SUPPLIER,tipebayar,termin,invoice,Item,Qty,Disc[,Item2,Qty2,Disc2,...]
• ${p}purchasetrx start - ${toSmallCaps('Mode step-by-step')}
  ${toSmallCaps('Header: Type,Supplier,Payment,Termin,Invoice')}
  ${toSmallCaps('Item: Nama,Qty,Disc (ketik selesai untuk simpan)')}
  ${toSmallCaps('batal untuk cancel')}

${toSmallCaps('💰 Sales (Penjualan):')}
• ${p}sales - ${toSmallCaps('Rekap penjualan hari ini')}
• ${p}sales <page> - ${toSmallCaps('Halaman tertentu')}
• ${p}sales refresh - ${toSmallCaps('Refresh (hapus cache)')}

${toSmallCaps('👥 Absensi:')}
• ${p}absensi - ${toSmallCaps('List data absensi (page 1)')}
• ${p}absensi <page> - ${toSmallCaps('Halaman tertentu')}
• ${p}absensi refresh - ${toSmallCaps('Refresh cache')}
• ${p}absensi ss - ${toSmallCaps('Screenshot dashboard')}
• ${p}absensi cari <teks> - ${toSmallCaps('Filter data lokal')}

${toSmallCaps('ℹ️ Lainnya:')}
• ${p}help - ${toSmallCaps('Menu ini')}
• ${p}allmenu - ${toSmallCaps('Semua command bot')}

${toSmallCaps('💡 Tips:')}
• ${toSmallCaps('Gunakan refresh jika data lama')} 
• ${toSmallCaps('Gunakan pencarian absensi untuk cepat filter')} 
• ${toSmallCaps('Transaksi purchase: pastikan format & urutan benar')} 

${toSmallCaps('⚠️ Catatan:')}
• ${toSmallCaps('Fitur perusahaan khusus owner')} 
• ${toSmallCaps('Automation membutuhkan beberapa detik')} 
• ${toSmallCaps('Session otomatis ditutup setelah 1 jam')} 
• ${toSmallCaps('Jika error login ulang dengan')} ${p}login
`.trim()

  return m.reply(formatInfo(helpText))
}

handler.command = ['helpprshn','a']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Help menu sistem perusahaan (lengkap)')
handler.owner = true

module.exports = handler