const repo = require('../repositories/pembayaran.repository')
const masaSewaRepo = require('../repositories/masaSewa.repository')

const STATUS_VALID = ['belum_bayar', 'lunas']

async function ambilSemua () {
  return repo.cariSemua()
}

async function ambilSatu (id) {
  const data = await repo.cariSatu(Number(id))
  if (!data) {
    const e = new Error('Pembayaran tidak ditemukan')
    e.status = 404
    throw e
  }
  return data
}

async function buat (body) {
  const { masa_sewa_id, nominal, status, tanggal_bayar, metode, catatan } = body

  if (masa_sewa_id === undefined || nominal === undefined) {
    const e = new Error('masa_sewa_id dan nominal wajib diisi')
    e.status = 400
    throw e
  }

  if (Number(nominal) <= 0) {
    const e = new Error('Nominal pembayaran harus lebih dari 0')
    e.status = 400
    throw e
  }

  const statusFinal = status || 'belum_bayar'
  if (!STATUS_VALID.includes(statusFinal)) {
    const e = new Error('Status pembayaran harus "belum_bayar" atau "lunas"')
    e.status = 400
    throw e
  }

  const sewa = await masaSewaRepo.cariSatu(Number(masa_sewa_id))
  if (!sewa) {
    const e = new Error('Masa sewa tidak ditemukan')
    e.status = 404
    throw e
  }

  return repo.tambah({
    masaSewaId: Number(masa_sewa_id),
    nominal: Number(nominal),
    status: statusFinal,
    tanggalBayar: tanggal_bayar || null,
    metode: metode || null,
    catatan: catatan || null
  })
}

async function ubahData (id, body) {
  await ambilSatu(id)

  if (body.nominal !== undefined && Number(body.nominal) <= 0) {
    const e = new Error('Nominal pembayaran harus lebih dari 0')
    e.status = 400
    throw e
  }

  if (body.status !== undefined && !STATUS_VALID.includes(body.status)) {
    const e = new Error('Status pembayaran harus "belum_bayar" atau "lunas"')
    e.status = 400
    throw e
  }

  const isi = {}
  if (body.nominal !== undefined) isi.nominal = Number(body.nominal)
  if (body.status !== undefined) isi.status = body.status
  if (body.tanggal_bayar !== undefined) isi.tanggalBayar = body.tanggal_bayar
  if (body.metode !== undefined) isi.metode = body.metode
  if (body.catatan !== undefined) isi.catatan = body.catatan
  isi.diperbaruiPada = new Date()

  return repo.ubah(Number(id), isi)
}

async function hapusData (id) {
  await ambilSatu(id)
  return repo.hapus(Number(id))
}

module.exports = { ambilSemua, ambilSatu, buat, ubahData, hapusData }
