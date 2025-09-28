/**
 * Font Handler - Mengkonversi teks ke font ᴘᴇʀʙᴀʀᴜɪ
 * Font ini menggunakan Small Caps Unicode characters
 */

// Mapping karakter normal ke small caps
const fontMap = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ғ', 'g': 'ɢ', 'h': 'ʜ',
    'i': 'ɪ', 'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ',
    'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x',
    'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ғ', 'G': 'ɢ', 'H': 'ʜ',
    'I': 'ɪ', 'J': 'ᴊ', 'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ',
    'Q': 'ǫ', 'R': 'ʀ', 'S': 's', 'T': 'ᴛ', 'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x',
    'Y': 'ʏ', 'Z': 'ᴢ'
};

/**
 * Mengkonversi teks normal ke font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} text - Teks yang akan dikonversi
 * @returns {string} - Teks dengan font ᴘᴇʀʙᴀʀᴜɪ
 */
function toSmallCaps(text) {
    if (!text || typeof text !== 'string') return text;
    
    return text.split('').map(char => {
        return fontMap[char] || char;
    }).join('');
}

/**
 * Mengkonversi array teks ke font ᴘᴇʀʙᴀʀᴜɪ
 * @param {Array} textArray - Array berisi teks
 * @returns {Array} - Array dengan teks terkonversi
 */
function arrayToSmallCaps(textArray) {
    if (!Array.isArray(textArray)) return textArray;
    
    return textArray.map(text => toSmallCaps(text));
}

/**
 * Template untuk menu dengan font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} title - Judul menu
 * @param {Array} items - Array item menu
 * @returns {string} - Menu terformat dengan font
 */
function createMenu(title, items) {
    let menu = `┌─⭓ ${toSmallCaps(title)}\n`;
    
    if (Array.isArray(items)) {
        items.forEach(item => {
            menu += `│ ${toSmallCaps(item)}\n`;
        });
    }
    
    menu += `└───────⭓`;
    return menu;
}

/**
 * Template untuk response dengan font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} message - Pesan yang akan diformat
 * @returns {string} - Pesan terformat dengan font
 */
function formatResponse(message) {
    return toSmallCaps(message);
}

/**
 * Template untuk error message dengan font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} error - Pesan error
 * @returns {string} - Error message terformat
 */
function formatError(error) {
    return `❌ ${toSmallCaps(error)}`;
}

/**
 * Template untuk success message dengan font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} success - Pesan sukses
 * @returns {string} - Success message terformat
 */
function formatSuccess(success) {
    return `✅ ${toSmallCaps(success)}`;
}

/**
 * Template untuk info message dengan font ᴘᴇʀʙᴀʀᴜɪ
 * @param {string} info - Pesan info
 * @returns {string} - Info message terformat
 */
function formatInfo(info) {
    return `ℹ️ ${toSmallCaps(info)}`;
}

module.exports = {
    toSmallCaps,
    arrayToSmallCaps,
    createMenu,
    formatResponse,
    formatError,
    formatSuccess,
    formatInfo,
    fontMap
};