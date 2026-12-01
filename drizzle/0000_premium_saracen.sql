
--> statement-breakpoint

--> statement-breakpoint
CREATE TABLE "penyewa" (
	"id_penyewa" serial PRIMARY KEY NOT NULL,
	"kode_penyewa" varchar(10),
	"unit_id" integer NOT NULL,
	"nama" varchar(100),
	"nomor_hp" varchar(20),
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "penyewa_kode_penyewa_unique" UNIQUE("kode_penyewa")
);
--> statement-breakpoint
ALTER TABLE "penyewa" ADD CONSTRAINT "penyewa_unit_id_unit_id_unit_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."unit"("id_unit") ON DELETE no action ON UPDATE no action;