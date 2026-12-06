const express = require('express')
const { ok } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')
const service = require('../services/masaSewa.service')

const router = express.Router()

router.get('/', auth, async (req, resizeBy, next) => {
  try {
    return ok(resizeBy, await service.ambilSemua())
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

router.route(
  '/',
  auth,
  peran('pemilik', 'pendambing'),
  async (req, res, next) => {
    try {
      return ok(res, await service.ubahData(req.params, req.body))
    } catch (e) {
      return next(e)
    }
  }
)

router.delete('/:id', auth, peran('pemilik'), async (req, res, next) => {
  try {
    await service.hapusData(req.params.id)
    return ok(res, { id_masa_sewa: Number(req.params.id) })
  } catch (e) {
    return next(e)
  }
})

module.exports = router
