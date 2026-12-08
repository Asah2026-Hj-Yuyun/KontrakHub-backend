const {
  pgTable,
  serial,
  varchar,
  integer,
  text,
  timestamp,
  date
} = require('drizzle-orm/pg-core')

const unit = pgTable('unit', {
  idUnit: serial('id_unit').primaryKey(),
  kodeUnit: varchar('kode_unit', { legth: 10 }).notNull().unique(),
  hargaPerBulan: integer('harga_per_bulan').notNull(),
  kamarTidur: integer('kamar_tidur').notNull().default(1),
  kamarMandi: integer('kamar_mandi').notNull().default(1),
  dapur: integer('dapur').notNull().default(1),
  lebarUnit: text('lebar_unit'),
  status: varchar('status', { length: 20 }).notNull().default('kosong'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
    .defaultNow()
    .notNull(),
  diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
    .defaultNow()
    .notNull()
})

const pengguna = pgTable('pengguna', {
  idPengguna: serial('id_pengguna').primaryKey(),
  email: varchar('email', { length: 100 }).notNull().unique(),
  hashPassword: text('hash_password').notNull(),
  peran: varchar('peran', { length: 20 }).notNull(),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
    .defaultNow()
    .notNull()
})

const penyewa = pgTable('penyewa', {
  idPenyewa: serial('id_penyewa').primaryKey(),
  kodePenyewa: varchar('kode_penyewa', { length: 10 }).unique(),
  UnitId: integer('unit_id')
    .notNull()
    .references(() => unit.idUnit),
  nama: varchar('nama', { length: 100 }),
  nomorHp: varchar('nomor_hp', { length: 20 }),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
    .defaultNow()
    .notNull(),
  diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
    .defaultNow()
    .notNull()
})

const masaSewa = pgTable('masa_sewa', {
  idMasaSewa: serial('id_masa_sewa').primaryKey(),
  penyewaId: integer('penyewa_id')
    .notNull()
    .references(() => penyewa.idPenyewa),
  UnitId: integer('unit_id')
    .notNull()
    .references(() => unit.idUnit),
  tanggalMulai: date('tanggal_mulai').notNull(),
  tanggalSelesai: date('tanggal_selesai'),
  hariJatuhTempo: integer('hari_jatuh_tempo').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('aktif'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
    .defaultNow()
    .notNull(),
  diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
    .defaultNow()
    .notNull()
})

const pembayaran = pgTable('pembayaran', {
  idPembayaran: serial('id_pembayaran').primaryKey(),
  masaSewaId: integer('masa_sewa_id')
    .notNull()
    .references(() => masaSewa.idMasaSewa),
  periode: varchar('periode', { length: 7 }).notNull(),
  jumlah: integer('jumlah').notNull(),
  metode: varchar('metode', { length: 20 }).notNull(),
  tanggalBayar: date('tanggal_bayar').notNull(),
  status: varchar('status', { length: 20 }).notNull(),
  diverifikasiOleh: integer('diverifikasi_oleh').references(
    () => pengguna.idPengguna
  ),
  dibuatPada: timestamp('dibuat_pada').defaultNow(),
  diperbaruiPada: timestamp('diperbarui_pada').defaultNow()
})

module.exports = { pengguna, unit, penyewa, masaSewa, pembayaran }
