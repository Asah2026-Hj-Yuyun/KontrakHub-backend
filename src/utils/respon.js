const { eq} = require('drizzle-orm');
const { db } = require('../db')

function ok(res, data, kode = 200) {
  return res.status(kode).json(
    { sukses: true, pesan: 'Berhasil', data }
  )
}

function gagal(res, kode, pesan){
  return res.status(kode).json({
     sukses: false, pesan, data: null 
  })
}

async function cari(tabel, kolom, nilai, res, nama) {
  const hasil = await db.select().from(tabel).where(eq(kolom, nilai));
  if (!hasil.length){
    gagal(res, 404, nama + ' tidak ditemukan');
    return null;
  }

  return hasil[0]
}

module.exports = { ok, gagal, cari };