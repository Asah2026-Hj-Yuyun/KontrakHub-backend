require('dotenv').config();
const { Pool } = require('pg');
const { drizzle } = require('drizzle-orm/node-postgres');
const { eq, and, sql } = require('drizzle-orm');
const { pengguna, unit, penyewa, masaSewa, pembayaran } = require('./schema');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

function tanggalJatuhTempo(periode, hariJatuhTempo) {
  const [tahun, bulan] = periode.split('-').map(Number);
  const hariTerakhir = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
  const hari = Math.min(hariJatuhTempo, hariTerakhir);
  return `${periode}-${String(hari).padStart(2, '0')}`;
}

function selisihHari(tanggalAwal, tanggalAkhir) {
  const awal = new Date(`${tanggalAwal}T00:00:00Z`);
  const akhir = new Date(`${tanggalAkhir}T00:00:00Z`);
  return Math.round((akhir - awal) / 86400000);
}

async function rekapPembayaran(periode) {
  return db
    .select({
      status: pembayaran.status,
      jumlahBaris: sql`count(*)::int`,
      total: sql`coalesce(sum(${pembayaran.jumlah}), 0)::int`,
    })
    .from(pembayaran)
    .where(eq(pembayaran.periode, periode))
    .groupBy(pembayaran.status)
    .orderBy(pembayaran.status);
}

async function daftarUnit() {
  return db
    .select({
      kodeUnit: unit.kodeUnit,
      hargaPerBulan: unit.hargaPerBulan,
      status: unit.status,
      kodePenyewa: penyewa.kodePenyewa,
      hariJatuhTempo: masaSewa.hariJatuhTempo,
    })
    .from(unit)
    .leftJoin(masaSewa, and(eq(masaSewa.unitId, unit.idUnit), eq(masaSewa.status, 'aktif')))
    .leftJoin(penyewa, eq(penyewa.idPenyewa, masaSewa.penyewaId))
    .orderBy(unit.kodeUnit);
}

async function daftarPengingat(tanggal, periode) {
  const baris = await db
    .select({
      kodePenyewa: penyewa.kodePenyewa,
      kodeUnit: unit.kodeUnit,
      nomorHp: penyewa.nomorHp,
      hariJatuhTempo: masaSewa.hariJatuhTempo,
      jumlah: pembayaran.jumlah,
      status: pembayaran.status,
    })
    .from(pembayaran)
    .innerJoin(masaSewa, eq(masaSewa.idMasaSewa, pembayaran.masaSewaId))
    .innerJoin(penyewa, eq(penyewa.idPenyewa, masaSewa.penyewaId))
    .innerJoin(unit, eq(unit.idUnit, masaSewa.unitId))
    .where(eq(pembayaran.periode, periode));

  const hasil = { pengingat: [], telat: [] };
  for (const item of baris) {
    if (item.status === 'lunas') {
      continue;
    }
    const jatuhTempo = tanggalJatuhTempo(periode, item.hariJatuhTempo);
    const sisaHari = selisihHari(tanggal, jatuhTempo);
    const lengkap = { ...item, jatuhTempo, sisaHari };
    if (sisaHari < 0) {
      hasil.telat.push(lengkap);
    } else if (sisaHari <= 7) {
      hasil.pengingat.push(lengkap);
    }
  }
  hasil.pengingat.sort((a, b) => a.sisaHari - b.sisaHari);
  hasil.telat.sort((a, b) => a.sisaHari - b.sisaHari);
  return hasil;
}

async function verifikasiPembayaran(idPembayaran, idPemilik) {
  const hasil = await db
    .update(pembayaran)
    .set({ status: 'lunas', sudahDiverifikasi: true, diverifikasiOleh: idPemilik })
    .where(and(eq(pembayaran.idPembayaran, idPembayaran), eq(pembayaran.status, 'menunggu_verifikasi')))
    .returning();
  return hasil[0] || null;
}

async function main() {
  const tanggal = process.argv[2] || '2026-11-03';
  const periode = tanggal.slice(0, 7);

  console.log('Rekap pembayaran', periode);
  for (const baris of await rekapPembayaran(periode)) {
    console.log(baris.status, baris.jumlahBaris, 'baris, total Rp' + baris.total);
  }

  console.log('');
  console.log('Daftar unit');
  for (const baris of await daftarUnit()) {
    const harga = baris.hargaPerBulan === null ? 'harga kosong' : 'Rp' + baris.hargaPerBulan;
    const penghuni = baris.kodePenyewa || 'tanpa penyewa';
    console.log(baris.kodeUnit, baris.status, harga, penghuni);
  }

  const hasil = await daftarPengingat(tanggal, periode);
  console.log('');
  console.log('Pengingat 0 sampai 7 hari pada', tanggal);
  for (const baris of hasil.pengingat) {
    console.log(baris.kodePenyewa, baris.kodeUnit, 'jatuh tempo', baris.jatuhTempo, 'sisa', baris.sisaHari, 'hari, Rp' + baris.jumlah, baris.status);
  }
  console.log('Telat dan belum lunas');
  for (const baris of hasil.telat) {
    console.log(baris.kodePenyewa, baris.kodeUnit, 'jatuh tempo', baris.jatuhTempo, 'lewat', Math.abs(baris.sisaHari), 'hari, Rp' + baris.jumlah, baris.status);
  }
}

if (require.main === module) {
  main()
    .then(() => pool.end())
    .catch(async (err) => {
      console.error('Query contoh gagal:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { rekapPembayaran, daftarUnit, daftarPengingat, verifikasiPembayaran, tanggalJatuhTempo, selisihHari };
