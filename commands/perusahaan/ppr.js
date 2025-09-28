const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')
const PPRChecker = require('../../services/pprChecker')

/*
Command: !ppr [page|detail <ID>|refresh]
Requires active company session (!login)
*/

// Cache per user PPRChecker instance bound to their session page
global.pprCheckers = global.pprCheckers || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender

    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʜᴀʀᴜs ʟᴏɢɪɴ ᴍᴇʟᴀʟᴜɪ !login ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ'))
    }

    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. Silakan !login ulang'))

    // Get / init checker for this user (recreate if page changed)
    let checker = global.pprCheckers.get(userId)
    if (!checker || checker.page !== session.page) {
      checker = new PPRChecker(session.page)
      global.pprCheckers.set(userId, checker)
    }

    const sub = (args[0] || '').toLowerCase()

    // detail mode
    if (sub === 'detail') {
      const pprId = args[1]
      if (!pprId) return m.reply(formatInfo(`${toSmallCaps('Format:')} !ppr detail <ID>`))
      m.reply(formatInfo(`${toSmallCaps('Mengambil detail PPR')} ${pprId} ...`))
      const detail = await checker.getDetailData(pprId)
      if (!detail) return m.reply(formatError('ᴅᴇᴛᴀɪʟ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ / ɢᴀɢᴀʟ ᴅɪᴀᴍʙɪʟ'))
      return conn.sendMessage(m.chat, { image: detail.data, caption: detail.caption }, { quoted: m })
    }

    // refresh mode (force reload cache)
    let forceRefresh = false
    if (sub === 'refresh' || sub === 'reload') {
      forceRefresh = true
    }

    // page number
    let pageNum = 1
    if (/^\d+$/.test(sub)) pageNum = parseInt(sub)

    if (!sub) {
      m.reply(formatInfo(`${toSmallCaps('Memuat data PPR...')}\n${toSmallCaps('Gunakan:')} !ppr <page>|detail <ID>|refresh`))
    }

    const res = await checker.fetchPPRData(pageNum, forceRefresh)
    if (!res.success) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ PPR: ' + (res.error || '-')))

    const teks = checker.formatPPRResult(res.data, res.pagination)
    await conn.sendMessage(m.chat, { text: teks }, { quoted: m })

    // usage stats
    let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
    user.companyPPRChecks = (user.companyPPRChecks || 0) + 1
    user.lastCompanyPPRCheck = Date.now()
    db.save()

  } catch (e) {
    console.error('PPR plugin error:', e)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴍᴇᴍᴘʀᴏsᴇs PPR'))
  }
}

handler.command = ['ppr']
handler.category = 'perusahaan'
handler.description = toSmallCaps('List & detail PPR perusahaan')
handler.owner = true

module.exports = handler
