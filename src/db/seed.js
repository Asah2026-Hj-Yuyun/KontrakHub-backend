require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, pool } = require('./index');
const { pengguna, unit } = require('./schema');

async function main() {
  await db.delete(unit);
  await db.delete(pengguna);
  const hash = await bcrypt.hash('pemilik123', 10);
  await db.insert(pengguna).values({ email: 'pemilik@gmail.com', hashKataSandi: hash, peran: 'pemilik' });
  const harga = [850000, 700000, 700000, 700000, 600000, 600000, 600000, 600000, 600000, 600000];
  const status = ['terisi', 'terisi', 'terisi', 'terisi', 'terisi', 'terisi', 'kosong', 'kosong', 'kosong', 'kosong'];
  for (let i = 0; i < 10; i++) {
    await db.insert(unit).values({ kodeUnit: 'KTR-' + String(i + 1).padStart(2, '0'), hargaPerBulan: harga[i], kamarTidur: 1, kamarMandi: 1, dapur: 1, status: status[i] });
  }
  await pool.end();
}

main();