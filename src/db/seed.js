require('dotenv').config()
const bcrypt = require('bcryptjs')
const { db, pool } = require('./index')
const { pengguna, unit, penyewa } = require('./schema')
const { sql } = require('drizzle-orm')

async function main () {
  await db.execute(
    sql`TRUNCATE TABLE penyewa, unit, pengguna RESTART IDENTITY CASCADE`
  )

  const hashPemilik = await bcrypt.hash('pemilik123', 10)
  const hashPendamping = await bcrypt.hash('pendamping123', 10)

  await db.insert(pengguna).values({
    email: 'pemilik123@gmail.com',
    hashPassword: hashPemilik,
    peran: 'pemilik'
  })

  await db.insert(pengguna).values({
    email: 'pendamping123@gmail.com',
    hashPassword: hashPendamping,
    peran: 'pendamping'
  })

  const harga = [
    850000, 700000, 700000, 700000, 600000, 600000, 600000, 600000, 600000,
    600000
  ]
  const status = [
    'terisi',
    'terisi',
    'terisi',
    'terisi',
    'terisi',
    'terisi',
    'kosong',
    'kosong',
    'kosong',
    'kosong'
  ]
  for (let i = 0; i < 10; i++) {
    await db.insert(unit).values({
      kodeUnit: 'KTR-' + String(i + 1).padStart(2, '0'),
      hargaPerBulan: harga[i],
      kamarTidur: 1,
      kamarMandi: 1,
      dapur: 1,
      status: status[i]
    })
  }

  const kodePenyewa = [
    'PNY-01',
    'PNY-02',
    'PNY-03',
    'PNY-04',
    'PNY-05',
    'PNY-06'
  ]

  const namaPenyewa = [
    'Andi Pratama',
    'Budi Santoso',
    'Citra Lestari',
    'Dewi Anggraini',
    'Eko Wijaya',
    'Fitri Rahmawati'
  ]

  const nomorHpPenyewa = [
    '081234567801',
    '081234567802',
    '081234567803',
    '081234567804',
    '081234567805',
    '081234567806'
  ]

  for (let i = 0; i < 6; i++) {
    await db.insert(penyewa).values({
      kodePenyewa: kodePenyewa[i],
      UnitId: i + 1,
      nama: namaPenyewa[i],
      nomorHp: nomorHpPenyewa[i]
    })
  }

  await pool.end()
}

main()
