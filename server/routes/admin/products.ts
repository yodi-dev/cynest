import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso, toProduct } from '../../lib/mappers'
import { bool, int, mediaKey, slugify, str, strList, ValidationError } from '../../lib/validate'

export const productRoutes = new Hono<AppContext>()

function parse(b: Record<string, unknown>) {
  const priceMin = int(b.price_min, 'price_min', { fallback: 0, max: 100_000_000 })
  const priceMax = b.price_max === null || b.price_max === undefined || b.price_max === '' ? null : int(b.price_max, 'price_max', { max: 100_000_000 })
  if (priceMax !== null && priceMax < priceMin) throw new ValidationError('price_max', 'Harga maks tidak boleh lebih kecil dari harga min')
  const images = Array.isArray(b.images) ? b.images.map(mediaKey) : []
  if (images.length > 6) throw new ValidationError('images', 'Maksimal 6 foto')
  return {
    category_id: str(b.category_id, 'category_id', { max: 60, required: true }),
    name: str(b.name, 'name', { max: 100, required: true }),
    summary: str(b.summary, 'summary', { max: 200 }),
    description: str(b.description, 'description', { max: 2000 }),
    badge: str(b.badge, 'badge', { max: 40 }),
    specs: strList(b.specs, 'specs', 10, 120),
    price_min: priceMin,
    price_max: priceMax,
    price_unit: str(b.price_unit, 'price_unit', { max: 20 }) || 'pcs',
    material: str(b.material, 'material', { max: 120 }),
    lead_time_days: int(b.lead_time_days, 'lead_time_days', { fallback: 3, min: 0, max: 365 }),
    min_order_qty: int(b.min_order_qty, 'min_order_qty', { fallback: 1, min: 1, max: 100000 }),
    images,
    is_featured: bool(b.is_featured) ? 1 : 0,
    is_active: b.is_active === undefined ? 1 : bool(b.is_active) ? 1 : 0,
    sort_order: int(b.sort_order, 'sort_order', { fallback: 0, max: 9999 }),
  }
}

async function uniqueSlug(db: D1Database, base: string, ignoreId?: string): Promise<string> {
  let slug = base
  for (let i = 2; i < 50; i++) {
    const hit = await db.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first<{ id: string }>()
    if (!hit || hit.id === ignoreId) return slug
    slug = `${base}-${i}`
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`
}

async function assertCategory(db: D1Database, id: string) {
  const hit = await db.prepare('SELECT id FROM categories WHERE id = ? AND deleted_at IS NULL').bind(id).first()
  if (!hit) throw new ValidationError('category_id', 'Kategori tidak ditemukan')
}

productRoutes.get('/', async (c) => {
  const since = c.req.query('updated_since')
  const q = since
    ? c.env.DB.prepare('SELECT * FROM products WHERE updated_at > ? ORDER BY sort_order, name').bind(since)
    : c.env.DB.prepare('SELECT * FROM products WHERE deleted_at IS NULL ORDER BY sort_order, name')
  const { results } = await q.all()
  return c.json(results.map((r) => toProduct(r as Record<string, unknown>)))
})

productRoutes.post('/', async (c) => {
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  await assertCategory(c.env.DB, v.category_id)
  const id = crypto.randomUUID()
  const now = nowIso()
  const slug = await uniqueSlug(c.env.DB, slugify(v.name))
  await c.env.DB.prepare(
    `INSERT INTO products (id,category_id,name,slug,summary,description,badge,specs_json,price_min,price_max,price_unit,material,lead_time_days,min_order_qty,images_json,is_featured,is_active,sort_order,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
    .bind(id, v.category_id, v.name, slug, v.summary, v.description, v.badge, JSON.stringify(v.specs), v.price_min, v.price_max, v.price_unit, v.material, v.lead_time_days, v.min_order_qty, JSON.stringify(v.images), v.is_featured, v.is_active, v.sort_order, now, now)
    .run()
  const row = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first()
  return c.json(toProduct(row as Record<string, unknown>), 201)
})

productRoutes.put('/:id', async (c) => {
  const id = c.req.param('id')
  const v = parse(await c.req.json<Record<string, unknown>>().catch(() => ({})))
  await assertCategory(c.env.DB, v.category_id)
  const res = await c.env.DB.prepare(
    `UPDATE products SET category_id=?,name=?,summary=?,description=?,badge=?,specs_json=?,price_min=?,price_max=?,price_unit=?,material=?,lead_time_days=?,min_order_qty=?,images_json=?,is_featured=?,is_active=?,sort_order=?,updated_at=?
     WHERE id=? AND deleted_at IS NULL`,
  )
    .bind(v.category_id, v.name, v.summary, v.description, v.badge, JSON.stringify(v.specs), v.price_min, v.price_max, v.price_unit, v.material, v.lead_time_days, v.min_order_qty, JSON.stringify(v.images), v.is_featured, v.is_active, v.sort_order, nowIso(), id)
    .run()
  if (!res.meta.changes) return c.json({ error: { code: 'not_found', message: 'Produk tidak ditemukan' } }, 404)
  const row = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first()
  return c.json(toProduct(row as Record<string, unknown>))
})

productRoutes.delete('/:id', async (c) => {
  const now = nowIso()
  await c.env.DB.prepare('UPDATE products SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, c.req.param('id')).run()
  return c.json({ ok: true })
})
