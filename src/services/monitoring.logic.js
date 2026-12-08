// Fungsi murni: tidak mengakses database, mudah diuji dengan node:test.
const DAY = 86400000
function error (message, status = 400) { return Object.assign(new Error(message), { status }) }
function tanggalValid (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === value && value >= '1900-01-01'
}
function hariIni (now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = type => parts.find(p => p.type === type).value
  return `${get('year')}-${get('month')}-${get('day')}`
}
function selisihHari (target, today) {
  if (!tanggalValid(target) || !tanggalValid(today)) throw error('Tanggal tidak valid')
  return (Date.parse(target) - Date.parse(today)) / DAY
}
function periodeValid (periode) { return typeof periode === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(periode) && periode >= '1900-01' }
function jatuhTempo (periode, hari) {
  if (!periodeValid(periode) || !Number.isInteger(hari) || hari < 1 || hari > 31) throw error('Periode atau hari jatuh tempo tidak valid')
  const [y, m] = periode.split('-').map(Number)
  return `${periode}-${String(Math.min(hari, new Date(Date.UTC(y, m, 0)).getUTCDate())).padStart(2, '0')}`
}
function statusBayar (tagihan, today) {
  if (tagihan.tanggal_bayar) return 'lunas'
  return selisihHari(tagihan.jatuh_tempo, today) < 0 ? 'terlambat' : 'belum_lunas'
}
function reminder (tagihan, sewa, today) {
  const payment = tagihan.filter(t => !t.tanggal_bayar && selisihHari(t.jatuh_tempo, today) <= 7).map(t => ({ jenis: 'pembayaran', id: t.id_pembayaran, kode_unit: t.kode_unit, nama: t.nama, tanggal: t.jatuh_tempo, sisa_hari: selisihHari(t.jatuh_tempo, today), nominal: t.nominal, nomor_hp: t.nomor_hp }))
  const lease = sewa.filter(s => s.status === 'aktif' && s.tanggal_selesai && selisihHari(s.tanggal_selesai, today) <= 7).map(s => ({ jenis: 'masa-sewa', id: s.id_masa_sewa, kode_unit: s.kode_unit, nama: s.nama, tanggal: s.tanggal_selesai, sisa_hari: selisihHari(s.tanggal_selesai, today), nomor_hp: s.nomor_hp }))
  return [...payment, ...lease].sort((a,b) => a.sisa_hari - b.sisa_hari)
}
function pesanTagihan (row, today) {
  const nama = row.nama || 'Penyewa'
  const sisa = selisihHari(row.tanggal, today)
  const periode = periodeValid(row.periode)
    ? new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(row.periode + '-01T00:00:00Z'))
    : null
  const status = sisa < 0 ? 'Terlambat (belum lunas)' : 'Belum lunas'
  const pengantar = sisa < 0
    ? `telah melewati tanggal jatuh tempo (${Math.abs(sisa)} hari) dan masih tercatat belum lunas.`
    : sisa === 0 ? 'jatuh tempo hari ini dan masih tercatat belum lunas.'
      : 'masih tercatat belum lunas.'
  const tindakLanjut = 'Mohon kesediaan Bapak/Ibu untuk segera melakukan pembayaran sesuai nominal tagihan tersebut.'
  return [
    '*PENGINGAT PEMBAYARAN SEWA KONTRAKAN*',
    '',
    `Halo, Bapak/Ibu ${nama}. 👋`,
    '',
    `Kami dari Admin KontrakHub – Kontrakan Hj. Yuyun ingin mengingatkan bahwa pembayaran sewa kontrakan Bapak/Ibu ${pengantar}`,
    '',
    `• Nama penyewa: ${nama}`,
    `• Kode unit: ${row.kode_unit}`,
    ...(periode ? [`• Periode sewa: ${periode}`] : []),
    `• Total tagihan: Rp${Number(row.nominal).toLocaleString('id-ID')}`,
    `• Status: ${status}`,
    '',
    ...(sisa < 0 ? [tindakLanjut, ''] : []),
    'Apabila pembayaran sudah dilakukan, mohon mengirimkan konfirmasi atau bukti pembayaran melalui WhatsApp ini.',
    '',
    'Terima kasih atas perhatian dan kerja sama Bapak/Ibu. 🙏',
    '',
    'Salam hangat,',
    '*Admin KontrakHub*',
    'Kontrakan Hj. Yuyun'
  ].join('\n')
}
function nomorWhatsApp (value) {
  let nomor = String(value || '').replace(/[\s()+-]/g, '')
  if (nomor.startsWith('0')) nomor = '62' + nomor.slice(1)
  return /^628\d{7,12}$/.test(nomor) ? nomor : null
}
function databaseDemoLokal (env) {
  try {
    const u = new URL(env.DATABASE_URL)
    return ['postgresql:', 'postgres:'].includes(u.protocol) && ['localhost', '127.0.0.1'].includes(u.hostname) && u.pathname === '/kontrakhub_adisya'
  } catch { return false }
}
function whatsapp (row, today = hariIni(), env = process.env) {
  const nomor = nomorWhatsApp(row.nomor_hp)
  const dummy = /^\+62 0000 0000 0[1-6]$/.test(String(row.nomor_hp || ''))
  const admin = nomorWhatsApp(env.WA_ADMIN_PHONE)
  const adminAlt = nomorWhatsApp(env.WA_ADMIN_PHONE_ALT)
  const nama = row.nama || 'Penyewa'
  let pesan = row.jenis === 'pembayaran'
    ? pesanTagihan(row, today)
    : row.jenis === 'kondisi-unit'
      ? `Halo ${nama}, mohon konfirmasi kondisi dan status hunian ${row.kode_unit}. Terima kasih.`
      : `Halo ${nama}, masa sewa ${row.kode_unit} berakhir ${row.tanggal}. Mohon konfirmasi perpanjangan atau pengosongan unit. Terima kasih.`
  const kontakAdmin = [...new Set([admin, adminAlt].filter(Boolean))]
  if (kontakAdmin.length && row.jenis === 'pembayaran') {
    const barisKontak = kontakAdmin.map((n, i) => {
      const lokal = '0' + n.slice(2)
      const format = [lokal.slice(0, 4), lokal.slice(4, 8), lokal.slice(8)].filter(Boolean).join('-')
      return `Admin ${i + 1}: ${format}`
    })
    pesan += '\n\nKontak admin:\n' + barisKontak.join('\n')
  }
  // Dummy bukan nomor telepon nyata. Alihkan hanya ke akun uji yang dipilih,
  // dan hanya pada database demo lokal dengan mode simulasi eksplisit.
  const simulasi = env.WA_DEMO_MODE === 'true' && databaseDemoLokal(env)
  const modeDemo = dummy && simulasi && !!admin
  const tujuan = dummy ? (modeDemo ? admin : null) : nomor
  if (simulasi) pesan = '*SIMULASI KONTRAKHUB — BUKAN TAGIHAN NYATA*\n\n' + pesan
  return { pesan, url: tujuan ? `https://wa.me/${tujuan}?text=${encodeURIComponent(pesan)}` : null, mode_demo: !!modeDemo, nomor_dummy: dummy, nomor_tujuan: tujuan ? `+${tujuan}` : null }
}
function ringkasan (units, tagihan, sewa, today, periode) {
  const bulan = tagihan.filter(t => t.periode === periode)
  const total = bulan.reduce((n,t) => n + t.nominal, 0)
  const lunas = bulan.filter(t => t.tanggal_bayar).reduce((n,t) => n+t.nominal,0)
  return { periode, total_unit: units.length, unit_terisi: units.filter(u => u.status === 'terisi').length, unit_kosong: units.filter(u => u.status === 'kosong').length,
    perlu_konfirmasi: units.filter(u => u.perlu_konfirmasi).length, masa_sewa_mendekati_akhir: sewa.filter(s => s.status === 'aktif' && s.tanggal_selesai && selisihHari(s.tanggal_selesai,today) <= 7).length,
    total_tagihan: total, total_lunas: lunas, total_belum_lunas: total-lunas, total_terlambat: bulan.filter(t => statusBayar(t,today)==='terlambat').reduce((n,t)=>n+t.nominal,0) }
}
module.exports = { error, tanggalValid, hariIni, selisihHari, periodeValid, jatuhTempo, statusBayar, reminder, whatsapp, ringkasan }
