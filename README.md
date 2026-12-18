# Kontrakan Drizzle — Paket Lengkap (Varian Harga Rp600.000)

Database kontrakan Haji Yuyun versi sederhana dengan Drizzle ORM dan PostgreSQL. Paket ini varian **harga unit 07–10 Rp600.000** mengikuti data Ari (unit 05–10 Rp600.000). Varian satunya, harga unit 07–10 kosong mengikuti PDF, ada sebagai file seeder terpisah di luar paket ini.

## Isi paket

```text
kontrakan-drizzle-600ribu/
├── .env.example          contoh alamat database, salin jadi .env
├── .gitignore            node_modules dan .env tidak ikut Git
├── drizzle.config.js     pengaturan generate dan migrate
├── package.json          paket dan script db:generate, db:migrate, db:seed, db:query
├── README.md             panduan ini
├── drizzle/              hasil generate: file .sql migrasi + folder meta
│   ├── 0000_....sql      delapan CREATE TABLE
│   └── meta/             _journal.json (urutan migrasi) dan 0000_snapshot.json (foto schema)
└── src/db/
    ├── schema.js         definisi 8 tabel
    ├── seed.js           data contoh: 2 pengguna, 10 unit, 6 penyewa, 6 masa sewa, 6 pembayaran
    └── query-contoh.js   rekap, daftar unit, pengingat + telat, verifikasi pembayaran
```

Delapan tabelnya: `pengguna` (Ari Sandy pemilik, Hj. Yuyun pendamping), `unit`, `penyewa`, `masa_sewa`, `pemesanan` (DP hangus bila batal), `pembayaran`, `keluhan`, `pengingat_log`.

Folder `meta` adalah ingatan drizzle-kit: `_journal.json` mencatat urutan migrasi, `0000_snapshot.json` foto lengkap schema sesudah migrasi itu. Generate berikutnya membandingkan `schema.js` dengan snapshot terakhir, jadi hanya selisihnya yang ditulis. Jangan edit atau hapus isi `meta`; commit folder `drizzle/` utuh.

## Syarat

- Node.js dan npm terpasang.
- PostgreSQL berjalan, dan satu database kosong baru untuk paket ini. Jangan pakai database yang sedang dipakai backend KontrakHub-mu.

## Urutan menjalankan

### 1. Buat database kosong

Di pgAdmin, buat database baru, misalnya `kontrakan_sederhana`.

**SUDAH BISA DIGUNAKAN** — database baru muncul di daftar pgAdmin dan belum berisi tabel apa pun.

### 2. Install paket

```bash
npm install
```

**SUDAH BISA DIGUNAKAN** — folder `node_modules` terbentuk dan `package.json` memuat drizzle-orm, pg, dotenv, bcryptjs, dan drizzle-kit.

### 3. Isi .env

Salin `.env.example` menjadi `.env`, lalu ganti `PASSWORD` dengan password PostgreSQL-mu dan nama database dengan yang kamu buat di langkah 1.

```text
DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/kontrakan_sederhana
```

**SUDAH BISA DIGUNAKAN** — file `.env` ada di root proyek dan `DATABASE_URL` menunjuk database kosong barumu.

### 4. Migrate

Folder `drizzle/` sudah berisi hasil generate, jadi langsung:

```bash
npm run db:migrate
```

**SUDAH BISA DIGUNAKAN** — terminal menampilkan `migrations applied successfully`, dan di pgAdmin database-mu berisi delapan tabel: keluhan, masa_sewa, pembayaran, pemesanan, pengguna, pengingat_log, penyewa, unit.

Bila kamu mengubah `schema.js` nanti, jalankan `npm run db:generate` dulu untuk membuat file migrasi baru, baru `npm run db:migrate`.

### 5. Seed data contoh

```bash
npm run db:seed
```

**SUDAH BISA DIGUNAKAN** — terminal menampilkan:

```text
Seed selesai: 2 pengguna, 10 unit, 6 penyewa, 6 masa sewa, 6 pembayaran.
Varian harga: unit 07-10 Rp600.000 (data Ari).
Login contoh: pemilik@kontrakan.local / pemilik123 dan pendamping@kontrakan.local / pendamping123
```

Dua akun contoh itu hanya untuk database lokal ini; ganti kata sandinya sebelum dipakai di server mana pun yang bisa diakses orang lain. Seed aman dijalankan dua kali: jalan kedua menampilkan `Data contoh sudah ada, seed dilewati.`

### 6. Query contoh

```bash
npm run db:query -- 2026-11-03
```

**SUDAH BISA DIGUNAKAN** — terminal menampilkan tiga bagian. Rekap November 2026: `belum_ditagih 4 baris, total Rp2600000` dan `lunas 2 baris, total Rp1550000`. Daftar unit: KTR-01 sampai KTR-06 terisi PNY-01 sampai PNY-06, KTR-07 sampai KTR-10 kosong Rp600000 tanpa penyewa. Pengingat pada 2026-11-03: tepat satu baris, PNY-03 jatuh tempo 2026-11-10 sisa 7 hari Rp700000, daftar telat kosong. PNY-02 jatuh tempo 2026-11-04 tidak muncul karena statusnya sudah lunas; itu benar, bukan bug.

Uji batas telat:

```bash
npm run db:query -- 2026-11-20
```

**SUDAH BISA DIGUNAKAN** — pengingat berisi PNY-04 jatuh tempo 2026-11-20 sisa 0 hari; daftar telat berisi PNY-03 lewat 10 hari dan PNY-05 lewat 7 hari.

## Cara kerja pengingat

Tanggal jatuh tempo dihitung dari `hariJatuhTempo` pada masa sewa dan periode pembayaran; bila hari jatuh temponya 31 dan bulannya hanya 30 hari, tanggalnya jatuh ke hari terakhir bulan itu. Sisa 0 sampai 7 hari masuk daftar pengingat, sisa negatif masuk daftar telat, status `lunas` selalu disembunyikan, status `menunggu_verifikasi` tetap tampil karena uangnya belum dinyatakan lunas.

Fungsi `verifikasiPembayaran(idPembayaran, idPemilik)` di `query-contoh.js` mengubah pembayaran berstatus `menunggu_verifikasi` menjadi `lunas` dan mencatat siapa yang memverifikasi; status lain menghasilkan `null` dan tidak ada yang berubah.

## Troubleshooting

- `relation "pengguna" does not exist` saat seed atau query: migrate belum dijalankan di database tujuan. Jalankan `npm run db:migrate` lalu seed lagi, dan pastikan `DATABASE_URL` menunjuk database yang sama.
- `relation "pengguna" already exists` saat migrate: database itu sudah berisi tabel dari jalan sebelumnya. Pakai database kosong baru.
- `password authentication failed`: password di `DATABASE_URL` salah. Perbaiki `.env`, lalu migrate lagi.
- `Cannot find module 'dotenv'` atau `'bcryptjs'`: paket belum terpasang. Jalankan `npm install`.
- Rekap tampil tetapi pengingat kosong di semua tanggal: data contoh hanya berisi periode `2026-11`, jadi tanggal uji harus di November 2026.
- Harga KTR-07 sampai KTR-10 tampil kosong padahal paket ini varian 600ribu: database itu ter-seed varian kosong. Berpindah varian harus memakai database kosong baru lalu migrate dan seed lagi.
