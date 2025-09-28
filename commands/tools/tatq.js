// commands/tools/tatq.js
const { toSmallCaps } = require('../../lib/font')

const handler = async (m, { conn, usedPrefix, command }) => {
  let txt = `
╭───〔 *${toSmallCaps('TATQ - About Bot')}* 〕
│👨‍💻 *${toSmallCaps('Developer')}:* ${toSmallCaps('Ndikzone')}
│🤖 *${toSmallCaps('AI Support')}:* ${toSmallCaps('ChatGPT')}
│⚙️ *${toSmallCaps('Handler Engine')}:* ${toSmallCaps('DeepSeek')}
│🐞 *${toSmallCaps('Error Tracker')}:* ${toSmallCaps('Gemini')}
│📌 *${toSmallCaps('Command')}:* ${usedPrefix + command}
╰───────────────
  `

  await m.reply(txt.trim())
}

handler.command = ['tatq']
handler.category = 'tools'
handler.description = toSmallCaps('Menampilkan informasi pembuat bot dan teknologi pendukung')
handler.owner = false

module.exports = handler