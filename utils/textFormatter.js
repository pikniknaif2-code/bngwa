const { toSmallCaps } = require('../lib/font')

/**
 * Text formatting utilities for services
 */

function formatTableHeader(headers) {
    if (!Array.isArray(headers)) return ''
    return headers.map(header => toSmallCaps(header)).join(' | ')
}

function formatDataRow(data) {
    if (!Array.isArray(data)) return data
    return data.map(item => {
        if (typeof item === 'string') {
            return toSmallCaps(item)
        }
        return item
    })
}

function formatStatus(status) {
    if (!status || typeof status !== 'string') return status
    
    const statusMap = {
        'active': '🟢 ᴀᴄᴛɪᴠᴇ',
        'inactive': '🔴 ɪɴᴀᴄᴛɪᴠᴇ',
        'pending': '🟡 ᴘᴇɴᴅɪɴɢ',
        'completed': '✅ ᴄᴏᴍᴘʟᴇᴛᴇᴅ',
        'failed': '❌ ғᴀɪʟᴇᴅ',
        'processing': '⏳ ᴘʀᴏᴄᴇssɪɴɢ',
        'cancelled': '🚫 ᴄᴀɴᴄᴇʟʟᴇᴅ'
    }
    
    const lowerStatus = status.toLowerCase()
    return statusMap[lowerStatus] || toSmallCaps(status)
}

module.exports = {
    toSmallCaps,
    formatTableHeader,
    formatDataRow,
    formatStatus
}