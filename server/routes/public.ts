import { Hono } from 'hono'
import type { AppContext } from '../env'
import { loadSettings, nowIso, toCategory, toProduct } from '../lib/mappers'
import { generateOrderCode, sniffImageType } from '../lib/orderHelpers'
import { rateLimit } from '../lib/rateLimit'
import { int, str, ValidationError } from '../lib/validate'

export const publicRoutes = new Hono<AppContext>()

const MAX_PUBLIC_UPLOAD = 3 * 1024 * 1024

function clientIp(req: Request): string {
  return req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'local'
}

publicRoutes.get('/bootstrap', async (c) => {
  const db = c.env.DB
  const [settings, cats, prods] = await Promise.all([
    loadSettings(db),
    db.prepare('SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY sort_order, name').all(),
    db
      .prepare('SELECT * FROM products WHERE deleted_at IS NULL AND is_active = 1 ORDER BY sort_order, name')
      .all(),
  ])
  c.header('Cache-Control', 'no-store')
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

publicRoutes.post('/upload', async (c) => {
  const ok = await rateLimit(c.env.DB, `pub-up:${clientIp(c.req.raw)}`, 12, 300)
  if (!ok) return c.json({ error: { code: 'rate_limited', message: 'Terlalu sering upload. Tunggu sebentar.' } }, 429)

  const declared = Number(c.req.header('Content-Length') ?? 0)
  if (declared > MAX_PUBLIC_UPLOAD + 64 * 1024) {
    return c.json({ error: { code: 'too_large', message: 'Ukuran referensi maksimal 3 MB' } }, 413)
  }
  const form = await c.req.formData().catch(() => null)
  const file = form?.get('file') as unknown as File | string | null | undefined
  if (!file || typeof file === 'string') return c.json({ error: { code: 'bad_request', message: 'File referensi wajib diisi' } }, 400)
  if (file.size > MAX_PUBLIC_UPLOAD) return c.json({ error: { code: 'too_large', message: 'Ukuran referensi maksimal 3 MB' } }, 413)

  const bytes = new Uint8Array(await file.arrayBuffer())
  const img = sniffImageType(bytes)
  if (!img) return c.json({ error: { code: 'unsupported_type', message: 'Hanya mendukung WebP, JPEG, atau PNG' } }, 415)

  const d = new Date()
  const key = `references/${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${img.ext}`
  await c.env.MEDIA.put(key, bytes, { httpMetadata: { contentType: img.mime } })
  return c.json({ key, url: `/api/media/${key}` }, 201)
})

publicRoutes.post('/orders', async (c) => {
  const ok = await rateLimit(c.env.DB, `pub-ord:${clientIp(c.req.raw)}`, 10, 300)
  if (!ok) return c.json({ error: { code: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi nanti.' } }, 429)

  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  // Honeypot anti-bot
  if (typeof b.website === 'string' && b.website.trim().length > 0) {
    return c.json({ error: { code: 'invalid_request', message: 'Permintaan tidak valid' } }, 400)
  }

  const orderType = b.order_type === 'custom' ? 'custom' : 'catalog'
  const customerName = str(b.customer_name, 'customer_name', { max: 100, required: true })
  const waRaw = str(b.customer_whatsapp, 'customer_whatsapp', { max: 24, required: true }).replace(/[^\d+]/g, '')
  if (waRaw.replace(/\D/g, '').length < 9) throw new ValidationError('customer_whatsapp', 'Nomor WhatsApp tidak valid')

  const deadlineDate = b.deadline_date ? str(b.deadline_date, 'deadline_date', { max: 30 }) : null
  const customerAddress = str(b.customer_address, 'customer_address', { max: 400 })
  const notes = str(b.notes, 'notes', { max: 1000 })
  const materialPref = str(b.material_pref, 'material_pref', { max: 120 })
  const refUrl = b.reference_image_url ? str(b.reference_image_url, 'reference_image_url', { max: 300 }) : null
  if (refUrl && !refUrl.startsWith('/api/media/references/')) {
    throw new ValidationError('reference_image_url', 'Referensi gambar tidak valid')
  }

  const db = c.env.DB
  const settings = await loadSettings(db)
  if (settings.operational_status === 'TUTUP') {
    return c.json({ error: { code: 'studio_closed', message: 'Studio sedang tutup sementara dan belum menerima pesanan baru.' } }, 403)
  }
  const now = nowIso()
  const orderId = crypto.randomUUID()
  const orderCode = await generateOrderCode(db)

  let title = str(b.title, 'title', { max: 160 })
  let totalQty = int(b.quantity, 'quantity', { min: 1, max: 100_000, fallback: 1 })
  let estMin = 0
  let estMax = 0
  const itemRows: Array<{
    id: string
    product_id: string | null
    product_name: string
    quantity: number
    unit_price_min: number
    unit_price_max: number | null
    notes: string
  }> = []

  if (orderType === 'catalog') {
    const rawItems = Array.isArray(b.items) ? b.items : []
    if (!rawItems.length) throw new ValidationError('items', 'Keranjang pesanan masih kosong')
    if (rawItems.length > 30) throw new ValidationError('items', 'Maksimal 30 item per pesanan')

    totalQty = 0
    for (const raw of rawItems) {
      const it = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
      const productId = str(it.product_id, 'product_id', { max: 80, required: true })
      const qty = int(it.quantity, 'quantity', { min: 1, max: 100_000 })
      const itemNotes = str(it.notes, 'notes', { max: 300 })
      const prod = await db
        .prepare('SELECT id, name, price_min, price_max FROM products WHERE id = ? AND deleted_at IS NULL AND is_active = 1')
        .bind(productId)
        .first<{ id: string; name: string; price_min: number; price_max: number | null }>()
      if (!prod) throw new ValidationError('items', 'Salah satu produk tidak tersedia')
      const pMin = Number(prod.price_min ?? 0)
      const pMax = prod.price_max == null ? pMin : Number(prod.price_max)
      estMin += pMin * qty
      estMax += pMax * qty
      totalQty += qty
      itemRows.push({
        id: crypto.randomUUID(),
        product_id: prod.id,
        product_name: prod.name,
        quantity: qty,
        unit_price_min: pMin,
        unit_price_max: prod.price_max,
        notes: itemNotes,
      })
    }
    if (!title) {
      title =
        itemRows.length === 1
          ? `${itemRows[0].product_name} (${itemRows[0].quantity} pcs)`
          : `Keranjang ${itemRows.length} Item (${totalQty} pcs)`
    }
  } else {
    if (!title) title = materialPref ? `Custom ${materialPref} (${totalQty} pcs)` : `Custom Order (${totalQty} pcs)`
    if (!notes) throw new ValidationError('notes', 'Deskripsi ide custom wajib diisi')
  }

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO orders (
          id, order_code, order_type, customer_name, customer_whatsapp, customer_address, title, material_pref,
          quantity, deadline_date, notes, reference_image_url, estimated_min, estimated_max,
          production_status, payment_status, paid_amount, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'baru', 'unpaid', 0, ?, ?)`,
      )
      .bind(
        orderId,
        orderCode,
        orderType,
        customerName,
        waRaw,
        customerAddress,
        title,
        materialPref,
        totalQty,
        deadlineDate,
        notes,
        refUrl,
        estMin,
        estMax,
        now,
        now,
      ),
  ]

  for (const it of itemRows) {
    stmts.push(
      db
        .prepare(
          'INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_min, unit_price_max, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(it.id, orderId, it.product_id, it.product_name, it.quantity, it.unit_price_min, it.unit_price_max, it.notes, now),
    )
  }

  await db.batch(stmts)
  return c.json(
    {
      id: orderId,
      order_code: orderCode,
      estimated_min: estMin,
      estimated_max: estMax,
      quantity: totalQty,
    },
    201,
  )
})
