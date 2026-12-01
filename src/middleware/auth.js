const jwt = require('jsonwebtoken');
const { gagal } = require('../utils/respon');


function auth(req, res, next){
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token)
    return gagal(res, 401, 'Token tidak ada, silahkan login dulu')
try{
  req.pengguna = jwt.verify(token, process.env.JWT_SECRET);
  return next();
} catch (e){
  return gagal(res, 401, 'Token tidak valid')
  }
}

function peran(...daftar){
  return (req, res, next) => {
    if (!daftar.includes(req.pengguna.peran)) 
      return gagal (res, 403, 'Peran tidak boleh mengakses ini')
    return next()
  }
}

module.exports = { auth, peran};