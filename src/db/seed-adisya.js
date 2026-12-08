// Hanya untuk database demo kosong, tidak melakukan TRUNCATE.
require('dotenv').config()
const bcrypt=require('bcryptjs')
const {pool}=require('./index')
const {hariIni,jatuhTempo}=require('../services/monitoring.logic')
async function main(){
  const url=new URL(process.env.DATABASE_URL)
  if (!['localhost','127.0.0.1'].includes(url.hostname) || url.pathname!=='/kontrakhub_adisya') throw new Error('Seed hanya untuk database lokal kontrakhub_adisya')
  const password=process.env.DEMO_PASSWORD
  if (!password || password.length<12) throw new Error('Isi DEMO_PASSWORD minimal 12 karakter')
  const c=await pool.connect()
  try {
    await c.query('BEGIN')
    await c.query('LOCK TABLE pengguna, unit, penyewa, masa_sewa, pembayaran, kondisi_unit IN ACCESS EXCLUSIVE MODE')
    const result=await c.query('SELECT EXISTS(SELECT 1 FROM pengguna UNION ALL SELECT 1 FROM unit UNION ALL SELECT 1 FROM penyewa UNION ALL SELECT 1 FROM masa_sewa UNION ALL SELECT 1 FROM pembayaran UNION ALL SELECT 1 FROM kondisi_unit) AS isi')
    if(result.rows[0].isi) throw new Error('Database tidak kosong. Seed dibatalkan tanpa menghapus data.')
    await c.query('INSERT INTO pengguna(email,hash_password,peran) VALUES($1,$2,$3)',['demo@kontrakhub.local',await bcrypt.hash(password,10),'pemilik'])
    const today=hariIni(), periode=today.slice(0,7), day=Number(today.slice(-2))
    const harga=[850000,700000,700000,700000,600000,600000,600000,600000,600000,600000]
    for(let i=0;i<10;i++){
      const kode='KTR-'+String(i+1).padStart(2,'0')
      const u=(await c.query('INSERT INTO unit(kode_unit,harga_per_bulan,status) VALUES($1,$2,$3) RETURNING id_unit',[kode,harga[i],i<6?'terisi':'kosong'])).rows[0].id_unit
      if(i>=6) continue
      const p=(await c.query('INSERT INTO penyewa(kode_penyewa,unit_id,nama,nomor_hp) VALUES($1,$2,$3,NULL) RETURNING id_penyewa',['PNY-'+String(i+1).padStart(2,'0'),u,`Penyewa Demo ${i+1}`])).rows[0].id_penyewa
      const due=Math.min(day+i,31)
      const s=(await c.query('INSERT INTO masa_sewa(penyewa_id,unit_id,tanggal_mulai,tanggal_selesai,hari_jatuh_tempo) VALUES($1,$2,$3,$4,$5) RETURNING id_masa_sewa',[p,u,periode+'-01',jatuhTempo(periode,31),due])).rows[0].id_masa_sewa
      await c.query('INSERT INTO pembayaran(masa_sewa_id,periode,nominal,jatuh_tempo,tanggal_bayar,metode) VALUES($1,$2,$3,$4,$5,$6)',[s,periode,harga[i],jatuhTempo(periode,due),i===0||i===3?today:null,i===0||i===3?'tunai':null])
    }
    await c.query('COMMIT');console.log('Seed demo berhasil: 10 unit, 6 penyewa, 6 tagihan. Nomor WA kosong.')
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>pool.end())
