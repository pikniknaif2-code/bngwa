const { toSmallCaps, createMenu } = require('../../lib/font')

const handler = async (m, { conn, usedPrefix }) => {
  let teks = `*── 「 ${toSmallCaps('ALL MENU')} 」 ──*\n\n`
  
  // Kelompokkan command berdasarkan kategori
  let categories = {}
  for (let plugin of global.plugins) {
    let cat = plugin.category || 'lainnya'
    if (!categories[cat]) categories[cat] = []
    categories[cat].push(plugin)
  }

  // Looping kategori (skip kategori perusahaan dari tampilan umum)
  for (let [cat, cmds] of Object.entries(categories)) {
    if (cat === 'perusahaan') continue
    teks += `\n*${toSmallCaps(cat.toUpperCase())}*\n`
    for (let cmd of cmds) {
      let commands = cmd.command.map(c => usedPrefix + c).join(', ')
      teks += `• ${commands} → ${toSmallCaps(cmd.description || '-')}\n`
    }
  }

  teks += `\n${toSmallCaps('Fitur perusahaan tersembunyi. Ketik !helpprshn untuk menu perusahaan.')}`

  m.reply(teks.trim())
}

handler.command = ['allmenu', 'menu', 'help']
handler.category = 'tools'
handler.description = toSmallCaps('Menampilkan semua menu/command bot')
handler.owner = false
handler.limit = false

module.exports = handler