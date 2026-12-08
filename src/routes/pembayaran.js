const express = require('express')
const { ok } = require('../utils/respon')
const { auth, peran } = require('../middleware/auth')
const service = require('../services/pembayaran.service')
const monitoring = require('../services/monitoring.service')
const router = express.Router()
const akses = [auth, peran('pemilik', 'pendamping')]

// Default tetap mengikuti kontrak frontend Monitoring; format=crud untuk klien tim.
router.get('/', ...akses, async (req, res) => ok(res,
  req.query.format === 'crud' ? await service.ambilSemua(req.query.periode) : await monitoring.daftar(req.query.periode)))
router.get('/:id', ...akses, async (req, res) => ok(res, await service.ambilSatu(req.params.id)))
router.post('/', ...akses, async (req, res) => {
  const row = await service.buat(req.body)
  return ok(res, req.query.format === 'crud' ? service.formatCrud(row) : row, 201)
})
router.put('/:id/lunas', ...akses, async (req, res) => ok(res, await monitoring.bayar(req.params.id, req.body)))
router.put('/:id', ...akses, async (req, res) => ok(res, await service.ubahData(req.params.id, req.body)))
router.delete('/:id', auth, peran('pemilik'), async (req, res) => {
  await service.hapusData(req.params.id)
  return ok(res, { id_pembayaran: Number(req.params.id) })
})
module.exports = router
