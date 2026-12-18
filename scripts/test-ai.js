require('dotenv').config()
const assert = require('node:assert/strict')
const base='http://127.0.0.1:4000/api/v1'
async function post(path,body,token=''){
  const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})
  return [r.status,await r.json()]
}
async function run(){
  const [,login]=await post('/auth/login',{email:'demo@kontrakhub.local',password:process.env.DEMO_PASSWORD})
  assert(login.data?.token,'Periksa DEMO_PASSWORD dan akun demo.')
  const token=login.data.token
  const {data}=await (await fetch(base+'/dashboard',{headers:{authorization:'Bearer '+token}})).json()
  assert.equal((await post('/assistant',{pesan:'tes'}))[0],401)
  assert.equal((await post('/assistant',{pesan:' '},token))[0],400)
  for(const [pesan,expected] of [['Masih ada unit kosong?','cek_unit'],['Aya kontrakan kosong?','cek_unit'],['Air di Unit-01 pareum, punten dicek ya','keluhan'],['Cuaca hari ini?','lainnya'],['Fasilitas unit 2 apa saja?','tanya_fasilitas']]){
    const [status,r]=await post('/assistant',{pesan},token)
    assert.equal(status,200,r.pesan)
    assert.equal(r.data.intent,expected)
    if(expected==='cek_unit')assert.ok(r.data.jawaban.startsWith(data.unit_kosong+' dari '+data.total_unit+' unit')||data.total_unit===0)
    console.log(expected,r.data.jawaban)
  }
  console.log('OK — akses, input, 5 pertanyaan dan kesesuaian dashboard')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
