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
cd backed-KontrakHub
```

Ganti `<URL_REPO_KAMU>` dengan URL repo GitHub kamu.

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
kontrakhub
```

Lalu Save. Database ini masih kosong, tabelnya dibuat di langkah 5.

### 4. Buat file `.env`

Salin dari contoh, lalu sesuaikan password PostgreSQL kamu:

```bash
copy .env.example .env
```

Isi `.env`:

```
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/Kontrakhub
JWT_SECRET=ganti-rahasia-ini
JWT_EXPIRES_IN=1d
```

Penjelasan `DATABASE_URL`: `postgres` pertama adalah username, `postgres` kedua adalah password, `localhost` adalah host, `5432` adalah port, dan K`ontrakhub` adalah nama database di langkah 3. Kalau password PostgreSQL di laptopmu bukan `postgres`, ganti bagian itu.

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
- `GET /api/v1/unit/36` memakai `id_unit`, bukan kode unit. Contoh: KTR-11 itu `id_unit` 36 di data contoh, bukan 11.
- `POST /api/v1/unit` dengan kode baru, contoh `KTR-11`, harus 201. Kalau pakai kode yang sudah ada, harus 409 duplikat.
- `PUT /api/v1/unit/36` dengan body `{"status": "terisi"}` harus mengubah statusnya.
- `DELETE /api/v1/unit/36` harus menghapusnya, lalu `GET` lagi harus 404.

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