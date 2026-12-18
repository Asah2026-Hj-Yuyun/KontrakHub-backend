const express = require('express')
const { auth, peran } = require('../middleware/auth')
const { ok, gagal } = require('../utils/respon')
const { pool } = require('../db')
const router = express.Router()
const replies = {
  keluhan: 'Keluhan dikenali. Hubungi pengelola untuk tindak lanjut. Keluhan belum disimpan.',
  tanya_aturan: 'Aturan belum terhubung ke sistem. Silakan konfirmasi kepada pengelola.',
  info_lokasi: 'Alamat resmi belum dikonfirmasi. Silakan hubungi pengelola.',
  info_kontak: 'Silakan cek kontak yang telah dikonfirmasi oleh pengelola.',
  status_pembayaran: 'Buka menu Pembayaran untuk melihat status masing-masing tagihan.',
  cek_jatuh_tempo: 'Buka Reminder & WhatsApp untuk melihat daftar jatuh tempo.',
  lainnya: 'Saya belum memahami pertanyaan itu. Coba tanyakan unit kosong atau fasilitas unit.'
}
router.post('/assistant', auth, peran('pemilik','pendamping'), async (req,res) => {
  const pesan = typeof req.body?.pesan === 'string' ? req.body.pesan.trim() : ''
  if (!pesan || pesan.length > 500) return gagal(res,400,'Tulis pertanyaan sepanjang 1–500 karakter.')
  let prediction
  try {
    const response = await fetch(process.env.AI_INTENT_URL || 'http://127.0.0.1:8000/intent',{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({pesan}),
      signal:AbortSignal.timeout(8000), redirect:'error'
    })
    if (!response.ok) throw Error()
    prediction = await response.json()
    if (typeof prediction.intent !== 'string' || !Number.isFinite(prediction.confidence) ||
        prediction.confidence < 0 || prediction.confidence > 1) throw Error()
  } catch { return gagal(res,503,'Layanan AI belum siap. Periksa terminal AI dan coba lagi.') }
  const {intent,confidence} = prediction
  if (Object.hasOwn(replies,intent)) return ok(res,{intent,confidence,jawaban:replies[intent],sumber:'Panduan aplikasi'})
  if (!['cek_unit','tanya_fasilitas'].includes(intent)) return gagal(res,502,'Intent belum didukung.')
  const code = pesan.match(/\b(?:ktr|unit)\s*[- ]?\s*(?:no\.?|nomor)?\s*(\d+)\b/i)
  const {rows} = await pool.query('SELECT kode_unit,status,harga_per_bulan,kamar_tidur,kamar_mandi,dapur FROM unit ORDER BY kode_unit')
  const unit = code && rows.find(r=>r.kode_unit.toUpperCase()==='KTR-'+code[1].padStart(2,'0'))
  const empty = rows.filter(r=>r.status==='kosong')
  let jawaban
  if (!rows.length) jawaban='Data unit belum tersedia.'
  else if (code && !unit) jawaban='Kode unit tidak ditemukan. Periksa daftar unit.'
  else if (intent==='tanya_fasilitas') jawaban=unit ?
    unit.kode_unit+' memiliki '+unit.kamar_tidur+' kamar tidur, '+unit.kamar_mandi+' kamar mandi dan '+unit.dapur+' dapur.' :
    'Sebutkan nomor unit, misalnya “Apa fasilitas unit 2?”'
  else if (unit) jawaban=unit.kode_unit+' tercatat '+unit.status+'. Harga per bulan '+(unit.harga_per_bulan==null?'belum diisi':'Rp'+unit.harga_per_bulan.toLocaleString('id-ID'))+'.'
  else jawaban=empty.length+' dari '+rows.length+' unit tercatat kosong'+(empty.length?' ('+empty.map(x=>x.kode_unit).join(', ')+')':'')+'. Periksa kondisi fisik sebelum menawarkan unit.'
  return ok(res,{intent,confidence,jawaban,sumber:'PostgreSQL · data unit'})
})
module.exports=router
