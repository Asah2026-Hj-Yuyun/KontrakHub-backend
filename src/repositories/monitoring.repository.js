// SQL berparameter via pool yang sudah tersedia di src/db/index.js.
const { pool } = require('../db')
const { error } = require('../services/monitoring.logic')
const q = (sql, params = [], client = pool) => client.query(sql, params).then(r => r.rows)
const selectTagihan = `SELECT b.id_pembayaran,b.masa_sewa_id,b.periode,b.nominal,b.jatuh_tempo::text,b.tanggal_bayar::text,b.metode,b.catatan,b.diperbarui_pada,u.kode_unit,p.nama,p.nomor_hp FROM pembayaran b JOIN masa_sewa s ON s.id_masa_sewa=b.masa_sewa_id JOIN unit u ON u.id_unit=s.unit_id JOIN penyewa p ON p.id_penyewa=s.penyewa_id`
const selectSewa = `SELECT s.id_masa_sewa,s.unit_id,s.penyewa_id,s.status,s.tanggal_mulai::text,s.tanggal_selesai::text,s.hari_jatuh_tempo,u.kode_unit,u.harga_per_bulan,p.nama,p.nomor_hp FROM masa_sewa s JOIN unit u ON u.id_unit=s.unit_id JOIN penyewa p ON p.id_penyewa=s.penyewa_id`
const selectUnit = `SELECT u.id_unit,u.kode_unit,u.status,u.harga_per_bulan,k.kondisi,k.hunian,k.catatan,k.diperiksa_pada, (k.id_kondisi IS NULL OR k.hunian <> u.status OR EXISTS(SELECT 1 FROM masa_sewa s WHERE s.unit_id=u.id_unit AND s.status='aktif' AND s.tanggal_selesai < $1::date AND (k.diperiksa_pada IS NULL OR (k.diperiksa_pada AT TIME ZONE 'Asia/Jakarta')::date <= s.tanggal_selesai))) AS perlu_konfirmasi FROM unit u LEFT JOIN LATERAL (SELECT * FROM kondisi_unit WHERE unit_id=u.id_unit ORDER BY diperiksa_pada DESC,id_kondisi DESC LIMIT 1) k ON true ORDER BY u.kode_unit`
const tagihan = client => q(selectTagihan+' ORDER BY b.periode DESC,b.jatuh_tempo,b.id_pembayaran',[],client)
const sewa = client => q(selectSewa+' ORDER BY s.id_masa_sewa',[],client)
const units = (today,client) => q(selectUnit,[today],client)
async function snapshot(today) {
  const c = await pool.connect()
  try {
    await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const result = { units: await units(today,c), tagihan: await tagihan(c), sewa: await sewa(c) }
    await c.query('COMMIT'); return result
  } catch(e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
}
async function tambahTagihan(id,periode,nominal,tanggal,catatan=null) {
  return (await q('INSERT INTO pembayaran(masa_sewa_id,periode,nominal,jatuh_tempo,catatan) VALUES($1,$2,$3,$4,$5) RETURNING *, jatuh_tempo::text AS jatuh_tempo, tanggal_bayar::text AS tanggal_bayar',[id,periode,nominal,tanggal,catatan]))[0]
}
async function bayar(id,tanggal,metode,nominal,catatan) {
  // Satu UPDATE atomik: pembayaran ganda atau nominal tidak cocok tidak diterapkan.
  const result = await q('UPDATE pembayaran SET tanggal_bayar=$2,metode=$3,diperbarui_pada=now(),catatan=CASE WHEN $5::boolean THEN $6::text ELSE catatan END WHERE id_pembayaran=$1 AND tanggal_bayar IS NULL AND nominal=$4 RETURNING *, jatuh_tempo::text AS jatuh_tempo, tanggal_bayar::text AS tanggal_bayar',[id,tanggal,metode,nominal,catatan!==undefined,catatan??null])
  if (result.length) return result[0]
  const existing = await q('SELECT id_pembayaran,tanggal_bayar,nominal FROM pembayaran WHERE id_pembayaran=$1',[id])
  if (!existing.length) throw error('Tagihan tidak ditemukan',404)
  if (existing[0].tanggal_bayar) throw error('Tagihan sudah lunas',409)
  throw error('Nominal harus sama dengan tagihan (MVP pembayaran penuh)')
}
async function konfirmasi(id,kondisi,hunian,catatan,penggunaId) {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    const u = await q('SELECT id_unit FROM unit WHERE id_unit=$1 FOR UPDATE',[id],c)
    if (!u.length) throw error('Unit tidak ditemukan',404)
    const aktif = await q("SELECT id_masa_sewa FROM masa_sewa WHERE unit_id=$1 AND status='aktif'",[id],c)
    // Konfirmasi fisik disimpan, tetapi unit dengan sewa aktif tidak langsung ditawarkan.
    const statusUnit = hunian === 'kosong' && aktif.length ? 'terisi' : hunian
    const result = (await q('INSERT INTO kondisi_unit(unit_id,kondisi,hunian,catatan,pengguna_id) VALUES($1,$2,$3,$4,$5) RETURNING *',[id,kondisi,hunian,catatan,penggunaId],c))[0]
    await q('UPDATE unit SET status=$2,diperbarui_pada=now() WHERE id_unit=$1',[id,statusUnit],c)
    await c.query('COMMIT')
    return { ...result, status_unit: statusUnit, perlu_tindak_lanjut: statusUnit !== hunian }
  } catch(e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
}
module.exports = { snapshot, tambahTagihan, bayar, konfirmasi, tagihan, sewa, units }
