const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')
const ConfirmPPRChecker = require('../../services/confirmPPRChecker')

/*
Command utama: !confirmppr
Fungsi:
  • !confirmppr                -> list PPR pending (page 1)
  • !confirmppr <page>         -> list page tertentu
  • !confirmppr refresh        -> paksa refresh data
  • !confirmppr id <PPR_ID>    -> buka modal konfirmasi & minta data pengiriman
  • Setelah itu user reply dengan: Nama Pengirim, No Kendaraan, Qty1[, Qty2, ...]
Format Qty harus sesuai jumlah item di modal.
*/

global.confirmPPRCheckers = global.confirmPPRCheckers || new Map()
// Untuk menyimpan state menunggu input delivery data per user
global.confirmPPRState = global.confirmPPRState || new Map()

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender

    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʜᴀʀᴜs ʟᴏɢɪɴ ᴅᴜʟᴜ ᴅᴇɴɢᴀɴ !login'))
    }
    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. !login ulang'))

    // Ambil / inisialisasi checker
    let checker = global.confirmPPRCheckers.get(userId)
    if (!checker || checker.page !== session.page) {
      checker = new ConfirmPPRChecker(session.page)
      global.confirmPPRCheckers.set(userId, checker)
    }

    // (Input delivery data sekarang ditangani di onMessage agar pesan tanpa command bisa diproses)

    const sub = (args[0] || '').toLowerCase()

    // Mode buka ID untuk konfirmasi
    if (sub === 'id') {
      const pprId = args[1]
      if (!pprId) return m.reply(formatInfo(`${toSmallCaps('Format:')} !confirmppr id <ID>`))
      m.reply(formatInfo(`${toSmallCaps('Membuka PPR untuk konfirmasi:')} ${pprId}`))
      const proc = await checker.processPPRConfirmation(pprId)
      if (!proc.success) return m.reply(formatError(proc.error || 'ɢᴀɢᴀʟ ᴍᴇᴍʙᴜᴋᴀ ᴘᴘʀ'))
      // Set state menunggu delivery
      global.confirmPPRState.set(userId, { pprId: pprId, itemCount: proc.itemCount })
      return m.reply(formatInfo(proc.message))
    }

    // Mode refresh cache
    let forceRefresh = false
    if (sub === 'refresh' || sub === 'reload') forceRefresh = true

    // Page number
    let pageNum = 1
    if (/^\d+$/.test(sub)) pageNum = parseInt(sub)

    if (!sub) {
      m.reply(formatInfo(`${toSmallCaps('Memuat pending PPR...')}\n${toSmallCaps('Gunakan:')} !confirmppr <page>|refresh|id <ID>`))
    }

    const res = await checker.fetchPendingPPRData(pageNum, forceRefresh)
    if (!res.success) return m.reply(formatError('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ: ' + (res.error || '-')))

    const teks = checker.formatPendingPPRResult(res.data, res.pagination)
    await conn.sendMessage(m.chat, { text: teks }, { quoted: m })

    // Statistik
    let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
    user.companyConfirmPPRChecks = (user.companyConfirmPPRChecks || 0) + 1
    user.lastCompanyConfirmPPRCheck = Date.now()
    db.save()

  } catch (e) {
    console.error('ConfirmPPR plugin error:', e)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴘʀᴏsᴇs ᴄᴏɴғɪʀᴍPPR'))
  }
}

handler.command = ['confirmppr', 'cppr']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Konfirmasi PPR (pending)')
handler.owner = true

module.exports = handler

// Listener pesan biasa untuk menangani input delivery data setelah '!confirmppr id <ID>'
handler.onMessage = async (m) => {
  try {
    const userId = m.sender
    if (!global.confirmPPRState || !global.confirmPPRState.has(userId)) return
    const txt = (m.text || '').trim()
    if (!txt) return

    // Deteksi format minimal: harus ada minimal 2 koma => nama, kendaraan, qty...
    if (!/.*,.*,/.test(txt)) return // biarkan chat biasa lewat

    const state = global.confirmPPRState.get(userId)
    const checker = global.confirmPPRCheckers.get(userId)
    if (!checker) {
      global.confirmPPRState.delete(userId)
      return m.reply(formatError('Sesi konfirmasi hilang. Ulangi: !confirmppr id <ID>'))
    }

    m.reply(formatInfo(toSmallCaps('memproses data pengiriman...')))
    const result = await checker.fillDeliveryData(txt)
    global.confirmPPRState.delete(userId)
    if (result.success) return m.reply(formatSuccess(result.message))
    return m.reply(formatError(result.error || 'gagal memproses data, ulangi !confirmppr id <ID>'))
  } catch (e) {
    console.error('confirmppr onMessage error:', e)
  }
}
