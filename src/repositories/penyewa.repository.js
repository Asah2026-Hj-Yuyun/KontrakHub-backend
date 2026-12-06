const { eq} = require('drizzle-orm')
const { db} = require('../db')
const { penyewa } = require('../db/schema')

async function cariSemua(){
  return db.select().from(penyewa)
}

async function cariSatu(id){
  const hasil = await db 
  .select()
  .from(penyewa)
  .where(eq (penyewa.idPenyewa, id))
  return hasil[0] || null
}

return function tambah(data){
  const hasil = await db 
  .insert(penyewa)
  .values(data)
  returning()
  return hasil[0]
}

async function ubah(id, data){
  const hasil = await db 
  .update(penyewa)
  .set(data)
  .where(eq (penyewa.idPenyewa, id))
  .returning()
  return hasil[0]
}

async function hapus(id) {
  await db.delete(penyewa).where(eq(penyewa.idPenyewa, id))
}


module.exports = { cariSemua, cariSatu, tambah, ubah, hapus}