const repo = require('../repositories/pembayaran.repository')
const monitoring = require('./monitoring.service')
const l = require('./monitoring.logic')
const STATUS_VALID = ['belum_bayar', 'lunas']
function idValid (v) {
  if (!/^\d+$/.test(String(v)) || !Number.isSafeInteger(Number(v)) || Number(v) < 1 || Number(v) > 2147483647) throw l.error('ID tidak valid')
  return Number(v)
}
function formatCrud (row) {
  // Drizzle mengembalikan camelCase; SQL monitoring mengembalikan snake_case.
  const get = (a, b) => row[a] === undefined ? row[b] : row[a]
  const tanggalBayar = get('tanggalBayar', 'tanggal_bayar')
  return { idPembayaran: get('idPembayaran', 'id_pembayaran'), masaSewaId: get('masaSewaId', 'masa_sewa_id'),
    periode: row.periode, nominal: row.nominal, jatuhTempo: get('jatuhTempo', 'jatuh_tempo'),
    status: tanggalBayar ? 'lunas' : 'belum_bayar', tanggalBayar, metode: row.metode,
    catatan: row.catatan, dibuatPada: get('dibuatPada', 'dibuat_pada'), diperbaruiPada: get('diperbaruiPada', 'diperbarui_pada') }
}
async function ambilSemua (periode) {
  if (periode !== undefined && !l.periodeValid(periode)) throw l.error('Periode harus YYYY-MM')
  return (await repo.cariSemua()).filter(r => periode === undefined || r.periode === periode).map(formatCrud)
}
async function ambilSatu (id) {
  const row = await repo.cariSatu(idValid(id))
  if (!row) throw l.error('Pembayaran tidak ditemukan', 404)
  return formatCrud(row)
}
async function buat (body) {
  if (!body || !l.periodeValid(body.periode)) throw l.error('Periode tagihan wajib diisi (YYYY-MM)')
  if ((body.status !== undefined && body.status !== 'belum_bayar') || body.tanggal_bayar != null || body.metode != null) {
    throw l.error('Buat tagihan belum bayar terlebih dahulu, lalu gunakan endpoint pelunasan')
  }
  return monitoring.buat(body)
}
async function ubahData (id, body) {
  if (!body || typeof body !== 'object') throw l.error('Data pembayaran tidak valid')
  const current = await ambilSatu(id)
  if (body.nominal !== undefined && Number(body.nominal) !== current.nominal) throw l.error('Nominal tagihan tidak boleh diubah')
  if (body.periode !== undefined && body.periode !== current.periode) throw l.error('Periode tagihan tidak boleh diubah')
  if (body.masa_sewa_id !== undefined && Number(body.masa_sewa_id) !== current.masaSewaId) throw l.error('Masa sewa tagihan tidak boleh diubah')
  if (body.status !== undefined && !STATUS_VALID.includes(body.status)) throw l.error('Status pembayaran harus belum_bayar atau lunas')
  if (body.catatan !== undefined && body.catatan !== null && (typeof body.catatan !== 'string' || body.catatan.length > 1000)) throw l.error('Catatan maksimal 1000 karakter')
  const wantsPayment = body.status === 'lunas' || body.tanggal_bayar != null || body.metode != null
  if (current.status === 'lunas') {
    if (body.status === 'belum_bayar' || (body.tanggal_bayar !== undefined && body.tanggal_bayar !== current.tanggalBayar) || (body.metode !== undefined && body.metode !== current.metode)) throw l.error('Pembayaran lunas tidak dapat dibatalkan atau diubah', 409)
  } else if (wantsPayment) {
    if (body.status === 'belum_bayar') throw l.error('Status dan tanggal bayar tidak konsisten')
    // Jalur pelunasan yang sama: tanggal valid, metode valid, UPDATE atomik.
    return formatCrud(await monitoring.bayar(id, { nominal: current.nominal, tanggal_bayar: body.tanggal_bayar, metode: body.metode, catatan: body.catatan }))
  }
  if (body.catatan === undefined) return current
  const row = await repo.ubahCatatan(idValid(id), body.catatan)
  if (!row) throw l.error('Pembayaran tidak ditemukan', 404)
  return formatCrud(row)
}
async function hapusData (id) {
  const current = await ambilSatu(id)
  if (current.status === 'lunas') throw l.error('Pembayaran lunas tidak boleh dihapus', 409)
  if (!await repo.hapusBelumBayar(idValid(id))) throw l.error('Tagihan sudah berubah atau tidak ditemukan', 409)
}
module.exports = { ambilSemua, ambilSatu, buat, ubahData, hapusData, formatCrud }
