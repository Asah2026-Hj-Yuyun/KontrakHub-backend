async function panggilAiChat(pesan, penyewaId) {
  const urlDasar = process.env.AI_SERVICE_URL;
  if (!urlDasar) {
    return null;
  }
  try {
    const pengendali = new AbortController();
    const batasWaktu = setTimeout(() => pengendali.abort(), 90000);
    const respon = await fetch(urlDasar + "/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({ pesan: pesan, penyewa_id: penyewaId ?? null }),
      signal: pengendali.signal,
    });
    clearTimeout(batasWaktu);
    if (!respon.ok) {
      throw new Error("AI Service membalas " + respon.status);
    }
    return await respon.json();
  } catch (err) {
    console.error("Panggilan AI /chat gagal:", err.message);
    return null;
  }
}

module.exports = { panggilAiChat };
