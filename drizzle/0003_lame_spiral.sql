CREATE TABLE "pembayaran" (
	"id_pembayaran" serial PRIMARY KEY NOT NULL,
	"masa_sewa_id" integer NOT NULL,
	"periode" varchar(7) NOT NULL,
	"jumlah" integer NOT NULL,
	"metode" varchar(20) NOT NULL,
	"tanggal_bayar" date NOT NULL,
	"status" varchar(20) NOT NULL,
	"diverifikasi_oleh" integer,
	"dibuat_pada" timestamp DEFAULT now(),
	"diperbarui_pada" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_masa_sewa_id_masa_sewa_id_masa_sewa_fk" FOREIGN KEY ("masa_sewa_id") REFERENCES "public"."masa_sewa"("id_masa_sewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_diverifikasi_oleh_pengguna_id_pengguna_fk" FOREIGN KEY ("diverifikasi_oleh") REFERENCES "public"."pengguna"("id_pengguna") ON DELETE no action ON UPDATE no action;