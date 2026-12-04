CREATE TABLE "masa_sewa" (
	"id_masa_sewa" serial PRIMARY KEY NOT NULL,
	"penyewa_id" integer NOT NULL,
	"unit_id" integer NOT NULL,
	"tanggal_mulai" date NOT NULL,
	"tanggal_selesai" date,
	"hari_jatuh_tempo" integer NOT NULL,
	"status" varchar(20) DEFAULT 'aktif' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "masa_sewa" ADD CONSTRAINT "masa_sewa_penyewa_id_penyewa_id_penyewa_fk" FOREIGN KEY ("penyewa_id") REFERENCES "public"."penyewa"("id_penyewa") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "masa_sewa" ADD CONSTRAINT "masa_sewa_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;