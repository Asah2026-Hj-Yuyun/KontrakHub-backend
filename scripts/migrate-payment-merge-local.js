// Manual, additive migration ONLY for the existing local Adisya demo database.
require('dotenv').config()
const { pool } = require('../src/db')
async function main () {
  const url = new URL(process.env.DATABASE_URL)
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || !['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/kontrakhub_adisya' || url.search) throw new Error('Hanya database lokal kontrakhub_adisya tanpa URL options')
  const apply = process.argv.includes('--apply')
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    await c.query("SET LOCAL lock_timeout = '5s'")
    const actual = (await c.query('SELECT current_database() AS db, current_schema() AS schema')).rows[0]
    if (actual.db !== 'kontrakhub_adisya' || actual.schema !== 'public') throw new Error('Database/schema aktual tidak sesuai')
    await c.query(apply ? 'LOCK TABLE public.pembayaran IN ACCESS EXCLUSIVE MODE' : 'LOCK TABLE public.pembayaran IN ACCESS SHARE MODE')
    const cols = (await c.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='pembayaran'")).rows
    const m = new Map(cols.map(x => [x.column_name,x]))
    for (const [name,type] of Object.entries({id_pembayaran:'integer',masa_sewa_id:'integer',periode:'character varying',nominal:'integer',jatuh_tempo:'date',tanggal_bayar:'date',metode:'character varying',dibuat_pada:'timestamp with time zone'})) {
      if (m.get(name)?.data_type !== type) throw new Error('Schema dasar berbeda: ' + name + '. Hentikan dan review migrasi.')
    }
    if (m.has('status')) throw new Error('Kolom status tersimpan terdeteksi; perlu rekonsiliasi data manual, tidak diubah.')
    if ((m.has('catatan') && m.get('catatan').data_type !== 'text') || (m.has('diperbarui_pada') && (m.get('diperbarui_pada').data_type !== 'timestamp with time zone' || m.get('diperbarui_pada').is_nullable !== 'NO'))) throw new Error('Kolom metadata tidak kompatibel')
    const count = async () => (await c.query('SELECT count(*)::int AS jumlah FROM public.pembayaran')).rows[0].jumlah
    const before = await count()
    console.log('Database:', actual.db, '| Jumlah tagihan:', before)
    console.log('Kolom catatan:', m.has('catatan') ? 'sudah ada' : 'akan ditambah')
    console.log('Kolom diperbarui_pada:', m.has('diperbarui_pada') ? 'sudah ada' : 'akan ditambah')
    if (!apply) { await c.query('ROLLBACK'); console.log('DRY RUN OK - tidak ada perubahan database'); return }
    await c.query('ALTER TABLE public.pembayaran ADD COLUMN IF NOT EXISTS catatan text, ADD COLUMN IF NOT EXISTS diperbarui_pada timestamptz NOT NULL DEFAULT now()')
    const after = await count()
    if (after !== before) throw new Error('Jumlah tagihan berubah')
    await c.query('COMMIT')
    console.log('MIGRASI OK - jumlah tagihan sebelum/sesudah:', before, after)
  } catch (e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
}
main().catch(e => { console.error('Migrasi dihentikan:', e.message); process.exitCode=1 }).finally(() => pool.end())
