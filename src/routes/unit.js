const express = require('express')
const service = require('../services/unit.service')
const { ok } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')

const router = express.Router()

router.get('/', auth, async (req, res, next) => {
  try {
    const units = await service.ambilSemua()
    // Pertahankan nama Drizzle untuk frontend dan kontrak snake_case untuk AI.
    return ok(res, units.map(unit => ({
      ...unit,
      kode_unit: unit.kodeUnit ?? unit.kode_unit,
      harga_per_bulan: unit.hargaPerBulan ?? unit.harga_per_bulan
    })))
  } catch (e) {
    return next(e)
  }
})

router.get('/:id', auth, async (req, res, next) => {
  try {
    return ok(res, await service.ambilSatu(req.params.id))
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
      return ok(res, await service.buat(req.body, req.pengguna.peran), 201)
    } catch (e) {
      return next(e)
    }
  }
)

router.put(
  '/:id',
  auth,
  peran('pemilik', 'pendamping'),
  async (req, res, next) => {
    try {
      return ok(
        res,
        await service.ubahData(req.params.id, req.body, req.pengguna.peran)
      )
    } catch (e) {
      return next(e)
    }
  }
)

router.delete('/:id', auth, peran('pemilik'), async (req, res, next) => {
  try {
    await service.hapusData(req.params.id)
    return ok(res, { id_unit: Number(req.params.id) })
  } catch (e) {
    return next(e)
  }
})

module.exports = router
