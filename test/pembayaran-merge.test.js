const test = require('node:test')
const assert = require('node:assert/strict')
const l = require('../src/services/monitoring.logic')
const fake = { row: null, calls: [] }
const reset = () => { fake.row = { idPembayaran: 1, masaSewaId: 2, periode: '2026-12', nominal: 600000, jatuhTempo: '2026-12-08', tanggalBayar: null, metode: null, catatan: null }; fake.calls = [] }
const payRepo = { cariSemua: async () => [fake.row], cariSatu: async () => fake.row,
  ubahCatatan: async (id, catatan) => (fake.row = { ...fake.row, catatan }),
  hapusBelumBayar: async () => { fake.calls.push('delete'); return fake.row.tanggalBayar ? null : fake.row } }
const monitoringRepo = { sewa: async () => [{ id_masa_sewa: 2, tanggal_mulai: '2026-12-01', tanggal_selesai: '2026-12-31', hari_jatuh_tempo: 8, harga_per_bulan: 600000 }],
  tambahTagihan: async (...args) => { fake.calls.push(args); return { id_pembayaran: 1, masa_sewa_id: args[0], periode: args[1], nominal: args[2], jatuh_tempo: args[3], catatan: args[4], tanggal_bayar: null } },
  bayar: async (...args) => { fake.calls.push(args); return { id_pembayaran: 1, masa_sewa_id: 2, periode: '2026-12', nominal: args[3], tanggal_bayar: args[1], metode: args[2], catatan: args[4] } } }
for (const [path,exports] of [['../src/repositories/pembayaran.repository',payRepo],['../src/repositories/monitoring.repository',monitoringRepo]]) require.cache[require.resolve(path)] = { id: require.resolve(path), loaded: true, exports }
const s = require('../src/services/pembayaran.service')
const m = require('../src/services/monitoring.service')
test('merge: tagihan wajib periode, nominal mengikuti unit, catatan diteruskan', async () => {
  reset(); await assert.rejects(s.buat({masa_sewa_id:2,nominal:600000}), /Periode/)
  await assert.rejects(s.buat({masa_sewa_id:2,periode:'2026-12',nominal:1}), /harga/)
  const r = await s.buat({masa_sewa_id:2,periode:'2026-12',nominal:600000,catatan:'uji'})
  assert.deepEqual(fake.calls, [[2,'2026-12',600000,'2026-12-08','uji']]); assert.equal(r.nominal,600000)
})
test('merge: format CRUD dan status monitoring konsisten', async () => {
  reset(); assert.equal((await s.ambilSemua())[0].status,'belum_bayar')
  assert.equal((await s.ambilSemua('2026-11')).length,0)
  assert.equal(l.statusBayar({tanggal_bayar:null,jatuh_tempo:'2026-12-08'},'2026-12-09'),'terlambat')
  fake.row.tanggalBayar='2026-12-08'; assert.equal((await s.ambilSatu(1)).status,'lunas')
})
test('merge: pelunasan CRUD lewat validasi monitoring, metode invalid ditolak', async () => {
  reset(); await assert.rejects(s.ubahData(1,{status:'lunas'}), /Tanggal/)
  const today=l.hariIni(); const r=await s.ubahData(1,{status:'lunas',tanggal_bayar:today,metode:'tunai',catatan:'uji'})
  assert.equal(r.status,'lunas'); assert.deepEqual(fake.calls, [[1,today,'tunai',600000,'uji']])
  await assert.rejects(m.bayar(1,{nominal:600000,tanggal_bayar:today,metode:'lain'}), /Metode/)
})
test('merge: catatan bisa diperbarui, nominal dan pembayaran lunas terlindungi', async () => {
  reset(); assert.equal((await s.ubahData(1,{catatan:'uji'})).catatan,'uji')
  await assert.rejects(s.ubahData(1,{nominal:1}),/Nominal/)
  fake.row.tanggalBayar=l.hariIni(); fake.row.metode='tunai'
  await assert.rejects(s.ubahData(1,{status:'belum_bayar'}),/tidak dapat/)
  await assert.rejects(s.hapusData(1),/tidak boleh dihapus/)
  assert.equal(fake.calls.length,0)
})
test('merge: hapus hanya tagihan belum bayar dan catatan divalidasi', async () => {
  reset(); await assert.rejects(s.ubahData(1,{catatan:'x'.repeat(1001)}),/Catatan/)
  await s.hapusData(1); assert.deepEqual(fake.calls,['delete'])
})

test('merge: repository pelunasan memakai guard atomik dan menolak tagihan yang sudah lunas', async () => {
  const path = require.resolve('../src/repositories/monitoring.repository')
  const original = require.cache[path]
  const dbPath = require.resolve('../src/db')
  const oldDb = require.cache[dbPath]
  const statements = []
  require.cache[dbPath] = { id: dbPath, loaded: true, exports: { pool: { query: async (sql, params) => {
    statements.push({sql, params})
    return {rows: sql.startsWith('UPDATE') ? [] : [{id_pembayaran:1,tanggal_bayar:'2026-12-08',nominal:600000}]}
  } } } }
  try {
    delete require.cache[path]
    const actual = require(path)
    await assert.rejects(actual.bayar(1,'2026-12-08','tunai',600000), /sudah lunas/)
    assert.match(statements[0].sql, /tanggal_bayar IS NULL AND nominal=\$4/)
    assert.deepEqual(statements[0].params,[1,'2026-12-08','tunai',600000,false,null])
  } finally {
    require.cache[path] = original
    if (oldDb) require.cache[dbPath] = oldDb; else delete require.cache[dbPath]
  }
})
