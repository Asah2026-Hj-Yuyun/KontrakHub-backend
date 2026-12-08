const { tanggalValid } = require('./monitoring.logic')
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
    penyewa_id,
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

  if (!tanggalValid(tanggal_mulai) || (tanggal_selesai && !tanggalValid(tanggal_selesai))) {
    throw Object.assign(new Error('Tanggal sewa tidak valid'), { status: 400 })
  }
  if (tanggal_selesai && tanggal_selesai < tanggal_mulai) {
    const e = new Error('Tanggal selesai tidak boleh sebelum tanggal mulai ')
    e.status = 400
    throw e
  }

  if (!Number.isInteger(Number(hari_jatuh_tempo)) || Number(hari_jatuh_tempo) < 1 || Number(hari_jatuh_tempo) > 31) {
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

  if (penyewaData.UnitId !== Number(unit_id)) {
    const e = new Error('Penyewa tidak terdaftar pada unit tersebut')
    e.status = 400
    throw e
  }

  const aktif = await repo.cariAKtifUnit(Number(unit_id))
  if (aktif.length > 0) {
    const e = new Error('Unit sudah punya masa sewa aktif')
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
  const lama = await ambilSatu(id)
  const mulai = body.tanggal_mulai ?? lama.tanggalMulai
  const selesai = body.tanggal_selesai === undefined ? lama.tanggalSelesai : body.tanggal_selesai
  if (!tanggalValid(mulai) || (selesai && !tanggalValid(selesai))) throw Object.assign(new Error('Tanggal sewa tidak valid'), { status: 400 })
  if (body.status !== undefined && !['aktif', 'selesai'].includes(body.status)) throw Object.assign(new Error('Status sewa harus aktif atau selesai'), { status: 400 })
  if (body.status === 'aktif' && lama.status !== 'aktif') {
    const aktif = await repo.cariAKtifUnit(lama.UnitId)
    if (aktif.some(x => x.idMasaSewa !== lama.idMasaSewa)) throw Object.assign(new Error('Unit sudah punya masa sewa aktif'), { status: 409 })
  }
  if (selesai && selesai < mulai) {
    const e = new Error('Tanggal selesai tidak boleh sebelum tanggal mulai')
    e.status = 400
    throw e
  }

  if (body.hari_jatuh_tempo !== undefined && (!Number.isInteger(Number(body.hari_jatuh_tempo)) || Number(body.hari_jatuh_tempo) < 1 || Number(body.hari_jatuh_tempo) > 31)) {
    const e = new Error('Hari jatuh tempo harus 1 sampai 31'); e.status = 400; throw e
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
