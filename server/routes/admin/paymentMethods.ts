import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso } from '../../lib/mappers'
import { bool, int, str, ValidationError } from '../../lib/validate'
import { PAYMENT_METHOD_TYPES, type PaymentMethod, type PaymentMethodType } from '../../../shared/types'

export const paymentMethodRoutes = new Hono<AppContext>()

function toMethod(r: Record<string, unknown>): PaymentMethod {
  return {
    id: String(r.id),
    name: String(r.name),
    type: String(r.type) as PaymentMethodType,
    account_info: String(r.account_info ?? ''),
    is_active: Number(r.is_active) === 1,
    sort_order: Number(r.sort_order ?? 0),
  }
}

function parse(b: Record<string, unknown>) {
  const type = str(b.type, 'type', { max: 20 }) as PaymentMethodType
  if (!PAYMENT_METHOD_TYPES.includes(type)) throw new ValidationError('type', 'Jenis metode tidak valid')
  return {
    name: str(b.name, 'name', { max: 40, required: true }),
    type,
    account_info: str(b.account_info, 'account_info', { max: 300 }),
    is_active: b.is_active === undefined ? true : bool(b.is_active),
    sort_order: int(b.sort_order, 'sort_order', { fallback: 0, max: 9999 }),
  }
}

async function nameTaken(db: D1Database, name: string, ignoreId?: string) {
  const hit = await db
    .prepare('SELECT id FROM payment_methods WHERE lower(name) = lower(?)')
    .bind(name)
    .first<{ id: string }>()
  return !!hit && hit.id !== ignoreId
}

paymentMethodRoutes.get('/', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM payment_methods ORDER BY sort_order, name').all()
  return c.json(results.map((r) => toMethod(r as Record<string, unknown>)))
})

paymentMethodRoutes.post('/', async (c) => {
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await nameTaken(c.env.DB, v.name)) throw new ValidationError('name', 'Nama metode sudah ada')
  const id = crypto.randomUUID()
  const now = nowIso()
  await c.env.DB.prepare(
    'INSERT INTO payment_methods (id,name,type,account_info,is_active,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',
  )
    .bind(id, v.name, v.type, v.account_info, v.is_active ? 1 : 0, v.sort_order, now, now)
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM payment_methods WHERE id = ?').bind(id).first()
  return c.json(toMethod(row as Record<string, unknown>), 201)
})

paymentMethodRoutes.put('/:id', async (c) => {
  const id = c.req.param('id')
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  if (await nameTaken(c.env.DB, v.name, id)) throw new ValidationError('name', 'Nama metode sudah ada')
  const res = await c.env.DB.prepare(
    'UPDATE payment_methods SET name=?,type=?,account_info=?,is_active=?,sort_order=?,updated_at=? WHERE id=?',
  )
    .bind(v.name, v.type, v.account_info, v.is_active ? 1 : 0, v.sort_order, nowIso(), id)
    .run()
  if (!res.meta.changes) return c.json({ error: { code: 'not_found', message: 'Metode tidak ditemukan' } }, 404)
  const row = await c.env.DB.prepare('SELECT * FROM payment_methods WHERE id = ?').bind(id).first()
  return c.json(toMethod(row as Record<string, unknown>))
})

// Transaksi lama menyimpan nama metode sebagai teks, jadi aman dihapus.
paymentMethodRoutes.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM payment_methods WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ ok: true })
})
