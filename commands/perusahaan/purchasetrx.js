const PurchaseTransactionChecker = require('../../services/purchaseTransactionChecker')
const { toSmallCaps, formatError, formatInfo, formatSuccess } = require('../../lib/font')

/*
Tambah Transaksi Purchase
Format cepat (single line):
  !purchasetrx PL,SUPPLIER,tipebayar,termin,invoice,Item1,Qty1,Disc1,Item2,Qty2,Disc2
Contoh:
  !purchasetrx PL,TOKO AP CIKADU,piutang,0,INV8899,barang a,10,0,barang b,5,0

Atau mode step (multi step):
  1. !purchasetrx start
  2. Bot: minta Type,Supplier,Payment,Termin,Invoice => kirim: PL,TOKO AP CIKADU,piutang,0,INV8899
  3. Tambah item: barang a,10,0
  4. Tambah item: barang b,5,0
  5. Ketik: selesai (atau finish) untuk submit
  6. batal untuk cancel
*/

global.purchaseTrxState = global.purchaseTrxState || new Map()

aSyncReply = async (m, text) => m.reply(text)

function formatStatePreview(st) {
  const header = `${toSmallCaps('Draft Purchase:')} ${st.type || '-'} | ${st.supplier || '-'} | ${st.payment || '-'} | Termin:${st.termin || '-'} | Inv:${st.invoice || '-'}`
  if (!st.items.length) return header + `\n${toSmallCaps('Belum ada item. Tambah:')} nama,qty,disc`;
  const items = st.items.map((it,i)=>`${i+1}. ${toSmallCaps(it.name)} x${it.qty} d${it.discount}`).join('\n')
  return header + '\n' + items
}

const handler = async (m, { conn, args, text }) => {
  try {
    const userId = m.sender

    if (!global.companySessions || !global.companySessions.has(userId)) {
      return m.reply(formatError('ʜᴀʀᴜs ʟᴏɢɪɴ ᴅᴜʟᴜ (!login)'))
    }
    const session = global.companySessions.get(userId)
    if (!session.page) return m.reply(formatError('sᴇssɪᴏɴ ɪɴᴠᴀʟɪᴅ. !login ulang'))

    // Single line quick mode (argument setelah command)
    if (text && !/^start$/i.test(args[0]||'')) {
      const quick = text.trim()
      // Pastikan mengandung minimal 8 bagian
      const parts = quick.split(',')
      if (parts.length >= 8) {
        let checker = new PurchaseTransactionChecker(session.page)
        m.reply(formatInfo(toSmallCaps('Memproses transaksi purchase cepat...')))
        const res = await checker.createPurchaseTransaction(quick)
        if (!res.success) return m.reply(formatError(res.error || 'gagal membuat transaksi'))
        return m.reply(formatSuccess(`${toSmallCaps('Transaksi Berhasil:')}\nSupplier: ${toSmallCaps(res.data.supplier)}\nItems: ${res.data.itemsProcessed}\nStatus: ${toSmallCaps(res.data.status)}`))
      }
    }

    // Step mode
    const sub = (args[0]||'').toLowerCase()
    let state = global.purchaseTrxState.get(userId)

    if (sub === 'start') {
      state = { step: 'header', type:null, supplier:null, payment:null, termin:null, invoice:null, items:[] }
      global.purchaseTrxState.set(userId, state)
      return m.reply(formatInfo(`${toSmallCaps('Masukkan Header:')} Type,Supplier,Payment,Termin,Invoice\nContoh: PL,TOKO AP CIKADU,piutang,0,INV8899`))
    }

    if (!state) {
      return m.reply(formatInfo(`${toSmallCaps('Format cepat:')} !purchasetrx PL,SUPPLIER,tipebayar,termin,invoice,Item,Qty,Disc\n${toSmallCaps('Atau:')} !purchasetrx start`))
    }

    // At this point we are in an active state conversation
    return m.reply(formatInfo(`${toSmallCaps('Sedang mode transaksi. Kirim data sesuai instruksi atau ketik:')} batal`))

  } catch (e) {
    console.error('purchase trx cmd error:', e)
    return m.reply(formatError('ᴇʀʀᴏʀ ᴘᴜʀᴄʜᴀsᴇ ᴛʀx'))
  }
}

handler.onMessage = async (m, { conn }) => {
  try {
    const userId = m.sender
    let state = global.purchaseTrxState.get(userId)
    if (!state) return

    const txt = (m.text || '').trim()
    if (!txt) return

    if (/^(batal|cancel)$/i.test(txt)) {
      global.purchaseTrxState.delete(userId)
      return m.reply(formatError('ᴛʀᴀɴsᴀᴋsɪ ᴅɪʙᴀᴛᴀʟᴋᴀɴ'))
    }

    if (state.step === 'header') {
      const parts = txt.split(',').map(p=>p.trim())
      if (parts.length < 5) return m.reply(formatError('Format header: Type,Supplier,Payment,Termin,Invoice'))
      ;[state.type,state.supplier,state.payment,state.termin,state.invoice] = parts.slice(0,5)
      state.step = 'items'
      m.reply(formatSuccess(`${toSmallCaps('Header OK. Tambah item:')} Nama,Qty,Disc\n${toSmallCaps('Ketik selesai jika sudah')}`))
      m.reply(formatStatePreview(state))
      return
    }

    if (state.step === 'items') {
      if (/^(selesai|finish|save)$/i.test(txt)) {
        if (!state.items.length) return m.reply(formatError('Belum ada item'))
        // Build quick string & submit via service
        const line = [state.type,state.supplier,state.payment,state.termin,state.invoice]
          .concat(state.items.flatMap(it=>[it.name,it.qty,it.discount])).join(',')
        const session = global.companySessions.get(userId)
        if (!session || !session.page) return m.reply(formatError('Session hilang, login lagi'))
        const checker = new PurchaseTransactionChecker(session.page)
        m.reply(formatInfo(toSmallCaps('Menyimpan transaksi...')))
        const res = await checker.createPurchaseTransaction(line)
        if (!res.success) return m.reply(formatError(res.error || 'gagal simpan'))
        global.purchaseTrxState.delete(userId)
        return m.reply(formatSuccess(`${toSmallCaps('Tersimpan:')} ${toSmallCaps(res.data.invoice)} Items:${res.data.itemsProcessed} Status:${toSmallCaps(res.data.status)}`))
      }

      // Parse item line: nama,qty,disc
      const parts = txt.split(',').map(p=>p.trim())
      if (parts.length < 3) return m.reply(formatError('Format item: Nama,Qty,Disc atau selesai'))
      const [name, qty, discount] = parts
      state.items.push({ name, qty, discount })
      m.reply(formatSuccess(`${toSmallCaps('Item ditambah.')}`))
      m.reply(formatStatePreview(state))
      return
    }

  } catch (e) {
    console.error('onMessage purchasetrx error:', e)
    return m.reply(formatError('ᴇʀʀᴏʀ ᴏɴᴍᴇssᴀɢᴇ ᴛʀx'))
  }
}

handler.command = ['purchasetrx','purchasetx','addpurchase', 'purtrx']
handler.category = 'perusahaan'
handler.description = toSmallCaps('Tambah transaksi purchase')
handler.owner = true

module.exports = handler
