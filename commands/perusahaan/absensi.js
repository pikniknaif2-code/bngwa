const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')
const AbsensiChecker = require('../../services/absensiChecker')

/*
Command: !absensi / !absen
Fitur:
  • !absensi                   -> list data absensi (page 1)
  • !absensi <page>            -> halaman tertentu
  • !absensi refresh           -> paksa refresh (hapus cache)
  • !absensi ss                -> screenshot dashboard penuh
  • !absensi cari <teks>       -> filter hasil yang mengandung teks (client side)

Catatan:
  Data diambil & dicache per user (berdasarkan sesi login / page Puppeteer)
  Pagination default 5 item per halaman (sesuai service)
*/

global.absensiCheckers = global.absensiCheckers || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender
    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʜᴀʀᴜs ʟᴏɢɪɴ ᴅᴜʟᴜ ᴅᴇɴɢᴀɴ !login'))
    }
    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. !login ulang'))

    let checker = global.absensiCheckers.get(userId)
    if (!checker || checker.page !== session.page) {
      checker = new AbsensiChecker(session.page)
      global.absensiCheckers.set(userId, checker)
    }

    const sub = (args[0] || '').toLowerCase()

    // screenshot mode
    if (sub === 'ss' || sub === 'screenshot') {
      m.reply(formatInfo(toSmallCaps('Mengambil screenshot dashboard absensi...')))
      const shot = await checker.getAbsensiScreenshot()
      if (!shot) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇᴍᴏᴛʀᴇᴛ ᴅᴀsʙᴏᴀʀᴅ'))
      return conn.sendMessage(m.chat, { image: shot.data, caption: shot.caption }, { quoted: m })
    }

    // refresh cache
    let forceRefresh = false
    if (sub === 'refresh' || sub === 'reload') {
      checker.cachedData = null
      forceRefresh = true
    }

    // search filter
    let searchQuery = null
    if (sub === 'cari' || sub === 'search') {
      if (!args[1]) return m.reply(formatInfo(toSmallCaps('Format: !absensi cari <teks>')))
      searchQuery = args.slice(1).join(' ').toLowerCase()
    }

    // page number
    let pageNum = 1
    if (/^\d+$/.test(sub)) pageNum = parseInt(sub)

    if (!sub) {
      m.reply(formatInfo(`${toSmallCaps('Memuat data absensi...')}\n${toSmallCaps('Gunakan:')} !absensi <page>|refresh|ss|cari <teks>`))
    }

    const res = await checker.fetchAbsensiData(pageNum, forceRefresh)
    if (!res.success) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: ' + (res.error || '-')))

    let data = res.data
    if (searchQuery) {
      data = data.filter(item => {
        const blob = JSON.stringify(item).toLowerCase()
        return blob.includes(searchQuery)
      })
    }

    if (data.length === 0) return m.reply(formatError('ᴅᴀᴛᴀ ᴋᴏsᴏɴɢ ᴜɴᴛᴜᴋ ғɪʟᴛᴇʀ ɪɴɪ'))

    const teks = checker.formatAbsensiResult(data, res.pagination)
    await conn.sendMessage(m.chat, { text: teks }, { quoted: m })

    // statistik per user
    let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
    user.companyAbsensiChecks = (user.companyAbsensiChecks || 0) + 1
    user.lastCompanyAbsensiCheck = Date.now()
    db.save()

  } catch (e) {
    console.error('Absensi plugin error:', e)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴘʀᴏsᴇs ᴀʙsᴇɴsɪ'))
  }
}

handler.command = ['absensi','absen']
handler.category = 'perusahaan'
handler.description = toSmallCaps('List dashboard absensi')
handler.owner = true

module.exports = handler
