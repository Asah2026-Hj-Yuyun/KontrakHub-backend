// Isi nomor dummy saja; tidak mengubah nomor yang sudah terisi.
require('dotenv').config()
const { Client } = require('pg')
async function main () {
  const u = new URL(process.env.DATABASE_URL)
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || !['localhost','127.0.0.1'].includes(u.hostname) || u.pathname !== '/kontrakhub_adisya') throw new Error('Hanya untuk database demo lokal kontrakhub_adisya')
  const c = new Client({connectionString:process.env.DATABASE_URL})
  try {
    await c.connect()
    await c.query('BEGIN')
    for(let i=1;i<=6;i++) {
      const suffix=String(i).padStart(2,'0')
      await c.query("UPDATE penyewa SET nomor_hp=$1 WHERE kode_penyewa=$2 AND nama=$3 AND (nomor_hp IS NULL OR btrim(nomor_hp)='')", [`+62 0000 0000 ${suffix}`, `PNY-${suffix}`, `Penyewa Demo ${i}`])
    }
    const r=await c.query("SELECT kode_penyewa,nama,nomor_hp FROM penyewa WHERE kode_penyewa IN ('PNY-01','PNY-02','PNY-03','PNY-04','PNY-05','PNY-06') AND nama ~ '^Penyewa Demo [1-6]$' ORDER BY kode_penyewa")
    await c.query('COMMIT')
    console.log('Nomor dummy siap. Nomor yang sudah terisi tidak diubah.')
    console.table(r.rows.map(x=>({...x,nomor_hp: /^\+62 0000 0000 0[1-6]$/.test(x.nomor_hp||'')?x.nomor_hp:x.nomor_hp?'[sudah terisi]':'[kosong]'})))
  } catch(e) { await c.query('ROLLBACK').catch(()=>{}); throw e } finally { await c.end() }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
