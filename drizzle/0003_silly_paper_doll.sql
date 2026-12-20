CREATE TABLE "pembayaran" (
	"id_pembayaran" serial PRIMARY KEY NOT NULL,
	"masa_sewa_id" integer NOT NULL,
	"periode" varchar(7) NOT NULL,
	"nominal" integer NOT NULL,
	"jatuh_tempo" date NOT NULL,
	"tanggal_bayar" date,
	"metode" varchar(10),
	"catatan" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pembayaran_sewa_periode_unik" UNIQUE("masa_sewa_id","periode"),
	CONSTRAINT "pembayaran_nominal_positif" CHECK ("pembayaran"."nominal" > 0),
	CONSTRAINT "pembayaran_metode_valid" CHECK (("pembayaran"."tanggal_bayar" is null and "pembayaran"."metode" is null) or ("pembayaran"."tanggal_bayar" is not null and "pembayaran"."metode" in ('tunai', 'transfer') and "pembayaran"."metode" is not null))
);
--> statement-breakpoint
CREATE TABLE "kondisi_unit" (
	"id_kondisi" serial PRIMARY KEY NOT NULL,
	"unit_id" integer NOT NULL,
	"kondisi" varchar(20) NOT NULL,
	"hunian" varchar(20) NOT NULL,
	"catatan" text,
	"pengguna_id" integer NOT NULL,
	"diperiksa_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kondisi_unit_kondisi_valid" CHECK ("kondisi_unit"."kondisi" in ('baik', 'perlu_perbaikan')),
	CONSTRAINT "kondisi_unit_hunian_valid" CHECK ("kondisi_unit"."hunian" in ('kosong', 'terisi'))
);
--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_masa_sewa_id_masa_sewa_id_masa_sewa_fk" FOREIGN KEY ("masa_sewa_id") REFERENCES "public"."masa_sewa"("id_masa_sewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kondisi_unit" ADD CONSTRAINT "kondisi_unit_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kondisi_unit" ADD CONSTRAINT "kondisi_unit_pengguna_id_pengguna_id_pengguna_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id_pengguna") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "masa_sewa_satu_aktif_per_unit" ON "masa_sewa" USING btree ("unit_id") WHERE "masa_sewa"."status" = 'aktif';