const express = require("express");
const { gagal } = require("../utils/respon");

const router = express.Router();

const daftarKeluhan = [];
let idBerikutnya = 1;

const KATEGORI_VALID = [
  "air",
  "kebocoran",
  "listrik",
  "respon_perbaikan",
  "tidak_jelas",
];
const STATUS_VALID = ["baru", "diproses", "selesai"];
const URGENSI_VALID = ["rendah", "sedang", "tinggi", "mendesak"];

function buatJudul(pesan) {
  const teks = pesan.trim().slice(0, 150);
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}

function simpanKeluhan(isi) {
  if (isi.wamid) {
    const sudahAda = daftarKeluhan.find((k) => k.wamid === isi.wamid);
    if (sudahAda) {
      return { keluhan: sudahAda, duplikat: true };
    }
  }
  const keluhanBaru = {
    id_keluhan: idBerikutnya,
    unit_id: isi.unit_id ?? null,
    penyewa_id: isi.penyewa_id ?? null,
    judul: isi.judul || buatJudul(isi.pesan),
    deskripsi: isi.deskripsi || isi.pesan,
    kategori: isi.kategori,
    confidence: isi.confidence ?? null,
    tingkat_urgensi: isi.tingkat_urgensi ?? null,
    status: "baru",
    tanggung_jawab: null,
    dilaporkan_pada: new Date().toISOString(),
    selesai_pada: null,
    catatan: null,
    wa_number: isi.wa_number ?? null,
    wamid: isi.wamid ?? null,
  };
  idBerikutnya = idBerikutnya + 1;
  daftarKeluhan.push(keluhanBaru);
  return { keluhan: keluhanBaru, duplikat: false };
}

function tampilKeluhan(k) {
  return {
    id_keluhan: k.id_keluhan,
    unit_id: k.unit_id,
    penyewa_id: k.penyewa_id,
    judul: k.judul,
    deskripsi: k.deskripsi,
    kategori: k.kategori,
    confidence: k.confidence,
    tingkat_urgensi: k.tingkat_urgensi,
    status: k.status,
    tanggung_jawab: k.tanggung_jawab,
    dilaporkan_pada: k.dilaporkan_pada,
    selesai_pada: k.selesai_pada,
    catatan: k.catatan,
  };
}

router.post("/", (req, res) => {
  const isi = req.body;
  if (!isi.pesan || !isi.kategori) {
    return gagal(res, 400, "Field pesan dan kategori wajib diisi");
  }
  if (!KATEGORI_VALID.includes(isi.kategori)) {
    return gagal(
      res,
      400,
      "Kategori harus salah satu dari: " + KATEGORI_VALID.join(", "),
    );
  }
  if (isi.tingkat_urgensi && !URGENSI_VALID.includes(isi.tingkat_urgensi)) {
    return gagal(res, 400, "Urgensi harus rendah, sedang, atau tinggi");
  }
  const hasil = simpanKeluhan(isi);
  return res.status(hasil.duplikat ? 200 : 201).json({
    sukses: true,
    pesan: hasil.duplikat
      ? "Keluhan sudah pernah disimpan"
      : "Keluhan disimpan",
    data: tampilKeluhan(hasil.keluhan),
  });
});

router.get("/", (req, res) => {
  let hasil = daftarKeluhan;
  if (req.query.kategori) {
    hasil = hasil.filter((k) => k.kategori === req.query.kategori);
  }
  if (req.query.status) {
    hasil = hasil.filter((k) => k.status === req.query.status);
  }
  if (req.query.periode) {
    hasil = hasil.filter((k) =>
      k.dilaporkan_pada.startsWith(req.query.periode),
    );
  }
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Number(req.query.limit) || 20);
  const total = hasil.length;
  const mulai = (page - 1) * limit;
  const halamanIni = hasil.slice(mulai, mulai + limit);
  return res.status(200).json({
    sukses: true,
    pesan: "Berhasil",
    data: halamanIni.map(tampilKeluhan),
    meta: { page: page, limit: limit, total: total },
  });
});

router.get("/rekap", (req, res) => {
  let hasil = daftarKeluhan;
  if (req.query.periode) {
    hasil = hasil.filter((k) =>
      k.dilaporkan_pada.startsWith(req.query.periode),
    );
  }
  const perKategori = {};
  const perStatus = {};
  for (const k of hasil) {
    perKategori[k.kategori] = (perKategori[k.kategori] || 0) + 1;
    perStatus[k.status] = (perStatus[k.status] || 0) + 1;
  }
  const aktifMendesak = hasil.filter(
    (k) =>
      (k.tingkat_urgensi === "tinggi" || k.tingkat_urgensi === "mendesak") &&
      k.status !== "selesai",
  );
  return res.status(200).json({
    sukses: true,
    pesan: "Berhasil",
    data: {
      periode: req.query.periode || null,
      total: hasil.length,
      per_kategori: Object.entries(perKategori).map(([kategori, jumlah]) => ({
        kategori,
        jumlah,
      })),
      per_status: Object.entries(perStatus).map(([status, jumlah]) => ({
        status,
        jumlah,
      })),
      aktif_mendesak: aktifMendesak.map(tampilKeluhan),
    },
  });
});

router.patch("/:id", (req, res) => {
  const data = daftarKeluhan.find(
    (k) => k.id_keluhan === Number(req.params.id),
  );
  if (!data) {
    return gagal(res, 404, "Keluhan tidak ditemukan");
  }
  const { status, tingkat_urgensi, tanggung_jawab, catatan } = req.body;
  const statusBaru = status === "ditangani" ? "diproses" : status;
  if (statusBaru && !STATUS_VALID.includes(statusBaru)) {
    return gagal(res, 400, "Status harus baru, diproses, atau selesai");
  }
  if (tingkat_urgensi && !URGENSI_VALID.includes(tingkat_urgensi)) {
    return gagal(res, 400, "Urgensi harus rendah, sedang, atau tinggi");
  }
  if (tanggung_jawab && !["pemilik", "penyewa"].includes(tanggung_jawab)) {
    return gagal(res, 400, "Tanggung jawab harus pemilik atau penyewa");
  }
  if (statusBaru) {
    data.status = statusBaru;
    if (statusBaru === "selesai") {
      data.selesai_pada = new Date().toISOString();
    }
  }
  if (tingkat_urgensi) {
    data.tingkat_urgensi = tingkat_urgensi;
  }
  if (tanggung_jawab) {
    data.tanggung_jawab = tanggung_jawab;
  }
  if (catatan !== undefined) {
    data.catatan = catatan;
  }
  return res.status(200).json({
    sukses: true,
    pesan: "Berhasil",
    data: tampilKeluhan(data),
  });
});

module.exports = router;
module.exports.simpanKeluhan = simpanKeluhan;
module.exports.tampilKeluhan = tampilKeluhan;
