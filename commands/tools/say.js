const { formatError, formatResponse, toSmallCaps } = require('../../lib/font')

const handler = async (m, { text }) => {
  if (!text) return m.reply(formatError('Contoh: !say halo'))
  m.reply(formatResponse(text))
}

handler.command = ['say']
handler.category = 'tools'
handler.description = toSmallCaps('Bot mengulang teks')
handler.owner = false
handler.limit = true

handler.before = async (m) => {
  console.log('before say:', m.sender)
}
handler.all = async (m) => {
  console.log('all hook:', m.text)
}
handler.onMessage = async (m) => {
  if (m.text?.toLowerCase() === 'halo') m.reply(formatResponse('Hai juga!'))
}

module.exports = handler