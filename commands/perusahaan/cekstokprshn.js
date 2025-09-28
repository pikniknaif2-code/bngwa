const { formatError, formatSuccess, formatInfo, toSmallCaps } = require('../../lib/font')
const StockChecker = require('../../services/stockChecker')

const handler = async (m, { conn, args, db }) => {
  try {
    const userId = m.sender
    
    // Check if user has active company session
    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ᴀɴᴅᴀ ʜᴀʀᴜs ʟᴏɢɪɴ ᴋᴇ sɪsᴛᴇᴍ ᴘᴇʀᴜsᴀʜᴀᴀɴ ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ!\\n\\nGunakan: !login'))
    }

    // Check if item name is provided
    if (!args.length || !args[0]) {
      return m.reply(formatInfo(`${toSmallCaps('Format:')} !stok [nama barang]\\n\\n${toSmallCaps('Contoh:')}\\n• !stok air mineral galon\\n• !stok benang katun,benang polyester\\n\\n💡 ${toSmallCaps('Tip: Gunakan koma untuk cek multiple item sekaligus')}`))
    }

    const itemName = args.join(' ')
    const session = global.companySessions.get(userId)
    
    // Validate company session
    if (!session.page || !session.scraper) {
      return m.reply(formatError('sᴇssɪᴏɴ ᴘᴇʀᴜsᴀʜᴀᴀɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ. Silakan login ulang dengan !login'))
    }

    m.reply(formatInfo(`🏢 ${toSmallCaps('Mengecek stok perusahaan untuk:')} ${itemName}\\n\\n📊 ${toSmallCaps('Company:')} Perusahaan\\n⏳ ${toSmallCaps('Processing... mohon tunggu...')}`))

    try {
      // Initialize StockChecker with company session page (same flow as stockChecker.js)
      const stockChecker = new StockChecker(session.page)
      
      // Search for company stock using same method as stockChecker.js
      const result = await stockChecker.searchStock(itemName)
      
      if (result.success && result.data && result.data.length > 0) {
        // Format result with company branding
        let formattedResult = stockChecker.formatStockResult(result.data)
        
        // Add company header
        const companyHeader = `🏢 ${toSmallCaps('Hasil Cek Stok Perusahaan')}\\n🏭 ${toSmallCaps('Perusahaan')}\\n\\n`
        formattedResult = companyHeader + formattedResult
        
        // Split message if too long (same logic as stockChecker.js)
        const maxLength = 4000
        if (formattedResult.length > maxLength) {
          const chunks = []
          let currentChunk = ''
          const lines = formattedResult.split('\\n')
          
          for (const line of lines) {
            if ((currentChunk + line + '\\n').length > maxLength) {
              if (currentChunk) chunks.push(currentChunk.trim())
              currentChunk = line + '\\n'
            } else {
              currentChunk += line + '\\n'
            }
          }
          if (currentChunk) chunks.push(currentChunk.trim())
          
          // Send chunks with company branding
          for (let i = 0; i < chunks.length; i++) {
            const header = i === 0 ? '' : `🏢 ${toSmallCaps('Company Stock')} (${i + 1}/${chunks.length})\\n\\n`
            await conn.sendMessage(m.chat, { text: header + chunks[i] }, { quoted: m })
            
            // Delay between messages
            if (i < chunks.length - 1) {
              await new Promise(resolve => setTimeout(resolve, 1000))
            }
          }
        } else {
          await conn.sendMessage(m.chat, { text: formattedResult }, { quoted: m })
        }
        
        // Update company usage stats
        let user = db.list().user[userId] ||= { exp: 0, limit: 10, money: 0, premium: false }
        user.companyStockChecks = (user.companyStockChecks || 0) + 1
        user.lastCompanyStockCheck = Date.now()
        await db.save()
        
      } else {
        return m.reply(formatError(`🏢 ${toSmallCaps('Stok perusahaan tidak ditemukan untuk:')} ${itemName}\\n\\n${toSmallCaps('Pastikan nama barang sudah benar.')}`))
      }

    } catch (error) {
      console.error('Company stock check error:', error)
      
      // Check if company session is still valid (same validation as stockChecker.js)
      try {
        const currentUrl = await session.page.url()
        if (currentUrl.includes('/login')) {
          // Company session expired, remove it
          global.companySessions.delete(userId)
          return m.reply(formatError('sᴇssɪᴏɴ ᴘᴇʀᴜsᴀʜᴀᴀɴ ᴇxᴘɪʀᴇᴅ. Silakan login ulang dengan !login'))
        }
      } catch (e) {
        // Page might be closed
        global.companySessions.delete(userId)
        return m.reply(formatError('sᴇssɪᴏɴ ᴇʀʀᴏʀ. Silakan login ulang dengan !login'))
      }
      
      return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sᴀᴀᴛ ᴍᴇɴɢᴇᴄᴇᴋ sᴛᴏᴋ ᴘᴇʀᴜsᴀʜᴀᴀɴ. Silakan coba lagi.'))
    }

  } catch (error) {
    console.error('Company stock handler error:', error)
    return m.reply(formatError('ᴛᴇʀᴊᴀᴅɪ ᴋᴇsᴀʟᴀʜᴀɴ sɪsᴛᴇᴍ ᴘᴇʀᴜsᴀʜᴀᴀɴ. Silakan coba lagi.'))
  }
}

handler.command = ['stok']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Cek stok perusahaan')
handler.owner = true

module.exports = handler