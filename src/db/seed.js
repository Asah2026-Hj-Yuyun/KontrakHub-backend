require("dotenv").config();
const { Pool } = require("pg");
const { drizzle } = require("drizzle-orm/node-postgres");
const bcrypt = require("bcryptjs");
const { pengguna, unit, penyewa, masaSewa, pembayaran } = require("./schema");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function main() {
  const sudahAda = await db.select().from(pengguna).limit(1);
  if (sudahAda.length > 0) {
    console.log("Data contoh sudah ada, seed dilewati.");
    return;
  }

  const hashPemilik = await bcrypt.hash("pemilik123", 10);
  const hashPendamping = await bcrypt.hash("pendamping123", 10);

  const daftarPengguna = await db
    .insert(pengguna)
    .values([
      {
        nama: "Ari Sandy",
        email: "pemilik@kontrakan.local",
        hashKataSandi: hashPemilik,
        peran: "pemilik",
      },
      {
        nama: "Nenek Sandi",
        email: "pendamping@kontrakan.local",
        hashKataSandi: hashPendamping,
        peran: "pendamping",
      },
    ])
    .returning();
  const pemilik = daftarPengguna[0];

  const daftarUnit = await db
    .insert(unit)
    .values([
      { kodeUnit: "KTR-01", hargaPerBulan: 850000, status: "terisi" },
      { kodeUnit: "KTR-02", hargaPerBulan: 700000, status: "terisi" },
      { kodeUnit: "KTR-03", hargaPerBulan: 700000, status: "terisi" },
      { kodeUnit: "KTR-04", hargaPerBulan: 700000, status: "terisi" },
      { kodeUnit: "KTR-05", hargaPerBulan: 600000, status: "terisi" },
      { kodeUnit: "KTR-06", hargaPerBulan: 600000, status: "terisi" },
      { kodeUnit: "KTR-07", hargaPerBulan: 600000, status: "kosong" },
      { kodeUnit: "KTR-08", hargaPerBulan: 600000, status: "kosong" },
      { kodeUnit: "KTR-09", hargaPerBulan: 600000, status: "kosong" },
      { kodeUnit: "KTR-10", hargaPerBulan: 600000, status: "kosong" },
    ])
    .returning();

  const daftarPenyewa = await db
    .insert(penyewa)
    .values([
      { kodePenyewa: "PNY-01" },
      { kodePenyewa: "PNY-02" },
      { kodePenyewa: "PNY-03" },
      { kodePenyewa: "PNY-04" },
      { kodePenyewa: "PNY-05" },
      { kodePenyewa: "PNY-06" },
    ])
    .returning();

  const daftarMasaSewa = await db
    .insert(masaSewa)
    .values([
      {
        penyewaId: daftarPenyewa[0].idPenyewa,
        unitId: daftarUnit[0].idUnit,
        tanggalMulai: "2026-06-30",
        hariJatuhTempo: 30,
      },
      {
        penyewaId: daftarPenyewa[1].idPenyewa,
        unitId: daftarUnit[1].idUnit,
        tanggalMulai: "2026-08-04",
        hariJatuhTempo: 4,
      },
      {
        penyewaId: daftarPenyewa[2].idPenyewa,
        unitId: daftarUnit[2].idUnit,
        tanggalMulai: "2026-09-10",
        hariJatuhTempo: 10,
      },
      {
        penyewaId: daftarPenyewa[3].idPenyewa,
        unitId: daftarUnit[3].idUnit,
        tanggalMulai: "2026-07-20",
        hariJatuhTempo: 20,
      },
      {
        penyewaId: daftarPenyewa[4].idPenyewa,
        unitId: daftarUnit[4].idUnit,
        tanggalMulai: "2026-08-13",
        hariJatuhTempo: 13,
      },
      {
        penyewaId: daftarPenyewa[5].idPenyewa,
        unitId: daftarUnit[5].idUnit,
        tanggalMulai: "2026-07-31",
        hariJatuhTempo: 31,
      },
    ])
    .returning();

  await db.insert(pembayaran).values([
    {
      masaSewaId: daftarMasaSewa[0].idMasaSewa,
      periode: "2026-11",
      jumlah: 850000,
      metode: "transfer",
      tanggalBayar: "2026-11-30",
      status: "lunas",
      sudahDiverifikasi: true,
      diverifikasiOleh: pemilik.idPengguna,
    },
    {
      masaSewaId: daftarMasaSewa[1].idMasaSewa,
      periode: "2026-11",
      jumlah: 700000,
      metode: "transfer",
      tanggalBayar: "2026-11-04",
      status: "lunas",
      sudahDiverifikasi: true,
      diverifikasiOleh: pemilik.idPengguna,
    },
    {
      masaSewaId: daftarMasaSewa[2].idMasaSewa,
      periode: "2026-11",
      jumlah: 700000,
    },
    {
      masaSewaId: daftarMasaSewa[3].idMasaSewa,
      periode: "2026-11",
      jumlah: 700000,
    },
    {
      masaSewaId: daftarMasaSewa[4].idMasaSewa,
      periode: "2026-11",
      jumlah: 600000,
    },
    {
      masaSewaId: daftarMasaSewa[5].idMasaSewa,
      periode: "2026-11",
      jumlah: 600000,
    },
  ]);

  console.log(
    "Seed selesai: 2 pengguna, 10 unit, 6 penyewa, 6 masa sewa, 6 pembayaran.",
  );
  console.log("Varian harga: unit 07-10 Rp600.000 (data Ari).");
  console.log(
    "Login contoh: pemilik@kontrakan.local / pemilik123 dan pendamping@kontrakan.local / pendamping123",
  );
}

main()
  .then(() => pool.end())
  .catch(async (err) => {
    console.error("Seed gagal:", err.message);
    await pool.end();
    process.exit(1);
  });
