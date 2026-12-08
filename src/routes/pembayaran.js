const express = require('express')
const { ok } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')
const service = require('../services/pembayaran.service')

const router = express.Router()

router.get('/', auth, async (req, res, next) => {
  try {
    return ok(res, await service.ambilSemua())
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
      return ok(res, await service.buat(req.body), 201)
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
      return ok(res, await service.ubahData(req.params.id, req.body))
    } catch (e) {
      return next(e)
    }
  }
)

router.post(
  '/:id/verifikasi',
  auth,
  peran('pemilik'),
  async (req, res, next) => {
    try {
      return ok(
        res,
        await service.verifikasi(req.params.id, req.pengguna.id_pengguna)
      )
    } catch (e) {
      return next(e)
    }
  }
)

router.delete('/:id', auth, peran('pemilik'), async (req, res, next) => {
  try {
    await service.hapusData(req.params.id)
    return ok(res, { id_pembayaran: Number(req.params.id) })
  } catch (e) {
    return next(e)
  }
})

module.exports = router
