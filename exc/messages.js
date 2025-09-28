const messages = {
    welcome: `🤖 ꜱᴇʟᴀᴍᴀᴛ ᴅᴀᴛᴀɴɢ ᴅɪ ʙᴏᴛ ᴛᴇʟᴇɢʀᴀᴍ!

✨ ʙᴏᴛ ɪɴɪ ꜱɪᴀᴘ ᴍᴇᴍʙᴀɴᴛᴜ ᴀɴᴅᴀ
🚀 ɢᴜɴᴀᴋᴀɴ ʙᴜᴛᴛᴏɴ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇᴍᴜʟᴀɪ`,

    downloadMessage: `📥 ꜰɪᴛᴜʀ ᴅᴏᴡɴʟᴏᴀᴅ

🔧 ꜰɪᴛᴜʀ ɪɴɪ ꜱᴇᴅᴀɴɢ ᴅᴀʟᴀᴍ ᴘᴇɴɢᴇᴍʙᴀɴɢᴀɴ
⏳ ꜱɪʟᴀᴋᴀɴ ᴛᴜɴɢɢᴜ ᴜᴘᴅᴀᴛᴇ ꜱᴇʟᴀɴᴊᴜᴛɴʏᴀ`
};

const keyboards = {
    mainMenu: {
        reply_markup: {
            inline_keyboard: [
                [{ text: '📥 ᴅᴏᴡɴʟᴏᴀᴅ', callback_data: 'download' }, { text: '📊 ᴇxᴄᴇʟ', callback_data: 'excel' }],
                [{ text: '📚 ᴇxᴄᴇʟ ᴘᴇꜱᴀɴᴛʀᴇɴ', callback_data: 'pesantren_menu' }]
            ]
        }
    },
    
    backToMenu: {
        reply_markup: {
            inline_keyboard: [
                [{ text: '🔙 ᴋᴇᴍʙᴀʟɪ ᴋᴇ ᴍᴇɴᴜ ᴜᴛᴀᴍᴀ', callback_data: 'back_to_menu' }]
            ]
        }
    }
};

module.exports = { messages, keyboards };
