const test=require('node:test');const assert=require('node:assert/strict');const l=require('../src/services/monitoring.logic')
test('tanggal tidak valid ditolak dan Februari dibatasi',()=>{assert.equal(l.tanggalValid('2026-02-30'),false);assert.equal(l.jatuhTempo('2026-02',31),'2026-02-28');assert.equal(l.jatuhTempo('2028-02',31),'2028-02-29');assert.throws(()=>l.jatuhTempo('2026-13',1))})
test('tanggal acuan WIB',()=>assert.equal(l.hariIni(new Date('2026-12-05T18:00:00Z')),'2026-12-06'))
test('status lunas, belum lunas, terlambat',()=>{assert.equal(l.statusBayar({jatuh_tempo:'2026-12-05'},'2026-12-06'),'terlambat');assert.equal(l.statusBayar({jatuh_tempo:'2026-12-06'},'2026-12-06'),'belum_lunas');assert.equal(l.statusBayar({tanggal_bayar:'2026-12-06'},'2026-12-06'),'lunas')})
test('reminder H-7 inklusif, H-8 dan lunas dikecualikan, overdue tetap muncul',()=>{const data=[['2026-12-13',null],['2026-12-14',null],['2026-12-05',null],['2026-12-07','2026-12-06']].map(([jatuh_tempo,tanggal_bayar],i)=>({id_pembayaran:i+1,jatuh_tempo,tanggal_bayar}));assert.deepEqual(l.reminder(data,[],'2026-12-06').map(x=>x.id),[3,1])})
test('masa sewa habis tidak mengubah status hunian',()=>{const result=l.ringkasan([{status:'terisi',perlu_konfirmasi:true}],[],[{status:'aktif',tanggal_selesai:'2026-12-05'}],'2026-12-06','2026-12');assert.equal(result.unit_terisi,1);assert.equal(result.perlu_konfirmasi,1);assert.equal(result.masa_sewa_mendekati_akhir,1)})
test('agregasi pembayaran hanya periode terpilih',()=>{const t=[{periode:'2026-12',nominal:700000,tanggal_bayar:null,jatuh_tempo:'2026-12-10'},{periode:'2026-12',nominal:850000,tanggal_bayar:'2026-12-06'},{periode:'2026-11',nominal:500000}];const r=l.ringkasan([],t,[],'2026-12-06','2026-12');assert.equal(r.total_tagihan,1550000);assert.equal(r.total_lunas,850000);assert.equal(r.total_belum_lunas,700000)})
test('WhatsApp preview dan normalisasi; nomor kosong tidak menghasilkan link',()=>{const r=l.whatsapp({jenis:'pembayaran',nama:'Demo',kode_unit:'KTR-02',nominal:700000,tanggal:'2026-12-10',nomor_hp:'0812-3456-7890'});assert.ok(r.url.startsWith('https://wa.me/6281234567890?text='));assert.equal(decodeURIComponent(r.url.split('text=')[1]),r.pesan);assert.equal(l.whatsapp({jenis:'kondisi-unit',kode_unit:'KTR-02'}).url,null)})

const contohTagihanWA={jenis:'pembayaran',nama:'Penyewa Demo 3',kode_unit:'KTR-03',periode:'2026-12',nominal:700000,tanggal:'2026-12-08',nomor_hp:'0812-3456-7890'}
test('WA tagihan ringkas, periode Indonesia, URL sesuai pesan',()=>{const r=l.whatsapp(contohTagihanWA,'2026-12-06');for(const t of ['Admin KontrakHub','Kontrakan Hj. Yuyun','Penyewa Demo 3','KTR-03','Desember 2026','Rp700.000','Status: Belum lunas','bukti pembayaran'])assert.ok(r.pesan.includes(t),t);assert.equal(new URL(r.url).searchParams.get('text'),r.pesan);assert.equal(new URL(r.url).pathname,'/6281234567890')})
test('WA tagihan jatuh tempo hari ini',()=>{const r=l.whatsapp(contohTagihanWA,'2026-12-08');assert.ok(r.pesan.includes('jatuh tempo hari ini'));assert.ok(r.pesan.includes('Status: Belum lunas'))})
test('WA tagihan terlambat menggunakan pesan tindak lanjut',()=>{const r=l.whatsapp(contohTagihanWA,'2026-12-10');assert.ok(r.pesan.includes('Status: Terlambat (belum lunas)'));assert.ok(r.pesan.includes('melewati tanggal jatuh tempo (2 hari)'));assert.ok(r.pesan.includes('segera melakukan pembayaran'));assert.ok(!r.pesan.includes('akan jatuh tempo'))})
test('WA tanpa nomor tidak membuka chat, tanpa periode tidak mengarang, jenis lain tetap',()=>{const r=l.whatsapp({...contohTagihanWA,nomor_hp:'',periode:undefined},'2026-12-06');assert.equal(r.url,null);assert.ok(!r.pesan.includes('Periode sewa:'));assert.equal(l.whatsapp({jenis:'masa-sewa',nama:'Demo',kode_unit:'KTR-03',tanggal:'2026-12-08'}).pesan,'Halo Demo, masa sewa KTR-03 berakhir 2026-12-08. Mohon konfirmasi perpanjangan atau pengosongan unit. Terima kasih.');assert.equal(l.whatsapp({jenis:'kondisi-unit',nama:'Demo',kode_unit:'KTR-03'}).pesan,'Halo Demo, mohon konfirmasi kondisi dan status hunian KTR-03. Terima kasih.')})

const dummyWA={...contohTagihanWA,nomor_hp:'+62 0000 0000 02'}
const envDemoWA={DATABASE_URL:'postgresql://localhost/kontrakhub_adisya',WA_ADMIN_PHONE:'081234567890',WA_DEMO_MODE:'true'}
test('WA dummy tidak menjadi tujuan langsung tanpa mode demo',()=>{const r=l.whatsapp(dummyWA,'2026-12-06',{});assert.equal(r.url,null);assert.equal(r.nomor_dummy,true)})
test('WA dummy dialihkan ke kontak admin hanya untuk demo lokal',()=>{const r=l.whatsapp(dummyWA,'2026-12-06',envDemoWA);assert.equal(r.mode_demo,true);assert.equal(r.nomor_tujuan,'+6281234567890');assert.equal(new URL(r.url).pathname,'/6281234567890');assert.equal(new URL(r.url).searchParams.get('text'),r.pesan);assert.ok(r.pesan.includes('BUKAN TAGIHAN NYATA'));assert.ok(r.pesan.includes('Admin 1: 0812-3456-7890'))})
test('WA mode demo tidak aktif pada database lain atau tanpa persetujuan mode',()=>{for(const env of [{...envDemoWA,WA_DEMO_MODE:'false'},{...envDemoWA,DATABASE_URL:'postgresql://remote.example/kontrakhub_adisya'},{...envDemoWA,DATABASE_URL:'postgresql://localhost/produksi'}])assert.equal(l.whatsapp(dummyWA,'2026-12-06',env).url,null)})
test('WA nomor penyewa nyata tetap menjadi tujuan walau mode demo aktif',()=>{const r=l.whatsapp({...dummyWA,nomor_hp:'081234567891'},'2026-12-06',envDemoWA);assert.equal(r.mode_demo,false);assert.equal(new URL(r.url).pathname,'/6281234567891');assert.ok(r.pesan.includes('BUKAN TAGIHAN NYATA'))})

test('WA dua kontak admin ditampilkan tanpa mengubah tujuan penyewa',()=>{const r=l.whatsapp(contohTagihanWA,'2026-12-06',{...envDemoWA,WA_ADMIN_PHONE_ALT:'089123456789'});assert.ok(r.pesan.endsWith('\n\nKontak admin:\nAdmin 1: 0812-3456-7890\nAdmin 2: 0891-2345-6789'));assert.equal(new URL(r.url).pathname,'/6281234567890');assert.equal(new URL(r.url).searchParams.get('text'),r.pesan)})
test('WA nomor nyata di luar mode simulasi tidak mendapat label demo dan admin duplikat hanya sekali',()=>{const r=l.whatsapp(contohTagihanWA,'2026-12-06',{...envDemoWA,WA_DEMO_MODE:'false',WA_ADMIN_PHONE_ALT:'+6281234567890'});assert.ok(!r.pesan.includes('BUKAN TAGIHAN NYATA'));assert.equal(r.pesan.split('\n\nKontak admin:\nAdmin 1: ')[1],'0812-3456-7890')})


test('WA kontak admin beda panjang tetap terpisah dan tujuan penyewa tetap benar',()=>{
  const r=l.whatsapp({...contohTagihanWA,nomor_hp:'081111111111'},'2026-12-06',{...envDemoWA,WA_ADMIN_PHONE_ALT:'08912345678'})
  assert.ok(r.pesan.endsWith('\n\nKontak admin:\nAdmin 1: 0812-3456-7890\nAdmin 2: 0891-2345-678'))
  assert.equal(new URL(r.url).pathname,'/6281111111111')
  assert.equal(new URL(r.url).searchParams.get('text'),r.pesan)
})
test('WA tanpa admin valid tidak menambahkan baris kontak kosong',()=>{
  const r=l.whatsapp(contohTagihanWA,'2026-12-06',{WA_ADMIN_PHONE:'invalid'})
  assert.ok(r.pesan.endsWith('Kontrakan Hj. Yuyun'))
  assert.ok(!r.pesan.includes('Admin 1:'))
})


test('WA template ringkas mempertahankan paragraf dan dua nomor terpisah',()=>{
  const row={...contohTagihanWA,nama:'Penyewa Demo 1',kode_unit:'KTR-01',nominal:850000}
  const r=l.whatsapp(row,'2026-12-06',{WA_ADMIN_PHONE:'081234567890',WA_ADMIN_PHONE_ALT:'08912345678'})
  assert.equal(r.pesan, [
    '*PENGINGAT PEMBAYARAN SEWA KONTRAKAN*', '', 'Halo, Bapak/Ibu Penyewa Demo 1. 👋', '',
    'Kami dari Admin KontrakHub – Kontrakan Hj. Yuyun ingin mengingatkan bahwa pembayaran sewa kontrakan Bapak/Ibu masih tercatat belum lunas.', '',
    '• Nama penyewa: Penyewa Demo 1','• Kode unit: KTR-01','• Periode sewa: Desember 2026','• Total tagihan: Rp850.000','• Status: Belum lunas','',
    'Apabila pembayaran sudah dilakukan, mohon mengirimkan konfirmasi atau bukti pembayaran melalui WhatsApp ini.','',
    'Terima kasih atas perhatian dan kerja sama Bapak/Ibu. 🙏','','Salam hangat,','*Admin KontrakHub*','Kontrakan Hj. Yuyun','','Kontak admin:','Admin 1: 0812-3456-7890','Admin 2: 0891-2345-678'
  ].join('\n'))
  assert.equal(new URL(r.url).searchParams.get('text'),r.pesan)
})
