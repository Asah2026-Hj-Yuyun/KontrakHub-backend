const repo = require('../repositories/penyewa.repository')
const unitRepo = require('../repositories/unit.repository')

async function ambilSemua () {
  return repo.cariSemua()
}

async function ambilSatu (id) {
  const data = await repo.cariSatu(Number(id))
  if (!data) {
    const e = new Error('Penyewa tidak ditemukan')
    e.status = 404
    throw e
  }

  return data
}

async function buat (body) {
  const { kode, unit_id, nama, nomor_hp } = body
  if (!kode || unit_id === undefined) {
    const e = new Error('Kode Penyewa dan unit wajib diisi')
    e.status = 400
    throw e
  }

  const unitData = await unitRepo.cariSatu(Number(unit_id))
  if (!unitData) {
    const e = new Error('Unit tidak ditemukan')
    e.status = 404
    throw e
  }

  if (unitData.status !== 'kosong') {
    const e = new Error('Unit sudah terisi')
    e.status = 400
    throw e
  }

  const hasil = await repo.tambah({
    kodePenyewa: kode,
    UnitId: Number(unit_id),
    nama: nama || null,
    nomorHp: nomor_hp || null
  })

  await unitRepo.ubah(Number(unit_id), { status: 'terisi' })
  return hasil
}

async function ubahData (id, body) {
  await ambilSatu(id)
  const isi = {}
  if (body.kode !== undefined) isi.kodePenyewa = body.kode
  if (body.nama !== undefined) isi.nama = body.nama
  if (body.nomor_hp !== undefined) isi.nomorHp = body.nomor_hp
  isi.diperbaruiPada = new Date()
  return repo.ubah(Number(id), isi)
}

async function hapusData (id) {
  const data = await ambilSatu(id)
  await repo.hapus(Number(id))
  await unitRepo.ubah(data.UnitId, { status: 'kosong' })
}

module.exports = { ambilSemua, ambilSatu, buat, ubahData, hapusData }
