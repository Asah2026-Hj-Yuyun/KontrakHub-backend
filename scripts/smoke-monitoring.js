// Read-only smoke test against local seeded database. Does not mutate demo data.
require('dotenv').config()
const assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(process.env.PORT||4000)
async function req(path,opts={}){const r=await fetch(base+path,opts);return {status:r.status,body:await r.json()}}
async function main(){
 const health=await req('/health');assert.equal(health.status,200)
 assert.equal((await req('/api/v1/dashboard')).status,401)
 const login=await req('/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'demo@kontrakhub.local',password:process.env.DEMO_PASSWORD})});assert.equal(login.status,200);assert.ok(login.body.data.token)
 const headers={Authorization:'Bearer '+login.body.data.token}
 for(const path of ['/unit','/penyewa','/masa-sewa','/pembayaran','/reminder','/dashboard']){const r=await req('/api/v1'+path,{headers});assert.equal(r.status,200,path);assert.equal(r.body.sukses,true);console.log('OK',path)}
 const d=(await req('/api/v1/dashboard',{headers})).body.data;assert.equal(d.total_unit,d.units.length);assert.equal(d.total_unit,d.unit_terisi+d.unit_kosong);assert.equal(d.total_tagihan,d.total_lunas+d.total_belum_lunas)
 const raw=await req('/api/v1/pembayaran',{headers});const crud=await req('/api/v1/pembayaran?format=crud',{headers});assert.equal(raw.status,200);assert.equal(crud.status,200);assert.ok(Array.isArray(raw.body.data));assert.ok(Array.isArray(crud.body.data));assert.equal(raw.body.data.length,crud.body.data.length);for(const t of raw.body.data){const c=crud.body.data.find(x=>x.idPembayaran===t.id_pembayaran);assert.ok(c);assert.equal(c.periode,t.periode);assert.equal(c.nominal,t.nominal);assert.equal(c.status,t.tanggal_bayar?'lunas':'belum_bayar');const detail=await req('/api/v1/pembayaran/'+t.id_pembayaran,{headers});assert.equal(detail.status,200);assert.equal(detail.body.data.idPembayaran,t.id_pembayaran)}
 console.log('PASS: health, login, 401, 6 GET endpoint, agregasi dashboard, CRUD read')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
