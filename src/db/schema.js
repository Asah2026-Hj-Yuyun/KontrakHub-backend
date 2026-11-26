const { pgTable, serial, varchar, integer, text, timestamp } = require('drizzle-orm/pg-core');

const unit = pgTable('unit', {
  idUnit: serial('id_unit').primaryKey(),
  kodeUnit: varchar('kode_unit', { legth: 10}).notNull().unique(),
  hargaPerBulan: integer('harga_per_bulan').notNull(),
  kamarTidur: integer('kamar_tidur').notNull().default(1),
  kamarMandi: integer('kamar_mandi').notNull().default(1),
  dapur: integer('dapur').notNull().default(1),
  lebarUnit: text('lebar_unit'),
  status: varchar('status', { length: 20}).notNull().default('kosong'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true}).defaultNow().notNull(),
  diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true}).defaultNow().notNull()
});


const pengguna = pgTable('pengguna', {
  idPengguna : serial('id_pengguna').primaryKey(),
  email: varchar('email', { length:100}).notNull().unique(),
  hashKataSandi: text('hash_kata_sandi').notNull(),
  peran: varchar('peran', { length: 20}).notNull(),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true}).defaultNow().notNull()
})

module.exports = { pengguna, unit}