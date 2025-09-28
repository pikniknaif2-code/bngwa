const { formatError, formatSuccess, formatInfo, toSmallCaps } = require('../../lib/font')

const handler = async (m, { conn, db }) => {
  try {
    const userId = m.sender
    
    // Check if user has active company session
    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʙᴇʟᴜᴍ ʟᴏɢɪɴ ᴋᴇ sɪsᴛᴇᴍ ᴘᴇʀᴜsᴀʜᴀᴀɴ! Gunakan !login untuk masuk.'))
    }

    // Get company session
    const session = global.companySessions.get(userId)
    const sessionDuration = Math.floor((Date.now() - session.loginTime) / 1000 / 60) // minutes
    
    try {
      // Close browser session
      if (session.scraper && session.scraper.browser) {
        await session.scraper.browser.close()
        console.log(`🔒 ${toSmallCaps('Company browser closed for user:')} ${userId}`)
      }
    } catch (error) {
      console.error('Error closing company browser:', error)
    }

    // Remove from active company sessions
    global.companySessions.delete(userId)
    
    // Update database
    let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
    user.companyLogoutTime = Date.now()
    user.lastCompanySessionDuration = sessionDuration
    await db.save()

    return m.reply(formatSuccess(`ʟᴏɢᴏᴜᴛ ᴘᴇʀᴜsᴀʜᴀᴀɴ ʙᴇʀʜᴀsɪʟ!

⏱️ ${toSmallCaps('Durasi Session:')} ${sessionDuration} menit
🏢 ${toSmallCaps('Company Session:')} Perusahaan

${toSmallCaps('Session telah dihapus dari sistem.')}`))

  } catch (error) {
    console.error('Company logout error:', error)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ʟᴏɢᴏᴜᴛ ᴘᴇʀᴜsᴀʜᴀᴀɴ.'))
  }
}

handler.command = ['logout']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Logout dari sistem perusahaan dan menutup session')
handler.owner = true

module.exports = handler