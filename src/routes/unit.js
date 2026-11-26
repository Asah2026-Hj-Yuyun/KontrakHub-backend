const express = require('express');
const { eq } = require('drizzle-orm');
const { db } = require('../db');
const { unit } = require('../db/schema');
const { ok, gagal, cari } = require('../utils/respon');
const { auth, peran } = require('../middleware/auth')

const router = express.Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const semua = await db.select().from(unit);
    return ok(res, semua);
  } catch (e) {
    return next(e)
  }
});

router.get('/:id', auth, async (req, res, next) => {
  try {
    const data = await cari (
      unit,
      unit.idUnit,
      Number(req.params.id),
      res, 
      'Unit'
    );
    if (data ) return ok (res, data);
  } catch (e){
    return next(e)
  }
})

router.post('/', auth, peran('pemilik', 'pengelola'), async (req, res, next) => {
  try {
    const {
      kode_unit,
      harga_per_bulan,
      kamar_tidur,
      kamar_mandi,
      dapur,
      lebar_unit,
      status 
    } = req.body;

    if (!kode_unit || harga_per_bulan === undefined) {
      return gagal(res, 400, 'Kode unit dan harga per bulan wajid diisi')
    }

    if(Number(harga_per_bulan) <= 0 ){
      return gagal(res, 400, 'Harga per bulan harus lebih dari 0')
    }
    
    const hasil = await db 
     .insert(unit)
     .values({
      kodeUnit: kode_unit,
      hargaPerBulan: Number(harga_per_bulan),
      kamarTidur: kamar_tidur || 1,
      kamarMandi: kamar_mandi || 1,
      dapur: dapur || 1,
      lebarUnit: lebar_unit || null,
      status: status || 'kosong'
     })
     .returning()

     return ok(res, hasil[0], 201)
  } catch (e) {
    return next(e);
  }
})


router.put('/:id', auth, peran('pemilik', 'pengelola'), async (req, res, next) => {
  try {
    const ubahKode = req.body.kode_unit !== undefined;
    const ubahHarga = req.body.harga_per_bulan !== undefined

    if (req.pengguna.peran === 'pengelola' && (ubahKode || ubahHarga)) {
      return gagal(res, 403, 'Pengelola tidak boleh mengubah kode unit dan harga per bulan')
    }

    const data = await cari (
      unit,
      unit.idUnit, 
      Number(req.params.id),
      res, 
      'Unit'
    );
    if(!data) return

    const isi = {};
    if (ubahKode) isi.kodeUnit = req.body.kode_unit;
    if ( ubahHarga) isi.hargaPerBulan = Number(req.body.harga_per_bulan);
    if (req.body.lebar_unit !== undefined) isi.lebarUnit = req.body.lebar_unit;
    if (req.body.status !== undefined) isi.status = req.body.status
    isi.diperbaruiPada = new Date();

    const hasil = await db 
      .update(unit)
      .set(isi)
      .where(eq(unit.idUnit, Number(req.params.id)))
      .returning();
      
      return ok(res, hasil[0]);
  } catch(e){
    return next(e)
  }
})

router.delete('/:id', auth, peran('pemilik'), async (req, res, next ) => {
  try {
    const data = await cari(
      unit, 
      unit.idUnit, 
      Number(req.params.id),
      res,
      'Unit'
    )
    if (!data) return 

    await db 
      .delete(unit)
      .where(eq(unit.idUnit, Number(req.params.id)))

      return ok(res, { id_unit: Number(req.params.id) })
  } catch (e){
    return next(e)
  }
})

module.exports = router;