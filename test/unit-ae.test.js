const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { randomBytes } = require('node:crypto')
const jwt = require('jsonwebtoken')
const app = require('../src/server')
const service = require('../src/services/unit.service')

async function cek(t, rows, role) {
  const key = randomBytes(32).toString('hex')
  const oldKey = process.env.JWT_SECRET
  process.env.JWT_SECRET = key
  const original = service.ambilSemua
  let calls = 0
  service.ambilSemua = async () => { calls++; return rows }
  const server = app.listen(0, '127.0.0.1')
  t.after(() => {
    if (oldKey === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = oldKey
    service.ambilSemua = original
    server.close()
  })
  await once(server, 'listening')
  const headers = {}
  if (role) headers.Authorization = 'Bearer ' + jwt.sign({ peran: role, id_pengguna: 1 }, key)
  const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/unit', { headers })
  assert.equal(res.status, role ? 200 : 401)
  assert.equal(calls, role ? 1 : 0)
  return (await res.json()).data
}

test('GET unit tetap menolak akses tanpa token', async t => {
  assert.equal(await cek(t, [], null), null)
})
test('GET unit menyajikan nama kolom frontend dan AI dari data yang sama', async t => {
  const rows = [
    { idUnit: 1, kodeUnit: 'KTR-01', hargaPerBulan: 850000, status: 'terisi' },
    { idUnit: 2, kodeUnit: 'KTR-02', hargaPerBulan: 700000, status: 'kosong' }
  ]
  const data = await cek(t, rows, 'pemilik')
  assert.deepEqual(data, rows.map(r => ({
    ...r, kode_unit: r.kodeUnit, harga_per_bulan: r.hargaPerBulan
  })))
  assert.equal(rows[0].kode_unit, undefined)
})
test('GET unit untuk pendamping tetap mengembalikan daftar kosong bila belum ada unit', async t => {
  assert.deepEqual(await cek(t, [], 'pendamping'), [])
})
