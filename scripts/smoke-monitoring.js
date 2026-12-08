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
 const d=(await req('/api/v1/dashboard',{headers})).body.data;assert.equal(d.total_unit,10);assert.equal(d.total_tagihan,d.total_lunas+d.total_belum_lunas)
 console.log('PASS: health, login, 401, 6 GET endpoint, agregasi dashboard')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
