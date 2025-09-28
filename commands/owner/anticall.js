const { formatError, formatSuccess, formatInfo, toSmallCaps } = require('../../lib/font')

const handler = async (m, { args, db }) => {
  if (!db.list().settings) db.list().settings = { anticall: false }

  if (!args[0]) return m.reply(formatInfo(`Contoh:\n!anticall on\n!anticall off`))

  if (args[0].toLowerCase() === 'on') {
    db.list().settings.anticall = true
    await db.save()
    return m.reply(formatSuccess('Anti-Call diaktifkan. Bot akan menolak semua panggilan.'))
  }

  if (args[0].toLowerCase() === 'off') {
    db.list().settings.anticall = false
    await db.save()
    return m.reply(formatInfo('Anti-Call dimatikan.'))
  }

  return m.reply(formatError('Pilihan hanya: on / off'))
}

handler.command = ['anticall']
handler.category = 'owner'
handler.description = toSmallCaps('Mengaktifkan/menonaktifkan anti-call')
handler.owner = true

module.exports = handler