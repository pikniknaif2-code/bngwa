const { formatError, formatSuccess, formatInfo, toSmallCaps } = require('../../lib/font')

const handler = async (m, { args, db }) => {
  if (!m.isGroup) return m.reply(formatError('Fitur ini hanya untuk grup!'))
  let group = db.list().group[m.chat] ||= { welcome: false }

  if (!args[0]) return m.reply(formatInfo(`Contoh:\n!welcome on\n!welcome off`))

  if (args[0].toLowerCase() === 'on') {
    group.welcome = true
    await db.save()
    return m.reply(formatSuccess('Welcome/Leave aktif di grup ini'))
  } else if (args[0].toLowerCase() === 'off') {
    group.welcome = false
    await db.save()
    return m.reply(formatInfo('Welcome/Leave dimatikan di grup ini'))
  } else {
    return m.reply(formatError('Pilihan hanya: on / off'))
  }
}

handler.command = ['welcome']
handler.category = 'group'
handler.description = toSmallCaps('Mengaktifkan/menonaktifkan pesan welcome & leave di grup')
handler.group = true
handler.admin = true
handler.botAdmin = false

module.exports = handler