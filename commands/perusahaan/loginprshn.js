const { formatError, formatSuccess, formatInfo, toSmallCaps } = require('../../lib/font')
const WebScraper = require('../../services/scraper')

// Store active company sessions
global.companySessions = global.companySessions || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender
    
    // Check if user already has active company session
    if (global.companySessions.has(userId)) {
      return m.reply(formatInfo('Anda sudah login ke sistem perusahaan! Gunakan !logoutprshn untuk keluar.'))
    }

    m.reply(formatInfo('ɪɴɪᴛɪᴀʟɪᴢɪɴɢ ᴄᴏᴍᴘᴀɴʏ ʟᴏɢɪɴ sʏsᴛᴇᴍ... ᴍᴏʜᴏɴ ᴛᴜɴɢɢᴜ...'))

    // Initialize company scraper
    const scraper = new WebScraper()
    await scraper.initBrowser(false) // headless mode

    try {
      // Login using cookie authentication (same as scraper.js)
      const loginSuccess = await scraper.loginWithCookie()
      
      if (loginSuccess) {
        // Store company session
        global.companySessions.set(userId, {
          scraper: scraper,
          page: scraper.page,
          loginTime: Date.now(),
          company: 'perusahaan'
        })

        // Save login info to database
        let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
        user.companyLoginTime = Date.now()
        user.companyLoginCount = (user.companyLoginCount || 0) + 1
        await db.save()

  return m.reply(formatSuccess(`ʟᴏɢɪɴ ᴘᴇʀᴜsᴀʜᴀᴀɴ ʙᴇʀʜᴀsɪʟ!

🏢 ${toSmallCaps('Perusahaan:')} Perusahaan
⏰ ${toSmallCaps('Login Time:')} ${new Date().toLocaleString('id-ID')}

${toSmallCaps('Ringkasan Fitur Utama:')}
• !stok nama  → Cek stok
• !ppr / !confirmppr → PPR & konfirmasi
• !purchase / !purchasetrx → Daftar & tambah transaksi purchase
• !sales → Rekap penjualan
• !absensi → Dashboard absensi
• !logout → Keluar | !sesi → Status sesi

${toSmallCaps('Lengkapnya ketik:')} !helpprshn
${toSmallCaps('Session expire otomatis dalam 1 jam.')}`))
      } else {
        // Cleanup on failed login
        if (scraper && scraper.browser) {
          await scraper.browser.close()
        }
        
        return m.reply(formatError('ʟᴏɢɪɴ ᴘᴇʀᴜsᴀʜᴀᴀɴ ɢᴀɢᴀʟ. Cookie tidak valid atau sudah expired. Silakan hubungi admin untuk update cookie.'))
      }

    } catch (error) {
      console.error('Company login error:', error)
      
      // Cleanup on error
      if (scraper && scraper.browser) {
        await scraper.browser.close()
      }
      
      return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ʟᴏɢɪɴ ᴘᴇʀᴜsᴀʜᴀᴀɴ. Silakan coba lagi.'))
    }

  } catch (error) {
    console.error('Company handler error:', error)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sɪsᴛᴇᴍ ᴘᴇʀᴜsᴀʜᴀᴀɴ. Silakan coba lagi.'))
  }
}

// Auto cleanup expired company sessions (1 hour)
setInterval(() => {
  const now = Date.now()
  for (const [userId, session] of global.companySessions.entries()) {
    if (now - session.loginTime > 3600000) { // 1 hour
      try {
        if (session.scraper && session.scraper.browser) {
          session.scraper.browser.close()
        }
      } catch (e) {
        console.error('Error closing expired company session:', e)
      }
      global.companySessions.delete(userId)
      console.log(`🕐 ${toSmallCaps('Company session expired for user:')} ${userId}`)
    }
  }
}, 300000) // Check every 5 minutes

handler.command = ['login', 'l']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Login ke sistem perusahaan')
handler.owner = true

module.exports = handler