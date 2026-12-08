const { eq, and } = require('drizzle-orm')
const { db } = require('../db')
const { pembayaran } = require('../db/schema')

async function cariSemua () {
  return db.select().from(pembayaran)
}

async function cariSatu (id) {
  const hasil = await db
    .select()
    .from(pembayaran)
    .where(eq(pembayaran.idPembayaran, id))
  return hasil[0] || null
}

async function cariMasaSesaPeriode (masaSewaId, periode) {
  const hasil = await db
    .select()
    .from(pembayaran)
    .where(
      and(
        eq(pembayaran.masaSewaId, masaSewaId),
        eq(pembayaran.periode, periode)
      )
    )
  return hasil[0] || null
}

async function tambah (data) {
  const hasil = await db.insert(pembayaran).values(data).returning()
  return hasil[0]
}

async function ubah (id, data) {
  const hasil = await db
    .update(pembayaran)
    .set(data)
    .where(eq(pembayaran.idPembayaran, id))
    .returning()
  return hasil[0]
}

async function hapus (id) {
  await db.delete(pembayaran).where(eq(pembayaran.idPembayaran, id))
}

module.exports = {
  cariSemua,
  cariSatu,
  cariMasaSesaPeriode,
  tambah,
  ubah,
  hapus
}
