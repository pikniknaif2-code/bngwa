const SalesChecker = require('../../services/salesChecker')
const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')

/*
Command: !sales / !penjualan
Fitur:
  • !sales                  -> list penjualan (page 1 / hari ini)
  • !sales <page>           -> halaman tertentu
  • !sales refresh          -> paksa refresh (hapus cache & reload)
  • !sales reload           -> alias refresh
  (SalesChecker saat ini tidak punya detail per toko di service => hanya list rekap)
*/

global.salesCheckers = global.salesCheckers || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender
    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ʜᴀʀᴜs ʟᴏɢɪɴ ᴅᴜʟᴜ (!login)'))
    }
    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. !login ulang'))

    let checker = global.salesCheckers.get(userId)
    if (!checker || checker.page !== session.page) {
      checker = new SalesChecker(session.page)
      global.salesCheckers.set(userId, checker)
    }

    const sub = (args[0]||'').toLowerCase()

    // Refresh logic
    let forceRefresh = false
    if (sub === 'refresh' || sub === 'reload') {
      checker.cachedData = null
      forceRefresh = true
    }

    // Page number
    let pageNum = 1
    if (/^\d+$/.test(sub)) pageNum = parseInt(sub)

    if (!sub) {
      m.reply(formatInfo(`${toSmallCaps('Memuat data sales hari ini...')}\n${toSmallCaps('Gunakan:')} !sales <page>|refresh`))
    }

    const res = await checker.fetchSalesData(pageNum, forceRefresh)
    if (!res.success) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: ' + (res.error || '-')))

    const teks = checker.formatSalesResult(res.data, res.pagination)
    await conn.sendMessage(m.chat, { text: teks }, { quoted: m })

    // statistik / tracking
    let user = db.list().user[userId] ||= { exp:0, limit:10, money:0, premium:false }
    user.companySalesChecks = (user.companySalesChecks || 0) + 1
    user.lastCompanySalesCheck = Date.now()
    db.save()

  } catch (e) {
    console.error('Sales plugin error:', e)
    m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴘʀᴏsᴇs sᴀʟᴇs'))
  }
}

handler.command = ['sales','penjualan', 's']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Rekap penjualan per toko (hari ini)')
handler.owner = true

module.exports = handler
