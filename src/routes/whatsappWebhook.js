const express = require("express");
const crypto = require("crypto");
const { panggilAiChat } = require("../utils/aiChat");
const { simpanKeluhan } = require("./keluhan");

const router = express.Router();

const penyewaDikenal = {
  6281200000001: 1,
  6281200000002: 2,
};

router.get("/", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const tantangan = req.query["hub.challenge"];
  if (mode === "subscribe" && token === process.env.WA_VERIFY_TOKEN) {
    return res.status(200).type("text/plain").send(tantangan);
  }
  return res.status(403).json({
    sukses: false,
    pesan: "Verifikasi webhook gagal",
    data: null,
  });
});

function tandaTanganValid(req) {
  const rahasia = process.env.WA_APP_SECRET;
  if (!rahasia) {
    return true;
  }
  const tandaTangan = req.get("X-Hub-Signature-256");
  if (!tandaTangan || !req.rawBody) {
    return false;
  }
  const hitungan =
    "sha256=" +
    crypto.createHmac("sha256", rahasia).update(req.rawBody).digest("hex");
  const a = Buffer.from(tandaTangan);
  const b = Buffer.from(hitungan);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function kirimBalasanWa(nomorTujuan, teks) {
  const token = process.env.WA_ACCESS_TOKEN;
  const phoneNumberId = process.env.WA_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    console.log("Balasan WA (simulasi, belum dikirim ke Meta): " + teks);
    return;
  }
  const respon = await fetch(
    "https://graph.facebook.com/v21.0/" + phoneNumberId + "/messages",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: nomorTujuan,
        type: "text",
        text: { body: teks },
      }),
    },
  );
  if (!respon.ok) {
    throw new Error("Kirim WA membalas " + respon.status);
  }
}

router.post("/", async (req, res) => {
  if (!tandaTanganValid(req)) {
    return res.status(403).json({
      sukses: false,
      pesan: "Tanda tangan webhook tidak valid",
      data: null,
    });
  }
  res.status(200).json({ sukses: true, pesan: "Diterima", data: null });
  try {
    const pesanMasuk = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!pesanMasuk || pesanMasuk.type !== "text") {
      return;
    }
    const penyewaId = penyewaDikenal[pesanMasuk.from] ?? null;
    const hasilAi = await panggilAiChat(pesanMasuk.text.body, penyewaId);
    if (!hasilAi) {
      console.log(
        "Webhook WA: AI Service tidak terjangkau, pesan tidak diproses",
      );
      return;
    }
    if (hasilAi.intent === "keluhan") {
      const hasil = simpanKeluhan({
        pesan: pesanMasuk.text.body,
        kategori: hasilAi.kategori_keluhan,
        confidence: hasilAi.kategori_confidence,
        wa_number: pesanMasuk.from,
        wamid: pesanMasuk.id,
        penyewa_id: penyewaId,
        unit_id: null,
        judul: null,
        deskripsi: null,
        tingkat_urgensi: null,
      });
      console.log(
        "Webhook WA: keluhan " +
          (hasil.duplikat ? "duplikat diabaikan" : "tersimpan") +
          " id " +
          hasil.keluhan.id_keluhan +
          " kategori " +
          hasil.keluhan.kategori,
      );
    }
    await kirimBalasanWa(pesanMasuk.from, hasilAi.jawaban);
  } catch (err) {
    console.error("Webhook WA gagal diproses:", err.message);
  }
});

module.exports = router;
