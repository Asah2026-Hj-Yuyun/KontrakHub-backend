const repo = require('../repositories/monitoring.repository')
const l = require('./monitoring.logic')
function idValid(v) { if (!/^\d+$/.test(String(v)) || !Number.isSafeInteger(Number(v)) || Number(v)<1 || Number(v)>2147483647) throw l.error('ID tidak valid'); return Number(v) }
function periode(v) { if (!l.periodeValid(v)) throw l.error('Periode harus YYYY-MM'); return v }
function rupiah(v) { if (v === null || v === '' || !Number.isSafeInteger(Number(v)) || Number(v)<=0 || Number(v)>2147483647) throw l.error('Nominal wajib berupa rupiah positif'); return Number(v) }
function catatanValid(v) { if (v != null && (typeof v !== 'string' || v.length>1000)) throw l.error('Catatan maksimal 1000 karakter'); return v }
async function dashboard(bulan) {
  const today=l.hariIni(); const p=periode(bulan ?? today.slice(0,7)); const d=await repo.snapshot(today)
  return {...l.ringkasan(d.units,d.tagihan,d.sewa,today,p), tanggal_acuan: today, units:d.units, reminders:l.reminder(d.tagihan,d.sewa,today).map(({nomor_hp,...r})=>r)}
}
async function daftar(bulan) {
  const today=l.hariIni(); const rows=await repo.tagihan(); const p=bulan === undefined ? null : periode(bulan)
  return rows.filter(t=> !p || t.periode===p).map(({nomor_hp,...t})=>({...t,status:l.statusBayar(t,today)}))
}
async function buat(body) {
  const id=idValid(body.masa_sewa_id), p=periode(body.periode)
  const kontrak=(await repo.sewa()).find(s=>s.id_masa_sewa===id)
  if (!kontrak) throw l.error('Masa sewa tidak ditemukan',404)
  if (p < kontrak.tanggal_mulai.slice(0,7) || (kontrak.tanggal_selesai && p > kontrak.tanggal_selesai.slice(0,7))) throw l.error('Periode di luar masa sewa')
  // Snapshot harga unit; tidak menerima nominal tagihan bebas dari client.
  let due=l.jatuhTempo(p,kontrak.hari_jatuh_tempo)
  if (due < kontrak.tanggal_mulai) due=kontrak.tanggal_mulai
  if (kontrak.tanggal_selesai && due > kontrak.tanggal_selesai) due=kontrak.tanggal_selesai
  const harga=rupiah(kontrak.harga_per_bulan)
  if (body.nominal !== undefined && rupiah(body.nominal)!==harga) throw l.error('Nominal harus sesuai harga sewa unit')
  return repo.tambahTagihan(id,p,harga,due,catatanValid(body.catatan)??null)
}
async function bayar(id,body) {
  const nominal=rupiah(body.nominal)
  if (!l.tanggalValid(body.tanggal_bayar) || body.tanggal_bayar > l.hariIni()) throw l.error('Tanggal bayar tidak valid atau di masa depan')
  if (!['tunai','transfer'].includes(body.metode)) throw l.error('Metode harus tunai atau transfer')
  return repo.bayar(idValid(id),body.tanggal_bayar,body.metode,nominal,catatanValid(body.catatan))
}
async function reminders() {
  const today=l.hariIni(), d=await repo.snapshot(today)
  return l.reminder(d.tagihan,d.sewa,today).map(({nomor_hp,...r})=>r)
}
async function pesan(jenis,id) {
  id=idValid(id)
  let row
  if (jenis==='pembayaran') {
    const t=(await repo.tagihan()).find(t=>t.id_pembayaran===id)
    if (!t || t.tanggal_bayar) throw l.error('Tagihan aktif tidak ditemukan',404)
    row={...t,jenis,tanggal:t.jatuh_tempo}
  } else if (['masa-sewa','kondisi-unit'].includes(jenis)) {
    const s=(await repo.sewa()).find(s=>s.id_masa_sewa===id && s.status==='aktif')
    if (!s || (jenis==='masa-sewa' && !s.tanggal_selesai)) throw l.error('Masa sewa aktif tidak ditemukan',404)
    row={...s,jenis,tanggal:s.tanggal_selesai}
  } else throw l.error('Jenis pesan tidak dikenal')
  return l.whatsapp(row)
}
async function kondisi(id,body,userId) {
  if (!['baik','perlu_perbaikan'].includes(body.kondisi) || !['kosong','terisi'].includes(body.hunian)) throw l.error('Pilih kondisi fisik dan status hunian')
  if (body.catatan!=null && (typeof body.catatan!=='string' || body.catatan.length>1000)) throw l.error('Catatan maksimal 1000 karakter')
  return repo.konfirmasi(idValid(id),body.kondisi,body.hunian,body.catatan||null,idValid(userId))
}
module.exports={dashboard,daftar,buat,bayar,reminders,pesan,kondisi}
