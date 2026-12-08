// CRUD tim menggunakan tabel tagihan yang sama dengan Monitoring.
const { eq, and, isNull } = require('drizzle-orm')
const { db } = require('../db')
const { pembayaran } = require('../db/schema')
async function cariSemua () { return db.select().from(pembayaran) }
async function cariSatu (id) {
  const rows = await db.select().from(pembayaran).where(eq(pembayaran.idPembayaran, id))
  return rows[0] || null
}
async function cariByMasaSewa (id) { return db.select().from(pembayaran).where(eq(pembayaran.masaSewaId, id)) }
async function ubahCatatan (id, catatan) {
  const rows = await db.update(pembayaran).set({ catatan, diperbaruiPada: new Date() })
    .where(eq(pembayaran.idPembayaran, id)).returning()
  return rows[0] || null
}
async function hapusBelumBayar (id) {
  const rows = await db.delete(pembayaran).where(and(eq(pembayaran.idPembayaran, id), isNull(pembayaran.tanggalBayar))).returning()
  return rows[0] || null
}
module.exports = { cariSemua, cariSatu, cariByMasaSewa, ubahCatatan, hapusBelumBayar }
