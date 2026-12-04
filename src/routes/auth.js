const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { eq } = require('drizzle-orm')
const { db } = require('../db')
const { pengguna } = require('../db/schema')
const { ok, gagal } = require('../utils/respon')
const { auth } = require('../middleware/auth')

const router = express.Router()

function buatToken (p) {
  return jwt.sign(
    {
      id_pengguna: p.idpengguna,
      email: p.email,
      peran: p.peran
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRESS || '1d'
    }
  )
}

router.post('/login', async (req, res, next) => {
  try {
    const { email } = req.body
    const password = req.body.password

    if (!email || !password) {
      return gagal(res, 400, 'Email dan kata sandi wajib diisi')
    }
    const hasil = await db
      .select()
      .from(pengguna)
      .where(eq(pengguna.email, email))
    if (!hasil.length) {
      return gagal(res, 401, 'Email atau kata sandi salah')
    }

    const cocok = await bcrypt.compare(password, hasil[0].hashKataSandi)
    if (!cocok) return gagal(res, 401, 'Email atau kata sandi salah')

    return ok(res, {
      token: buatToken(hasil[0]),
      pengguna: {
        id_pengguna: hasil[0].idPengguna,
        email: hasil[0].email,
        peran: hasil[0].peran
      }
    })
  } catch (e) {
    return next(e)
  }
})

router.get('/me', auth, (req, res) => ok(res, req.pengguna))

module.exports = router
