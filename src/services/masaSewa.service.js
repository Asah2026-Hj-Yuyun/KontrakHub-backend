const repo = require('../repositories/masaSewa.repository')
const penyewaRepo = require('../repositories/penyewa.repository')
const unitRepo = require('../repositories/unit.repository')

async function ambilSemua () {
  return repo.cariSemua()
}

async function ambilSatu (id) {
  const data = await repo.cariSatu(Number(id))
  if (!data) {
    const e = new Error('Masa Sewa tidak ditemukan')
    e.status = 404
    throw e
  }
  return data
}

async function buat (body) {
  const {
    penywa_id,
    unit_id,
    tanggal_mulai,
    tanggal_selesai,
    hari_jatuh_tempo
  } = body
  if (
    penyewa_id === undefined ||
    unit_id === undefined ||
    !tanggal_mulai ||
    hari_jatuh_tempo === undefined
  ) {
    const e = new Error(
      'Penyewa , unit, tanggal mulai, dan hari jatuh tempo wajib diisi'
    )
    e.status = 400
    throw e
  }

  if (tanggal_selesai && new Date(tanggal_selesai) < new Date(tanggal_mulai)) {
    const e = new Error('Tanggal selesai tidak boleh sebelum tanggal mulai ')
  }

  if (Number(hari_jatuh_tempo) < 1 || Number(hari_jatuh_tempo) > 31) {
    const e = new Error('Hari jatuh tempo harus 1 sampai 31')
    e.status = 400
    throw e
  }

  const penyewaData = await penyewaRepo.cariSatu(Number(penyewa_id))
  if (!penyewaData) {
    const e = new Error('Penyewa tidak ditemukan')
    e.status = 404
    throw e
  }

  const unitData = await unitRepo.cariSatu(Number(unit_id))
  if (!unitData) {
    const e = new Error('Unit tidak ditemukan')
    e.status = 404
    throw e
  }

  const aktif = await repo.cariAKtifUnit(Number(unit_id))
  if (aktif.length > 0) {
    const e = new Error('Unit tidak punya masa sewa aktif')
    e.status = 409
    throw e
  }

  return repo.tambah({
    penyewaId: Number(penyewa_id),
    UnitId: Number(unit_id),
    tanggalMulai: tanggal_mulai,
    tanggalSelesai: tanggal_selesai || null,
    hariJatuhTempo: Number(hari_jatuh_tempo),
    status: 'aktif'
  })
}

async function ubahData (id, body) {
  await ambilSatu(id)
  if (
    body.tanggal_mulai !== undefined &&
    body.tanggal_selesai !== undefined &&
    new Date(body.tanggal_selesai) < new Date(body.tanggal_mulai)
  ) {
    const e = new Error('Tanggal selesai tidak boleh sebelum tanggal mulai')
    e.status = 400
    throw e
  }

  const isi = {}
  if (body.tanggal_mulai !== undefined) isi.tanggalMulai = body.tanggal_mulai
  if (body.tanggal_selesai !== undefined)
    isi.tanggalSelesai = body.tanggal_selesai
  if (body.hari_jatuh_tempo !== undefined)
    isi.hariJatuhTempo = Number(body.hari_jatuh_tempo)
  if (body.status !== undefined) isi.status = body.status
  isi.diperbaruiPada = new Date()
  return repo.ubah(Number(id), isi)
}

async function hapusData (id) {
  await ambilSatu(id)
  return repo.hapus(Number(id))
}

module.exports = { ambilSemua, ambilSatu, buat, ubahData, hapusData }
