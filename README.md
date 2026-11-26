# KontrakHub — Backend Pengelolaan Data Unit

Backend Express + PostgreSQL + Drizzle untuk Kontrakan Haji Yuyun, bagian Amirul dan Sunu.
Fitur di repo ini: Pengelolaan Data Unit dan login (auth).

## Yang dibutuhkan

- Node.js 22
- PostgreSQL 18 dan pgAdmin 4
- Git
- Postman

## Cara menjalankan di lokal

### 1. Clone repo

```bash
git clone <URL_REPO_KAMU>
cd backend-KontrakHub
```

Ganti `<URL_REPO_KAMU>` dengan URL repo GitHub kamu. Sesuaikan `cd` dengan nama folder hasil clone (nama repo kamu).

### 2. Install dependency

```bash
npm install
```

Perintah di atas sudah meng-install semua yang ada di `package.json`, termasuk Drizzle. Kalau mau install Drizzle dari awal, di project kosong, jalankan ini:

```bash
npm install drizzle-orm pg
npm install -D drizzle-kit
```

Artinya: `drizzle-orm` untuk kodenya, `pg` untuk driver PostgreSQL, dan `drizzle-kit` untuk `db:push`.

### 3. Buat database di pgAdmin

Buka pgAdmin, klik kanan `Databases` > `Create` > `Database`, isi nama:

```
KontrakHub
```

Lalu Save. PostgreSQL menyimpan nama tanpa tanda kutip jadi huruf kecil semua: `kontrakhub`. Database ini masih kosong, tabelnya dibuat di langkah 5.

### 4. Buat file `.env`

Salin dari contoh, lalu sesuaikan password PostgreSQL kamu:

```bash
copy .env.example .env
```

Isi `.env`:

```
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kontrakhub
JWT_SECRET=ganti-rahasia-ini
JWT_EXPIRES_IN=1d
```

Penjelasan `DATABASE_URL`: `postgres` pertama adalah username, `postgres` kedua adalah password, `localhost` adalah host, `5432` adalah port, dan `kontrakhub` (huruf kecil semua) adalah nama database di langkah 3. Kalau password PostgreSQL di laptopmu bukan `postgres`, ganti bagian itu.

### 5. Buat tabel

```bash
npm run db:push
```

Perintah ini membaca `src/db/schema.js` dan membuat tabel `pengguna` dan `unit` di database. Perintah ini tidak membuat database, hanya tabel.

### 6. Isi data awal

```bash
npm run db:seed
```

Perintah ini mengisi 10 unit (KTR-01 sampai KTR-10) dan 1 akun pemilik. Harga: KTR-01 Rp850.000, KTR-02 sampai KTR-04 Rp700.000, KTR-05 sampai KTR-10 Rp600.000. Unit 01-06 terisi, 07-10 kosong.

Seed ini menghapus semua isi tabel `unit` dan `pengguna` lalu mereset id ke 1 (`TRUNCATE ... RESTART IDENTITY`), jadi KTR-01 sampai KTR-10 mendapat id 1 sampai 10. Jalankan hanya di lokal untuk tes — jangan pernah di produksi/hosting, karena data asli akan hilang.

Akun login:

| Peran | Email | Kata sandi |
| --- | --- | --- |
| pemilik | pemilik@gmail.com | pemilik123 |

### 7. Jalankan server

```bash
npm run dev
```

Kalau berhasil, muncul:

```
Server jalan di http://localhost:4000
```

Cek di browser atau Postman:

```
GET http://localhost:4000/health
```

Harus menjawab 200.

## Cara tes di Postman

**Untuk cek respons JSON, pakai koleksi Postman yang sudah ada di repo ini: [postman-collection/Asah-KontrakHub.postman_collection.json](postman-collection/Asah-KontrakHub.postman_collection.json)**

Link di atas bisa diklik di GitHub dan di VS Code, lalu file JSON-nya akan terbuka. Untuk menggunakannya di Postman, klik file itu, unduh, lalu di Postman pilih `Import` > pilih file tersebut. Setelah di-import, semua request (login, GET, POST, PUT, DELETE unit) sudah tersedia, tinggal ganti tokennya.

### 1. Login dulu untuk dapat token

```
POST http://localhost:4000/api/v1/auth/login
```

Body, pilih `raw` > `JSON`:

```json
{
  "email": "pemilik@gmail.com",
  "kata_sandi": "pemilik123"
}
```

Salin seluruh `data.token` di responsnya, dari awal `eyJ...` sampai akhir.

### 2. Pakai token di request lain

Di tab `Auth`, pilih `Bearer Token`, tempel tokennya. Tanpa token, semua route unit menjawab 401.

### 3. Tes CRUD unit

- `GET /api/v1/unit` harus menampilkan 10 unit.
- `GET /api/v1/unit/11` memakai `id_unit`, bukan kode unit. Setelah `npm run db:seed`, KTR-01 sampai KTR-10 mendapat id 1 sampai 10, jadi unit baru KTR-11 mendapat id 11, bukan 36.
- `POST /api/v1/unit` dengan kode baru, contoh `KTR-11`, harus 201. Kalau pakai kode yang sudah ada, harus 409 duplikat.
- `PUT /api/v1/unit/11` dengan body `{"status": "terisi"}` harus mengubah statusnya.
- `DELETE /api/v1/unit/11` harus menghapusnya, lalu `GET` lagi harus 404.

## Endpoint

Base URL: `http://localhost:4000`

| Method | Endpoint | Auth / Peran | Keterangan |
| --- | --- | --- | --- |
| GET | `/health` | Tanpa token | Cek server jalan |
| POST | `/api/v1/auth/login` | Tanpa token | Login, mengembalikan JWT |
| GET | `/api/v1/auth/me` | Login | Cek pengguna dari token |
| GET | `/api/v1/unit` | Login, semua peran | Lihat semua unit |
| GET | `/api/v1/unit/:id` | Login, semua peran | Lihat satu unit berdasarkan `id_unit` |
| POST | `/api/v1/unit` | `pemilik`, `pengelola` | Tambah unit baru |
| PUT | `/api/v1/unit/:id` | `pemilik`, `pengelola` | Ubah unit. Pengelola tidak boleh mengubah `kode_unit` dan `harga_per_bulan` |
| DELETE | `/api/v1/unit/:id` | `pemilik` | Hapus unit |

Contoh body `POST /api/v1/unit`:

```json
{
  "kode_unit": "KTR-11",
  "harga_per_bulan": 600000,
  "status": "kosong"
}
```

Contoh body `PUT /api/v1/unit/:id`:

```json
{
  "status": "terisi"
}
```

## Format respons

Berhasil:

```json
{
  "sukses": true,
  "pesan": "Berhasil",
  "data": {}
}
```

Gagal:

```json
{
  "sukses": false,
  "pesan": "Pesan error",
  "data": null
}
```

## Kode error yang sering muncul

| Kode | Arti |
| --- | --- |
| 400 | Data tidak valid, contoh harga 0 atau field wajib kosong |
| 401 | Token tidak ada atau tidak valid, login ulang |
| 403 | Peran tidak boleh mengakses route ini |
| 404 | Endpoint atau data tidak ditemukan |
| 409 | Data duplikat, contoh `kode_unit` sudah ada |

## Catatan

- `kode_unit` itu unik. `KTR-01` dan `KTR-1` dianggap beda oleh PostgreSQL, jadi selalu pakai format dua digit, contoh `KTR-01`.
- `npm run db:push` memakai Drizzle Kit, bukan migrasi. Tidak ada file migrasi di repo ini, tabel langsung disamakan dengan `schema.js`.
- Jangan commit file `.env` ke GitHub. File itu berisi password database dan `JWT_SECRET`.
