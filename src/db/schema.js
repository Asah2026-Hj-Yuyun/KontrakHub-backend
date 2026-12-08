const {
  pgTable,
  serial,
  varchar,
  integer,
  text,
  timestamp,
  date,
  unique,
  check,
  uniqueIndex
} = require('drizzle-orm/pg-core')

const { sql } = require('drizzle-orm')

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
}, t => [uniqueIndex('masa_sewa_satu_aktif_per_unit').on(t.UnitId).where(sql`${t.status} = 'aktif'`)])

// Satu tagihan bulanan per kontrak. Nominal disimpan sebagai snapshot rupiah.
const pembayaran = pgTable('pembayaran', {
  idPembayaran: serial('id_pembayaran').primaryKey(),
  masaSewaId: integer('masa_sewa_id').notNull().references(() => masaSewa.idMasaSewa),
  periode: varchar('periode', { length: 7 }).notNull(),
  nominal: integer('nominal').notNull(),
  jatuhTempo: date('jatuh_tempo').notNull(),
  tanggalBayar: date('tanggal_bayar'),
  metode: varchar('metode', { length: 10 }),
  catatan: text('catatan'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).defaultNow().notNull(),
  diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true }).defaultNow().notNull()
}, t => [
  unique('pembayaran_sewa_periode_unik').on(t.masaSewaId, t.periode),
  check('pembayaran_nominal_positif', sql`${t.nominal} > 0`),
  check('pembayaran_metode_valid', sql`(${t.tanggalBayar} is null and ${t.metode} is null) or (${t.tanggalBayar} is not null and ${t.metode} in ('tunai', 'transfer') and ${t.metode} is not null)`)
])

const kondisiUnit = pgTable('kondisi_unit', {
  idKondisi: serial('id_kondisi').primaryKey(),
  unitId: integer('unit_id').notNull().references(() => unit.idUnit),
  kondisi: varchar('kondisi', { length: 20 }).notNull(),
  hunian: varchar('hunian', { length: 20 }).notNull(),
  catatan: text('catatan'),
  penggunaId: integer('pengguna_id').notNull().references(() => pengguna.idPengguna),
  diperiksaPada: timestamp('diperiksa_pada', { withTimezone: true }).defaultNow().notNull()
}, t => [
  check('kondisi_unit_kondisi_valid', sql`${t.kondisi} in ('baik', 'perlu_perbaikan')`),
  check('kondisi_unit_hunian_valid', sql`${t.hunian} in ('kosong', 'terisi')`)
])

module.exports = { pengguna, unit, penyewa, masaSewa, pembayaran, kondisiUnit }
