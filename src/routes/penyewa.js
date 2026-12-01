const express = require('express')
const { eq } = require('drizzle-orm')
const { db } = require('../db')
const { unit, penyewa } = require('../db/schema')
const { ok, gagal, cari } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')

const router = express.Router()

router.get('/', auth, async (req, res, next) => {
  try {
    const semua = await db.select().from(penyewa)
    return ok(res, semua)
  } catch (e) {
    return next(e)
  }
})

router.get('/:id', auth, async (req, res, next) => {
  try {
    const data = await cari(
      penyewa,
      penyewa.idPenyewa,
      Number(req.params.id),
      res,
      'Penyewa'
    )
    if (data) return ok(res, data)
  } catch (e) {
    return next(e)
  }
})

router.post('/', auth, peran('pemilik', 'pendamping'), async (req, res, next) => {
  try {
    const { kode, unit_id, nama, nomor_hp } = req.body

    if (!kode || unit_id === undefined) {
      return gagal(res, 400, 'Kode penyewa dan unit wajib diisi')
    }

    const unitData = await cari(unit, unit.idUnit, Number(unit_id), res, 'Unit')
    if (!unitData) return

    if (unitData.status !== 'kosong') {
      return gagal(res, 400, 'Unit sudah terisi')
    }

    const hasil = await db
      .insert(penyewa)
      .values({
        kodePenyewa: kode,
        UnitId: Number(unit_id),
        nama: nama || null,
        nomorHp: nomor_hp || null
      })
      .returning()

    await db
      .update(unit)
      .set({ status: 'terisi' })
      .where(eq(unit.idUnit, Number(unit_id)))

    return ok(res, hasil[0], 201)
  } catch (e) {
    return next(e)
  }
})

router.put(
  '/:id',
  auth,
  peran('pemilik', 'pendamping'),
  async (req, res, next) => {
    try {
      const data = await cari(
        penyewa,
        penyewa.idPenyewa,
        Number(req.params.id),
        res,
        'Penyewa'
      )

      if (!data) return

      const isi = {}
      if (req.body.kode !== undefined) isi.kodePenyewa = req.body.kode
      if (req.body.nama !== undefined) isi.nama = req.body.nama
      if (req.body.nomor_hp !== undefined) isi.nomorHp = req.body.nomor_hp
      isi.diperbaruiPada = new Date()

      const hasil = await db
        .update(penyewa)
        .set(isi)
        .where(eq(penyewa.idPenyewa, Number(req.params.id)))
        .returning()

      return ok(res, hasil[0])
    } catch (e) {
      return next(e)
    }
  }
)

router.delete('/:id', auth, peran('pemilik'), async (req, res, next) => {
  try {
    const data = await cari(
      penyewa,
      penyewa.idPenyewa,
      Number(req.params.id),
      res,
      'Penyewa'
    )

    if (!data) return

    await db.delete(penyewa).where(eq(penyewa.idPenyewa, Number(req.params.id)))

    await db
      .update(unit)
      .set({ status: 'kosong' })
      .where(eq(unit.idUnit, data.UnitId))

    return ok(res, { id_penyewa: Number(req.params.id) })
  } catch (e) {
    return next(e)
  }
})


module.exports = router;