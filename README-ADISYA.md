# KontrakHub — kontribusi Full-Stack (branch feature/adisya)

Basis backend: 726b0d1d8aba0eb0e055e911fa2f6d04c2917b3e. Modul asli tetap dipakai. Perubahan ini memperbaiki bug startup/login/CRUD dan menambahkan pembayaran, reminder, dashboard, inspeksi fisik, WhatsApp Click-to-Chat. Belum produksi.

## Setup lokal Mac

Node 22, npm, PostgreSQL lokal. Buat database baru `kontrakhub_adisya` lewat pgAdmin (atau `createdb kontrakhub_adisya` dengan role lokal yang tepat). Jangan arahkan ke database tim/produksi. Lihat `.env.example` untuk variabel. `cp -n .env.example .env` lalu edit `.env` menggunakan editor; sesuaikan kredensial lokal dan isi JWT_SECRET (hasilkan `openssl rand -hex 32`) serta password demo minimal 12 karakter. Jangan commit `.env`.

Jalankan `npm ci`, `npm test`, `npm run db:push`, `npm run db:demo-adisya`, `npm run dev`. Periksa target database sebelum db:push; jangan pakai `--force`. Seed baru hanya menerima localhost / kontrakhub_adisya kosong, tidak menghapus data. Jangan jalankan seed lama `db-seed` karena TRUNCATE CASCADE. Akun demo `demo@kontrakhub.local` / nilai DEMO_PASSWORD. Server bind 127.0.0.1 untuk demo, bukan deployment. Tab terminal kedua dari folder backend: `npm run test:api` (read-only setelah seed).

## API baru (Bearer token, pemilik / pendamping)

- GET /api/v1/dashboard?periode=YYYY-MM: ringkasan dan unit, reminders.
- GET /api/v1/pembayaran?periode=YYYY-MM: daftar tagihan dan riwayat; filter opsional.
- POST /api/v1/pembayaran: `{ "masa_sewa_id": 1, "periode": "2026-12" }`. Nominal dari harga unit, satu tagihan per kontrak/periode. Tagihan dibuat manual.
- PUT /api/v1/pembayaran/:id/lunas: `{ "nominal": 700000, "tanggal_bayar": "YYYY-MM-DD", "metode": "tunai" }`. Nominal harus sama dengan tagihan; tidak menerima pembayaran ganda.
- GET /api/v1/reminder: H-7 hingga lewat jatuh tempo (WIB); lunas dikecualikan. Tidak ada pengiriman otomatis.
- GET /api/v1/whatsapp/:jenis/:id: `pembayaran` memakai ID pembayaran, `masa-sewa` / `kondisi-unit` memakai ID masa sewa aktif. Menghasilkan teks dan URL; jika nomor kosong/invalid URL null. Pengguna membuka dan mengirim sendiri.
- POST /api/v1/kondisi-unit/:id: `{ "kondisi":"baik", "hunian":"terisi", "catatan":"Air dan listrik normal" }`. ID unit. Kondisi `baik` / `perlu_perbaikan`, hunian `kosong` / `terisi`. Inspeksi disimpan; jika kontrak masih aktif, laporan kosong tidak otomatis mengosongkan unit.

## Keputusan MVP dan keterbatasan

Drizzle schema tetap menjadi sumber struktur, repository tambahan menggunakan SQL parameterized melalui pool pg yang telah ada. Belum membuat migration journal baru; gunakan db:push **hanya** pada database demo kosong, tim perlu membuat/review migrasi produksi sesuai workflow. Index satu sewa aktif per unit perlu review jika data lama duplikat. Nilai harga unit wajib (schema lama), skenario harga belum diisi pada Project Plan membutuhkan keputusan perubahan schema. Tagihan satu nominal penuh per periode, tanpa cicilan/refund/prorata otomatis, harga snapshot saat tagihan dibuat, due date 29–31 disesuaikan hari terakhir bulan dan batas kontrak. Status terlambat dihitung setelah tanggal jatuh tempo; toleransi 7 hari adalah kebijakan tindak lanjut yang perlu dikonfirmasi dengan PIC. Reminder untuk tagihan yang sudah dibuat dan sewa aktif, bukan penjadwalan pengiriman. Inspeksi hanya mencatat kondisi, catatan, pengguna, waktu; belum upload foto, histori UI lengkap, maupun log tindak lanjut WA. Kontrak diperbarui, belum histori renewal terpisah. CRUD lama masih perlu audit transaksi dan concurrency menyeluruh. WhatsApp chatbot, FastAPI, RAG, deployment dan DS aktual belum diintegrasikan; tidak perlu diklaim selesai. Data demo sintetis tanpa nomor HP. Tujuh tes fungsi murni lulus pada Node 22.16.0; npm dependencies dan PostgreSQL tidak tersedia di lingkungan pembuat patch, sehingga uji integrasi / build perlu dijalankan lokal.
