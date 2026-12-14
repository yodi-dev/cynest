import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso, toCategory } from '../../lib/mappers'
import { int, slugify, str } from '../../lib/validate'

export const categoryRoutes = new Hono<AppContext>()

function parse(b: Record<string, unknown>) {
  return {
    name: str(b.name, 'name', { max: 80, required: true }),
    description: str(b.description, 'description', { max: 300 }),
    badge: str(b.badge, 'badge', { max: 40 }),
    lead_time_label: str(b.lead_time_label, 'lead_time_label', { max: 60 }),
    min_order_label: str(b.min_order_label, 'min_order_label', { max: 60 }),
    sort_order: int(b.sort_order, 'sort_order', { fallback: 0, max: 9999 }),
  }
}

async function uniqueSlug(db: D1Database, base: string, ignoreId?: string): Promise<string> {
  let slug = base
  for (let i = 2; i < 50; i++) {
    const hit = await db.prepare('SELECT id FROM categories WHERE slug = ?').bind(slug).first<{ id: string }>()
    if (!hit || hit.id === ignoreId) return slug
    slug = `${base}-${i}`
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`
}

categoryRoutes.get('/', async (c) => {
  const since = c.req.query('updated_since')
  const q = since
    ? c.env.DB.prepare('SELECT * FROM categories WHERE updated_at > ? ORDER BY sort_order, name').bind(since)
    : c.env.DB.prepare('SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY sort_order, name')
  const { results } = await q.all()
  return c.json(results.map((r) => toCategory(r as Record<string, unknown>)))
})

categoryRoutes.post('/', async (c) => {
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  const id = crypto.randomUUID()
  const now = nowIso()
  const slug = await uniqueSlug(c.env.DB, slugify(v.name))
  await c.env.DB.prepare(
    'INSERT INTO categories (id,name,slug,description,badge,lead_time_label,min_order_label,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
  )
    .bind(id, v.name, slug, v.description, v.badge, v.lead_time_label, v.min_order_label, v.sort_order, now, now)
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first()
  return c.json(toCategory(row as Record<string, unknown>), 201)
})

categoryRoutes.put('/:id', async (c) => {
  const id = c.req.param('id')
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  const res = await c.env.DB.prepare(
    'UPDATE categories SET name=?,description=?,badge=?,lead_time_label=?,min_order_label=?,sort_order=?,updated_at=? WHERE id=? AND deleted_at IS NULL',
  )
    .bind(v.name, v.description, v.badge, v.lead_time_label, v.min_order_label, v.sort_order, nowIso(), id)
    .run()
  if (!res.meta.changes) return c.json({ error: { code: 'not_found', message: 'Kategori tidak ditemukan' } }, 404)
  const row = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first()
  return c.json(toCategory(row as Record<string, unknown>))
})

categoryRoutes.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const used = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM products WHERE category_id = ? AND deleted_at IS NULL')
    .bind(id)
    .first<{ n: number }>()
  if (used && used.n > 0) {
    return c.json({ error: { code: 'in_use', message: 'Kategori masih dipakai produk. Pindahkan/hapus produknya dulu.' } }, 409)
  }
  const now = nowIso()
  await c.env.DB.prepare('UPDATE categories SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, id).run()
  return c.json({ ok: true })
})
