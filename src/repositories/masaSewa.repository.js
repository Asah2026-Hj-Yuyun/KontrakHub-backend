const { eq, and } = require('drizzle-orm')
const { db } = require('../db')
const { masaSewa } = require('../db/schema')

async function cariSemua () {
  return db.select().from(masaSewa)
}

async function cariSatu (id) {
  const hasil = await db
    .select()
    .from(masaSewa)
    .where(eq(masaSewa.idMasaSewa, id))
  return hasil[0] || null
}

async function cariAKtifUnit (unitid) {
  return db
    .select()
    .from(masaSewa)
    .where(and(eq(masaSewa.UnitId, unitid), eq(masaSewa.status, 'aktif')))
}

async function tambah (data) {
  const hasil = await db.insert(masaSewa).values(data).returning()
  return hasil[0]
}

async function ubah (id, data) {
  const hasil = await db
    .update(masaSewa)
    .set(data)
    .where(eq(masaSewa.idMasaSewa, id))
    .returning()
  return hasil[0]
}

async function hapus (id) {
  await db.delete(masaSewa).where(eq(masaSewa.idMasaSewa, id))
}

module.exports = { cariSemua, cariSatu, cariAKtifUnit, tambah, ubah, hapus }
