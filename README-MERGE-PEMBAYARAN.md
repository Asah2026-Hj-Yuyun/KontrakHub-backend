# Integrasi pembayaran — feature/adisya + main

Satu tabel tagihan bulanan (`pembayaran`) dengan periode YYYY-MM, jatuh tempo, nominal snapshot harga sewa, dan tanggal bayar sebagai sumber status. Kolom `catatan` dan `diperbarui_pada` dari main dipertahankan. Status tidak diduplikasi di database; dihitung dari tanggal bayar, sehingga dashboard dan CRUD konsisten.

## Kontrak API
Semua endpoint pembayaran menggunakan autentikasi dan peran pemilik/pendamping, kecuali DELETE khusus pemilik.

- GET `/api/v1/pembayaran[?periode=YYYY-MM]`: respons Monitoring yang sudah digunakan frontend (snake_case; status `belum_lunas`, `terlambat`, `lunas`).
- GET `/api/v1/pembayaran?format=crud`: respons CRUD (camelCase; status `belum_bayar`, `lunas`), filter periode opsional.
- GET `/api/v1/pembayaran/:id`: detail format CRUD.
- POST `/api/v1/pembayaran`: wajib `masa_sewa_id`, `periode`; `nominal` opsional harus sama dengan harga unit, `catatan` opsional. Tagihan dibuat belum bayar. Tambahkan `?format=crud` untuk respons camelCase.
- PUT `/api/v1/pembayaran/:id/lunas`: jalur lama Monitoring, wajib nominal penuh, tanggal_bayar dan metode tunai/transfer.
- PUT `/api/v1/pembayaran/:id`: ubah catatan atau konfirmasi lunas (status=lunas, tanggal_bayar, metode); nominal/periode tidak bisa diubah, lunas tidak bisa dibatalkan. Memakai validasi pelunasan Monitoring.
- DELETE `/api/v1/pembayaran/:id`: hanya pemilik dan hanya tagihan belum dibayar. DELETE benar-benar menghapus tagihan, gunakan sesuai kebijakan tim.

Perubahan kontrak dari main: POST lama tanpa periode ditolak (tidak menebak bulan), status tidak disimpan, nominal tidak bebas, paid records tidak boleh dihapus. Klien main harus disesuaikan dengan kontrak tersebut. Jangan mengaktifkan produksi sebelum review bersama tim.

## Database lokal Adisya yang sudah memakai schema monitoring
Backup PostgreSQL terlebih dahulu. Jalankan `node scripts/migrate-payment-merge-local.js` untuk dry run, lalu `node scripts/migrate-payment-merge-local.js --apply` setelah hasil diperiksa. Migrasi hanya menambah catatan dan timestamp pada database lokal kontrakhub_adisya, tidak TRUNCATE/DELETE/reset. Jika database sudah menggunakan schema main yang berbeda (termasuk status tersimpan), script menolak; tim perlu migrasi khusus dengan pemetaan periode historis, jangan menebak tanggal. Belum ada migration journal produksi baru.

## Testing
`npm test`, `npm run dev`, `npm run test:api`. Smoke test tidak lagi mengasumsikan jumlah unit selalu 10 dan memeriksa kesesuaian dua format baca pembayaran. Uji CRUD dan alur frontend pada database demo sebelum merge main. Integrasi WhatsApp tetap Click-to-Chat; Cloud API tidak ditambahkan oleh perbaikan ini.
