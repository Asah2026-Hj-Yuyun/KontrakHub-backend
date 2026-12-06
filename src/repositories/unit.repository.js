const { eq } = require('drizzle-orm')
const { db } = require('../db')
const { unit } = require('../db/schema')

async function cariSemua () {
  return db.select().from(unit)
}

async function cariSatu (id) {
  const hasil = await db.select().from(unit).where(eq(unit.idUnit, id))
  return hasil[0] || null
}

async function cariKode (kodeUnit) {
  const hasil = await db.select().from(unit).where(eq(unit.kodeUnit, kodeUnit))
  return hasil[0] || null
}

async function tambah(data) {
  const hasil = await db 
  .insert(unit)
  .values(data)
  .returning()
  return hasil[0]
}

async function ubah(id, data){
  const hasil = await db
  .update(unit)
  .set(data)
  .where(eq(unit.idUnit, id))
  .returning()
return hasil[0]
}

async function hapus(id) {
  await db.delete(unit).where(eq(unit.idUnit, id))
}

module.exports = { cariSemua, cariSatu, cariKode, tambah, ubah , hapus}
