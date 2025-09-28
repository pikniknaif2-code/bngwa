const { formatResponse, toSmallCaps } = require('../../lib/font')

const handler = async (m, { conn }) => {
  m.reply(formatResponse('Pong!'))
}

handler.command = ['ping']
handler.category = 'owner'
handler.description = toSmallCaps('Cek respon bot')
handler.owner = true

module.exports = handler