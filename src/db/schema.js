const {
  pgTable,
  serial,
  varchar,
  integer,
  boolean,
  text,
  date,
  timestamp,
  unique,
  uniqueIndex,
  check,
} = require('drizzle-orm/pg-core');
const { sql } = require('drizzle-orm');

const pengguna = pgTable('pengguna', {
  idPengguna: serial('id_pengguna').primaryKey(),
  nama: varchar('nama', { length: 100 }).notNull(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  hashKataSandi: text('hash_kata_sandi').notNull(),
  peran: varchar('peran', { length: 20 }).notNull(),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('pengguna_peran_check', sql`${table.peran} IN ('pemilik', 'pendamping')`),
]);

const unit = pgTable('unit', {
  idUnit: serial('id_unit').primaryKey(),
  kodeUnit: varchar('kode_unit', { length: 10 }).notNull().unique(),
  hargaPerBulan: integer('harga_per_bulan'),
  lebarUnit: varchar('lebar_unit', { length: 20 }),
  kamarTidur: integer('kamar_tidur').notNull().default(1),
  kamarMandi: integer('kamar_mandi').notNull().default(1),
  dapur: integer('dapur').notNull().default(1),
  status: varchar('status', { length: 10 }).notNull().default('kosong'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('unit_harga_check', sql`${table.hargaPerBulan} > 0`),
  check('unit_status_check', sql`${table.status} IN ('kosong', 'terisi')`),
]);

const penyewa = pgTable('penyewa', {
  idPenyewa: serial('id_penyewa').primaryKey(),
  kodePenyewa: varchar('kode_penyewa', { length: 10 }).notNull().unique(),
  nama: varchar('nama', { length: 100 }),
  nomorHp: varchar('nomor_hp', { length: 20 }),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
});

const masaSewa = pgTable('masa_sewa', {
  idMasaSewa: serial('id_masa_sewa').primaryKey(),
  penyewaId: integer('penyewa_id').notNull().references(() => penyewa.idPenyewa),
  unitId: integer('unit_id').notNull().references(() => unit.idUnit),
  tanggalMulai: date('tanggal_mulai').notNull(),
  tanggalSelesai: date('tanggal_selesai'),
  hariJatuhTempo: integer('hari_jatuh_tempo').notNull(),
  status: varchar('status', { length: 10 }).notNull().default('aktif'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('masa_sewa_tanggal_check', sql`${table.tanggalSelesai} IS NULL OR ${table.tanggalSelesai} >= ${table.tanggalMulai}`),
  check('masa_sewa_jatuh_tempo_check', sql`${table.hariJatuhTempo} BETWEEN 1 AND 31`),
  check('masa_sewa_status_check', sql`${table.status} IN ('aktif', 'selesai')`),
  uniqueIndex('satu_sewa_aktif_per_unit').on(table.unitId).where(sql`${table.status} = 'aktif'`),
]);

const pemesanan = pgTable('pemesanan', {
  idPemesanan: serial('id_pemesanan').primaryKey(),
  unitId: integer('unit_id').notNull().references(() => unit.idUnit),
  namaCalon: varchar('nama_calon', { length: 100 }).notNull(),
  nomorHp: varchar('nomor_hp', { length: 20 }),
  jumlahDp: integer('jumlah_dp').notNull(),
  tanggalDp: date('tanggal_dp').notNull(),
  status: varchar('status', { length: 15 }).notNull().default('menunggu'),
  masaSewaId: integer('masa_sewa_id').references(() => masaSewa.idMasaSewa),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('pemesanan_dp_check', sql`${table.jumlahDp} > 0`),
  check('pemesanan_status_check', sql`${table.status} IN ('menunggu', 'jadi_sewa', 'batal')`),
]);

const pembayaran = pgTable('pembayaran', {
  idPembayaran: serial('id_pembayaran').primaryKey(),
  masaSewaId: integer('masa_sewa_id').notNull().references(() => masaSewa.idMasaSewa),
  periode: varchar('periode', { length: 7 }).notNull(),
  jumlah: integer('jumlah').notNull(),
  metode: varchar('metode', { length: 10 }),
  tanggalBayar: date('tanggal_bayar'),
  buktiTransfer: text('bukti_transfer'),
  status: varchar('status', { length: 25 }).notNull().default('belum_ditagih'),
  sudahDiverifikasi: boolean('sudah_diverifikasi').notNull().default(false),
  diverifikasiOleh: integer('diverifikasi_oleh').references(() => pengguna.idPengguna),
  catatan: text('catatan'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('pembayaran_periode_check', sql`${table.periode} ~ '^[0-9]{4}-[0-9]{2}$'`),
  check('pembayaran_jumlah_check', sql`${table.jumlah} > 0`),
  check('pembayaran_metode_check', sql`${table.metode} IN ('transfer', 'tunai')`),
  check('pembayaran_status_check', sql`${table.status} IN ('belum_ditagih', 'menunggu_verifikasi', 'lunas')`),
  unique('pembayaran_masa_sewa_periode_unique').on(table.masaSewaId, table.periode),
]);

const keluhan = pgTable('keluhan', {
  idKeluhan: serial('id_keluhan').primaryKey(),
  unitId: integer('unit_id').notNull().references(() => unit.idUnit),
  penyewaId: integer('penyewa_id').references(() => penyewa.idPenyewa),
  judul: varchar('judul', { length: 150 }).notNull(),
  deskripsi: text('deskripsi'),
  tingkatUrgensi: varchar('tingkat_urgensi', { length: 10 }).notNull().default('sedang'),
  status: varchar('status', { length: 15 }).notNull().default('baru'),
  tanggungJawab: varchar('tanggung_jawab', { length: 10 }),
  dilaporkanPada: timestamp('dilaporkan_pada', { withTimezone: true }).notNull().defaultNow(),
  selesaiPada: timestamp('selesai_pada', { withTimezone: true }),
  catatan: text('catatan'),
}, (table) => [
  check('keluhan_urgensi_check', sql`${table.tingkatUrgensi} IN ('rendah', 'sedang', 'mendesak')`),
  check('keluhan_status_check', sql`${table.status} IN ('baru', 'ditangani', 'selesai')`),
  check('keluhan_tanggung_jawab_check', sql`${table.tanggungJawab} IN ('pemilik', 'penyewa')`),
]);

const pengingatLog = pgTable('pengingat_log', {
  idPengingat: serial('id_pengingat').primaryKey(),
  pembayaranId: integer('pembayaran_id').notNull().references(() => pembayaran.idPembayaran),
  tahap: varchar('tahap', { length: 10 }).notNull(),
  cara: varchar('cara', { length: 10 }).notNull(),
  dikirimPada: timestamp('dikirim_pada', { withTimezone: true }).notNull().defaultNow(),
  dikirimOleh: integer('dikirim_oleh').references(() => pengguna.idPengguna),
}, (table) => [
  check('pengingat_cara_check', sql`${table.cara} IN ('manual', 'otomatis')`),
]);

module.exports = {
  pengguna,
  unit,
  penyewa,
  masaSewa,
  pemesanan,
  pembayaran,
  keluhan,
  pengingatLog,
};
