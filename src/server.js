require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ok, gagal } = require("./utils/respon");
const authRoutes = require("./routes/auth");
const unitRoutes = require("./routes/unit");
const penyewaRoutes = require("./routes/penyewa");
const masaSewaRoutes = require("./routes/masaSewa");
const monitoringRoutes = require("./routes/monitoring");
const pembayaranRoutes = require("./routes/pembayaran");
const keluhanRoutes = require("./routes/keluhan");
const whatsappWebhookRoutes = require("./routes/whatsappWebhook");

const app = express();
app.use(cors());
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.get("/health", (req, res) => ok(res, { status: "ok" }));
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/unit", unitRoutes);
app.use("/api/v1/penyewa", penyewaRoutes);
app.use("/api/v1/masa-sewa", masaSewaRoutes);
app.use("/api/v1/pembayaran", pembayaranRoutes);
app.use("/api/v1", monitoringRoutes);
app.use("/api/v1", require("./routes/asisten"));
app.use("/api/v1/whatsapp/webhook", whatsappWebhookRoutes);
app.use("/api/v1/keluhan", keluhanRoutes);
app.use((req, res) => gagal(res, 404, "Endpoint tidak ditemukan"));

app.use((err, req, res, next) => {
  const kode = err.cause?.code || err.code;

  if (err.status) {
    return gagal(res, err.status, err.message);
  }

  if (kode === "23505") {
    return gagal(res, 409, "Data duplikat , sudah ada sebelumnya");
  }
  if (kode === "23503") {
    return gagal(res, 400, "Data yang dirujuk tidak ditemukan");
  }
  if (kode === "23514") {
    return gagal(res, 400, "Data tidak memenuhi aturan CHECK");
  }
  console.error(err);
  return gagal(res, 500, "Terjadi kesalahan di server");
});

const port = process.env.PORT || 4000;
if (require.main === module) {
  app.listen(port, "127.0.0.1", () => {
    console.log("Server jalan di http://127.0.0.1:" + port);
  });
}

module.exports = app;
