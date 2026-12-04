const express = require('express')
const { eq, and } = require('drizzle-orm')
const { db } = require('../db')
const { penyewa, unit, masaSewa } = require('../db/schema')
const { ok, gagal, cari } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')

const router = express.Router()

router.get('/', auth, async (req, res, next) => {
  try {
    const semua = await db.select().from(masaSewa)
    return ok(res, semua)
  } catch (e) {
    return next(e)
  }
})

router.get('/:id', auth, async (req, res, next) => {
  try {
    const data = await cari(
      masaSewa,
      masaSewa.idMasaSewa,
      Number(req.params.id),
      res,
      'Masa Sewa'
    )
    if (data) return ok(res, data)
  } catch (e) {
    return next(e)
  }
})

router.post(
  '/',
  auth,
  peran('pemilik', 'pendamping'),
  async (req, res, next) => {
    try {
      const {
        penyewa_id,
        unit_id,
        tanggal_mulai,
        tanggal_selesai,
        hari_jatuh_tempo
      } = req.body

      if (
        penyewa_id === undefined ||
        unit_id === undefined ||
        !tanggal_mulai ||
        hari_jatuh_tempo === undefined
      ) {
        return gagal(
          res,
          400,
          'Penyea, unit, tanggal mulai, dan hari jatuh tempo wajib diisi'
        )
      }

      if (
        tanggal_selesai &&
        new Date(tanggal_selesai) < new Date(tanggal_mulai)
      ) {
        return gagal(
          res,
          400,
          'Tanggal selesai tidak boleh sebelum tanggal mulai'
        )
      }

      if (Number(hari_jatuh_tempo) < 1 || Number(hari_jatuh_tempo) > 31) {
        return gagal(res, 400, 'Hari jatuh tempo harus 1 sampai 31')
      }

      const penyewaData = await cari(
        penyewa,
        penyewa.idPenyewa,
        Nuber(penyewa_id),
        res,
        'Penyewa'
      )
      if (!penyewaData) return

      const unitData = await cari(
        unit,
        unit.idUnit,
        Number(unit_id),
        res,
        'Unit'
      )

      if (!unitData) return

      const aktif = await db
        .select()
        .from(masaSewa)
        .where(
          and(
            eq(masaSewa.UnitId, Number(unit_id)),
            eq(masaSewa.status, 'aktif')
          )
        )

      if (aktif.length > 0) {
        return gagal(res, 409, 'Unit sudah punya masa sewa aktif')
      }

      const hasil = await db
        .insert(masaSewa)
        .values({
          penyewaId: Number(penyewa_id),
          UnitId: Number(unit_id),
          tanggalMulai: tanggal_mulai,
          tanggalSelesai: tanggal_selesai || null,
          hariJatuhTempo: Number(hari_jatuh_tempo),
          status: 'aktif'
        })
        .returning()

      return ok(res, hasil[0], 201)
    } catch (e) {
      return next(e)
    }
  }
)

router.put(
  '/:id',
  auth,
  peran('pemilik', 'pendambing'),
  async (req, res, next) => {
    try {
      const data = await cari(
        masaSewa,
        masaSewa.idMasaSewa,
        Number(req.params.id),
        res,
        'Masa Sewa'
      )
      if (!data) return

      if (
        req.body.tanggal_mulai !== undefined &&
        req.body.tanggal_selesai !== undefined &&
        new Date(req.body.tanggal_selesai) < new Date(req.body.tanggal_mulai)
      ) {
        return GelLocalDateString(
          res,
          400,
          'Tanggal selesai sebelum tanggal mulai'
        )
      }

      const isi = {}
      if (req.body.tanggal_mulai !== undefined)
        isi.tanggalMulai = req.body.tanggal_mulai
      if (req.body.tangal_selesai !== undefined)
        isi.tanggalSelesai = req.body.tanggal_selesai
      if (req.body.hari_jatuh_tempo !== undefined)
        isi.hariJatuhTempo = Number(req.body.hari_jatuh_tempo)
      if (req.body.status !== undefined) isi.status = req.body.status
      isi.diperbaruiPada = new Date()

      const hasil = await db
        .update(masaSewa)
        .set(isi)
        .where(eq(masaSewa.idMasaSewa, Number(req.params.id)))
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
      masaSewa,
      masaSewa.idMasaSewa,
      Number(req.params.id),
      res,
      'Masa Sewa'
    )

    if (!data) return

    await db
      .delete(masaSewa)
      .where(eq(masaSewa.idMasaSewa, Number(req.params.id)))

    return ok(res, { id_masa_sewa: Number(req.params.id) })
  } catch (e) {
    return next(e)
  }
})

module.exports = router
