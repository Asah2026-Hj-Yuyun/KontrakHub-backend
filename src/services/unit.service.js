const repo = require('../repositories/unit.repository')

async function ambilSemua () {
  return repo.cariSemua()
}

async function ambilSatu (id) {
  const data = await repo.cariSatu(Number(id))
  if (!data) {
    const e = new Error('Unit tidak ditemukan')
    e.status = 404
    throw e
  }
  return data
}

async function buat (body, peran) {
  const { kode_unit, harga_per_bulan } = body
  if (!kode_unit || harga_per_bulan === undefined) {
    const e = new Error('Kode unit dan harga perbulan wajib diisi ')
    e.status = 400
    throw e
  }

  if (!Number.isInteger(Number(harga_per_bulan)) || Number(harga_per_bulan) <= 0 || Number(harga_per_bulan) > 2147483647) {
    const e = new Error('Harga per bulan harus lebih dari 0')
    e.status = 400
    throw e
  }

  if (typeof kode_unit !== 'string' || !kode_unit.trim() || kode_unit.length > 10 || (body.status !== undefined && !['kosong','terisi'].includes(body.status))) throw Object.assign(new Error('Kode atau status unit tidak valid'), {status:400})
  const ada = await repo.cariKode(kode_unit)
  if (ada) {
    const e = new Error('Data duplikat , sudah ada sebelumnya')
    e.status = 409
    throw e
  }

  return repo.tambah({
    kodeUnit: kode_unit,
    hargaPerBulan: Number(harga_per_bulan),
    kamarTidur: body.kamar_tidur || 1,
    kamarMandi: body.kamar_mandi || 1,
    dapur: body.dapur || 1,
    lebarUnit: body.lebar_unit || null,
    status: body.status || 'kosong'
  })
}

async function ubahData (id, body, peran) {
  await ambilSatu(id)
  if (
    peran === 'pendamping' &&
    (body.kode_unit !== undefined || body.harga_per_bulan !== undefined)
  ) {
    const e = new Error('Pendamping tidak boleh mengubah kode atau harga unit')
    e.status = 403
    throw e
  }

  if (body.harga_per_bulan !== undefined && (!Number.isInteger(Number(body.harga_per_bulan)) || Number(body.harga_per_bulan) <= 0 || Number(body.harga_per_bulan)>2147483647)) throw Object.assign(new Error('Harga harus rupiah positif'), {status:400})
  if (body.status !== undefined && !['kosong','terisi'].includes(body.status)) throw Object.assign(new Error('Status unit tidak valid'), {status:400})
  if (body.kode_unit !== undefined && (typeof body.kode_unit !== 'string' || !body.kode_unit.trim() || body.kode_unit.length > 10)) throw Object.assign(new Error('Kode unit tidak valid'), {status:400})
  const isi = {}
  if (body.kode_unit !== undefined) isi.kodeUnit = body.kode_unit
  if (body.harga_per_bulan !== undefined)
    isi.hargaPerBulan = Number(body.harga_per_bulan)
  if (body.lebar_unit !== undefined) isi.lebarUnit = body.lebar_unit
  if (body.status !== undefined) isi.status = body.status
  isi.diperbaruiPada = new Date()
  return repo.ubah(Number(id), isi)
}

async function hapusData (id) {
  await ambilSatu(id)
  return repo.hapus(Number(id))
}

module.exports = { ambilSemua, ambilSatu, buat, ubahData, hapusData }
