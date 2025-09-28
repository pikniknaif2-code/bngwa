const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')
const PurchaseChecker = require('../../services/purchaseChecker')

/*
Command: !purchase / !pembelian
Fitur:
  • !purchase                  -> list pembelian (page 1)
  • !purchase <page>           -> page tertentu
  • !purchase refresh          -> paksa refresh data (hapus cache)
  • !purchase detail <ID>      -> screenshot detail purchase
*/

global.purchaseCheckers = global.purchaseCheckers || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender

    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʜᴀʀᴜs ʟᴏɢɪɴ ᴅᴜʟᴜ ᴅᴇɴɢᴀɴ !login'))
    }
    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. !login ulang'))

    let checker = global.purchaseCheckers.get(userId)
    if (!checker || checker.page !== session.page) {
      checker = new PurchaseChecker(session.page)
      global.purchaseCheckers.set(userId, checker)
    }

    const sub = (args[0] || '').toLowerCase()

    // detail mode
    if (sub === 'detail') {
      const purchaseId = args[1]
      if (!purchaseId) return m.reply(formatInfo(`${toSmallCaps('Format:')} !purchase detail <ID>`))
      m.reply(formatInfo(`${toSmallCaps('Mengambil detail purchase:')} ${purchaseId}`))
      const det = await checker.getPurchaseDetail(purchaseId)
      if (!det) return m.reply(formatError('ᴅᴇᴛᴀɪʟ ᴛɪᴅᴀᴋ ᴛᴇʀsᴇᴅɪᴀ / ɢᴀɢᴀʟ'))
      return conn.sendMessage(m.chat, { image: det.data, caption: det.caption }, { quoted: m })
    }

    // refresh mode (hapus cache)
    let forceRefresh = false
    if (sub === 'refresh' || sub === 'reload') {
      checker.cachedData = null
      forceRefresh = true
    }

    // page number
    let pageNum = 1
    if (/^\d+$/.test(sub)) pageNum = parseInt(sub)

    if (!sub) {
      m.reply(formatInfo(`${toSmallCaps('Memuat data purchase...')}\n${toSmallCaps('Gunakan:')} !purchase <page>|detail <ID>|refresh`))
    }

    const res = await checker.fetchPurchaseData(pageNum, forceRefresh)
    if (!res.success) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: ' + (res.error || '-')))

    const teks = checker.formatPurchaseResult(res.data, res.pagination)
    await conn.sendMessage(m.chat, { text: teks }, { quoted: m })

    // statistik
    let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
    user.companyPurchaseChecks = (user.companyPurchaseChecks || 0) + 1
    user.lastCompanyPurchaseCheck = Date.now()
    db.save()

  } catch (e) {
    console.error('Purchase plugin error:', e)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴘʀᴏsᴇs ᴘᴜʀᴄʜᴀsᴇ'))
  }
}

handler.command = ['purchase','pembelian', 'pur']
handler.category = 'perusahaan'
handler.description = toSmallCaps('List & detail pembelian')
handler.owner = true

module.exports = handler
