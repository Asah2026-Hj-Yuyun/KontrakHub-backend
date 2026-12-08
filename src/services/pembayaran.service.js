const repo = require('../repositories/pembayaran.repository')
const masaSewaRepo = require('../repositories/masaSewa.repository')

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
  const { masa_sewa_id, periode, jumlah, metode, tanggal_bayar } = body
  if (
    masa_sewa_id === undefined ||
    !periode ||
    jumlah === undefined ||
    !metode ||
    !tanggal_bayar
  ) {
    const e = new Error(
      'Masa sewa, periode, jumlah, metode, dan tanggal bayar wajib diisi'
    )
    e.status = 400
    throw e
  }

  if (Number(jumlah) <= 0) {
    const e = new Error('Jumlah harus lebih dari 0')
    e.status = 400
    throw e
  }

  if (metode !== 'tunai' && metode !== 'transfer') {
    const e = new Error('Metode harus tunai atau transfer')
    e.status = 400
    throw e
  }

  const sewa = await masaSewaRepo.cariSatu(Number(masa_sewa_id))
  if (!sewa) {
    const e = new Error('Masa Sewa tidak ditemukan')
    e.status = 404
    throw e
  }

  const sudahAda = await repo.cariMasaSesaPeriode(Number(masa_sewa_id), periode)
  if (sudahAda) {
    const e = new Error('Pembayaran untuk masa sewa dan periode ini sudah ada ')
    e.status = 409
    throw e
  }

  const status = metode === 'tunai' ? 'lunas' : 'menunggu_verifikasi'
  return repo.tambah({
    masaSewaId: Number(masa_sewa_id),
    periode: periode,
    jumlah: Number(jumlah),
    metode: metode,
    tanggalBayar: tanggal_bayar,
    status: status
  })
}

async function ubahData (id, body) {
  await ambilSatu(id)
  const isi = {}
  if (body.jumlah !== undefined) {
    if (Number(body.jumlah) <= 0) {
      const e = new Error('Jumlah harus lebih dari 0')
      e.status = 400
      throw e
    }
    isi.jumlah = Number(body.jumlah)
  }

  if (body.metode !== undefined) isi.metode = body.metode
  if (body.tanggal_bayar !== undefined) isi.tanggalBayar = body.tanggal_bayar
  isi.diperbaruiPada = new Date()
  return repo.ubah(Number(id), isi)
}

async function verifikasi (id, idPengguna) {
  const data = await ambilSatu(id)
  if (data.status === 'lunas') {
    const e = new Error('Pembayaran sudah lunas')
    e.status = 400
    throw e
  }
  return repo.ubah(Number(id), {
    status: 'lunas',
    diverifikasiOleh: idPengguna,
    diperbaruiPada: new Date()
  })
}

async function hapusData (id) {
  await ambilSatu(id)
  return repo.hapus(Number(id))
}

module.exports = {
  ambilSemua,
  ambilSatu,
  buat,
  ubahData,
  verifikasi,
  hapusData
}
