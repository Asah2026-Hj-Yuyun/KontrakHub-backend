CREATE TABLE "pengguna" (
	"id_pengguna" serial PRIMARY KEY NOT NULL,
	"nama" varchar(100) NOT NULL,
	"email" varchar(150) NOT NULL,
	"hash_kata_sandi" text NOT NULL,
	"peran" varchar(20) NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pengguna_email_unique" UNIQUE("email"),
	CONSTRAINT "pengguna_peran_check" CHECK ("pengguna"."peran" IN ('pemilik', 'pendamping'))
);
--> statement-breakpoint
CREATE TABLE "unit" (
	"id_unit" serial PRIMARY KEY NOT NULL,
	"kode_unit" varchar(10) NOT NULL,
	"harga_per_bulan" integer,
	"lebar_unit" varchar(20),
	"kamar_tidur" integer DEFAULT 1 NOT NULL,
	"kamar_mandi" integer DEFAULT 1 NOT NULL,
	"dapur" integer DEFAULT 1 NOT NULL,
	"status" varchar(10) DEFAULT 'kosong' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "unit_kode_unit_unique" UNIQUE("kode_unit"),
	CONSTRAINT "unit_harga_check" CHECK ("unit"."harga_per_bulan" > 0),
	CONSTRAINT "unit_status_check" CHECK ("unit"."status" IN ('kosong', 'terisi'))
);
--> statement-breakpoint
CREATE TABLE "penyewa" (
	"id_penyewa" serial PRIMARY KEY NOT NULL,
	"kode_penyewa" varchar(10) NOT NULL,
	"nama" varchar(100),
	"nomor_hp" varchar(20),
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "penyewa_kode_penyewa_unique" UNIQUE("kode_penyewa")
);
--> statement-breakpoint
CREATE TABLE "masa_sewa" (
	"id_masa_sewa" serial PRIMARY KEY NOT NULL,
	"penyewa_id" integer NOT NULL,
	"unit_id" integer NOT NULL,
	"tanggal_mulai" date NOT NULL,
	"tanggal_selesai" date,
	"hari_jatuh_tempo" integer NOT NULL,
	"status" varchar(10) DEFAULT 'aktif' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "masa_sewa_tanggal_check" CHECK ("masa_sewa"."tanggal_selesai" IS NULL OR "masa_sewa"."tanggal_selesai" >= "masa_sewa"."tanggal_mulai"),
	CONSTRAINT "masa_sewa_jatuh_tempo_check" CHECK ("masa_sewa"."hari_jatuh_tempo" BETWEEN 1 AND 31),
	CONSTRAINT "masa_sewa_status_check" CHECK ("masa_sewa"."status" IN ('aktif', 'selesai'))
);
--> statement-breakpoint
CREATE TABLE "pemesanan" (
	"id_pemesanan" serial PRIMARY KEY NOT NULL,
	"unit_id" integer NOT NULL,
	"nama_calon" varchar(100) NOT NULL,
	"nomor_hp" varchar(20),
	"jumlah_dp" integer NOT NULL,
	"tanggal_dp" date NOT NULL,
	"status" varchar(15) DEFAULT 'menunggu' NOT NULL,
	"masa_sewa_id" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pemesanan_dp_check" CHECK ("pemesanan"."jumlah_dp" > 0),
	CONSTRAINT "pemesanan_status_check" CHECK ("pemesanan"."status" IN ('menunggu', 'jadi_sewa', 'batal'))
);
--> statement-breakpoint
CREATE TABLE "pembayaran" (
	"id_pembayaran" serial PRIMARY KEY NOT NULL,
	"masa_sewa_id" integer NOT NULL,
	"periode" varchar(7) NOT NULL,
	"jumlah" integer NOT NULL,
	"metode" varchar(10),
	"tanggal_bayar" date,
	"bukti_transfer" text,
	"status" varchar(25) DEFAULT 'belum_ditagih' NOT NULL,
	"sudah_diverifikasi" boolean DEFAULT false NOT NULL,
	"diverifikasi_oleh" integer,
	"catatan" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pembayaran_masa_sewa_periode_unique" UNIQUE("masa_sewa_id","periode"),
	CONSTRAINT "pembayaran_periode_check" CHECK ("pembayaran"."periode" ~ '^[0-9]{4}-[0-9]{2}$'),
	CONSTRAINT "pembayaran_jumlah_check" CHECK ("pembayaran"."jumlah" > 0),
	CONSTRAINT "pembayaran_metode_check" CHECK ("pembayaran"."metode" IN ('transfer', 'tunai')),
	CONSTRAINT "pembayaran_status_check" CHECK ("pembayaran"."status" IN ('belum_ditagih', 'menunggu_verifikasi', 'lunas'))
);
--> statement-breakpoint
CREATE TABLE "keluhan" (
	"id_keluhan" serial PRIMARY KEY NOT NULL,
	"unit_id" integer NOT NULL,
	"penyewa_id" integer,
	"judul" varchar(150) NOT NULL,
	"deskripsi" text,
	"tingkat_urgensi" varchar(10) DEFAULT 'sedang' NOT NULL,
	"status" varchar(15) DEFAULT 'baru' NOT NULL,
	"tanggung_jawab" varchar(10),
	"dilaporkan_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai_pada" timestamp with time zone,
	"catatan" text,
	CONSTRAINT "keluhan_urgensi_check" CHECK ("keluhan"."tingkat_urgensi" IN ('rendah', 'sedang', 'mendesak')),
	CONSTRAINT "keluhan_status_check" CHECK ("keluhan"."status" IN ('baru', 'ditangani', 'selesai')),
	CONSTRAINT "keluhan_tanggung_jawab_check" CHECK ("keluhan"."tanggung_jawab" IN ('pemilik', 'penyewa'))
);
--> statement-breakpoint
CREATE TABLE "pengingat_log" (
	"id_pengingat" serial PRIMARY KEY NOT NULL,
	"pembayaran_id" integer NOT NULL,
	"tahap" varchar(10) NOT NULL,
	"cara" varchar(10) NOT NULL,
	"dikirim_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"dikirim_oleh" integer,
	CONSTRAINT "pengingat_cara_check" CHECK ("pengingat_log"."cara" IN ('manual', 'otomatis'))
);
--> statement-breakpoint
ALTER TABLE "masa_sewa" ADD CONSTRAINT "masa_sewa_penyewa_id_penyewa_id_penyewa_fk" FOREIGN KEY ("penyewa_id") REFERENCES "public"."penyewa"("id_penyewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "masa_sewa" ADD CONSTRAINT "masa_sewa_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pemesanan" ADD CONSTRAINT "pemesanan_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pemesanan" ADD CONSTRAINT "pemesanan_masa_sewa_id_masa_sewa_id_masa_sewa_fk" FOREIGN KEY ("masa_sewa_id") REFERENCES "public"."masa_sewa"("id_masa_sewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_masa_sewa_id_masa_sewa_id_masa_sewa_fk" FOREIGN KEY ("masa_sewa_id") REFERENCES "public"."masa_sewa"("id_masa_sewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_diverifikasi_oleh_pengguna_id_pengguna_fk" FOREIGN KEY ("diverifikasi_oleh") REFERENCES "public"."pengguna"("id_pengguna") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keluhan" ADD CONSTRAINT "keluhan_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keluhan" ADD CONSTRAINT "keluhan_penyewa_id_penyewa_id_penyewa_fk" FOREIGN KEY ("penyewa_id") REFERENCES "public"."penyewa"("id_penyewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengingat_log" ADD CONSTRAINT "pengingat_log_pembayaran_id_pembayaran_id_pembayaran_fk" FOREIGN KEY ("pembayaran_id") REFERENCES "public"."pembayaran"("id_pembayaran") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengingat_log" ADD CONSTRAINT "pengingat_log_dikirim_oleh_pengguna_id_pengguna_fk" FOREIGN KEY ("dikirim_oleh") REFERENCES "public"."pengguna"("id_pengguna") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "satu_sewa_aktif_per_unit" ON "masa_sewa" USING btree ("unit_id") WHERE "masa_sewa"."status" = 'aktif';