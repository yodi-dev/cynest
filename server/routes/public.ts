import { Hono } from 'hono'
import type { AppContext } from '../env'
import { loadSettings, toCategory, toProduct } from '../lib/mappers'

export const publicRoutes = new Hono<AppContext>()

publicRoutes.get('/bootstrap', async (c) => {
  const db = c.env.DB
  const [settings, cats, prods] = await Promise.all([
    loadSettings(db),
    db.prepare('SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY sort_order, name').all(),
    db
      .prepare('SELECT * FROM products WHERE deleted_at IS NULL AND is_active = 1 ORDER BY sort_order, name')
      .all(),
  ])
  c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=300')
  return c.json({
    settings,
    categories: cats.results.map((r) => toCategory(r as Record<string, unknown>)),
    products: prods.results.map((r) => toProduct(r as Record<string, unknown>)),
  })
})

publicRoutes.get('/products/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM products WHERE slug = ? AND deleted_at IS NULL AND is_active = 1')
    .bind(c.req.param('slug'))
    .first()
  if (!row) return c.json({ error: { code: 'not_found', message: 'Produk tidak ditemukan' } }, 404)
  return c.json(toProduct(row as Record<string, unknown>))
})
