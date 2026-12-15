import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso, toOrder, toOrderItem, toTransaction } from '../../lib/mappers'
import { generateOrderCode, recomputeOrderPayment } from '../../lib/orderHelpers'
import { int, str, ValidationError } from '../../lib/validate'

export const orderRoutes = new Hono<AppContext>()

const VALID_STATUS = new Set(['baru', 'desain_acc', 'produksi', 'selesai', 'batal'])

orderRoutes.get('/', async (c) => {
  const status = c.req.query('status')
  const payStatus = c.req.query('payment_status')
  const dateFrom = c.req.query('date_from')
  const dateTo = c.req.query('date_to')
  const q = c.req.query('q')?.trim().toLowerCase()
  const sort = c.req.query('sort') ?? 'newest'

  const where = ['o.deleted_at IS NULL']
  const params: unknown[] = []
  if (status && VALID_STATUS.has(status)) {
    where.push('o.production_status = ?')
    params.push(status)
  } else {
    where.push("o.production_status != 'batal'")
  }
  if (payStatus === 'unpaid_or_dp') {
    where.push("o.payment_status IN ('unpaid', 'dp')")
  } else if (payStatus === 'unpaid' || payStatus === 'dp' || payStatus === 'paid') {
    where.push('o.payment_status = ?')
    params.push(payStatus)
  }
  if (dateFrom) {
    where.push('substr(o.created_at, 1, 10) >= ?')
    params.push(dateFrom)
  }
  if (dateTo) {
    where.push('substr(o.created_at, 1, 10) <= ?')
    params.push(dateTo)
  }
  if (q) {
    where.push('(lower(o.order_code) LIKE ? OR lower(o.customer_name) LIKE ? OR lower(o.title) LIKE ?)')
    const like = `%${q}%`
    params.push(like, like, like)
  }

  let orderBy = 'o.created_at DESC'
  if (sort === 'oldest') orderBy = 'o.created_at ASC'
  else if (sort === 'deadline') orderBy = "COALESCE(NULLIF(o.deadline_date, ''), '9999-12-31') ASC, o.created_at DESC"

  const sql = `
    SELECT o.*, COALESCE(ic.cnt, 0) AS items_count
    FROM orders o
    LEFT JOIN (SELECT order_id, COUNT(*) AS cnt FROM order_items GROUP BY order_id) ic ON ic.order_id = o.id
    WHERE ${where.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT 200
  `
  const { results } = await c.env.DB.prepare(sql).bind(...params).all()
  return c.json(results.map((r) => toOrder(r as Record<string, unknown>)))
})

orderRoutes.get('/:id', async (c) => {
  const id = c.req.param('id')
  const db = c.env.DB
  const row = await db.prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL').bind(id).first()
  if (!row) return c.json({ error: { code: 'not_found', message: 'Order tidak ditemukan' } }, 404)

  const [items, txs] = await Promise.all([
    db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at').bind(id).all(),
    db.prepare('SELECT * FROM transactions WHERE order_id = ? AND deleted_at IS NULL ORDER BY transaction_date DESC, created_at DESC').bind(id).all(),
  ])
  return c.json({
    ...toOrder(row as Record<string, unknown>),
    items: items.results.map((r) => toOrderItem(r as Record<string, unknown>)),
    transactions: txs.results.map((r) => toTransaction(r as Record<string, unknown>)),
  })
})

orderRoutes.post('/', async (c) => {
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const customerName = str(b.customer_name, 'customer_name', { max: 100, required: true })
  const wa = str(b.customer_whatsapp, 'customer_whatsapp', { max: 24, required: true }).replace(/[^\d+]/g, '')
  const rawItems = Array.isArray(b.items) ? b.items : []
  if (rawItems.length > 30) throw new ValidationError('items', 'Maksimal 30 item per pesanan')

  const itemRows: Array<{
    id: string
    product_id: string | null
    product_name: string
    quantity: number
    unit_price_min: number
    notes: string
  }> = []

  let qty = 0
  let itemsSubtotal = 0
  for (const raw of rawItems) {
    const it = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const productId = it.product_id ? str(it.product_id, 'product_id', { max: 80 }) : null
    const productName = str(it.product_name, 'product_name', { max: 120, required: true })
    const itemQty = int(it.quantity, 'quantity', { min: 1, max: 100_000 })
    const unitPrice = int(it.unit_price, 'unit_price', { min: 0, fallback: 0 })
    const itemNotes = str(it.notes, 'notes', { max: 300 })
    qty += itemQty
    itemsSubtotal += unitPrice * itemQty
    itemRows.push({
      id: crypto.randomUUID(),
      product_id: productId || null,
      product_name: productName,
      quantity: itemQty,
      unit_price_min: unitPrice,
      notes: itemNotes,
    })
  }

  let title = str(b.title, 'title', { max: 160, required: itemRows.length === 0 })
  if (!title && itemRows.length) {
    title =
      itemRows.length === 1
        ? `${itemRows[0].product_name} (${itemRows[0].quantity} pcs)`
        : `Order ${itemRows.length} Item (${qty} pcs)`
  }
  if (!itemRows.length) qty = int(b.quantity, 'quantity', { min: 1, max: 100_000, fallback: 1 })

  const orderType = itemRows.length ? 'catalog' : b.order_type === 'custom' ? 'custom' : 'catalog'
  const totalAmount =
    b.total_amount != null && b.total_amount !== ''
      ? int(b.total_amount, 'total_amount', { min: 0 })
      : itemsSubtotal > 0
        ? itemsSubtotal
        : null
  const deadlineDate = b.deadline_date ? str(b.deadline_date, 'deadline_date', { max: 30 }) : null
  const customerAddress = str(b.customer_address, 'customer_address', { max: 400 })
  const shippingCost = int(b.shipping_cost, 'shipping_cost', { min: 0, fallback: 0 })
  const notes = str(b.notes, 'notes', { max: 1000 })
  const now = nowIso()
  const id = crypto.randomUUID()
  const code = await generateOrderCode(c.env.DB)

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO orders (
        id, order_code, order_type, customer_name, customer_whatsapp, customer_address, shipping_cost, title, quantity,
        deadline_date, notes, estimated_min, estimated_max, total_amount, production_status, payment_status, paid_amount, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'baru', 'unpaid', 0, ?, ?)`,
    ).bind(
      id,
      code,
      orderType,
      customerName,
      wa,
      customerAddress,
      shippingCost,
      title,
      qty,
      deadlineDate,
      notes,
      itemsSubtotal,
      itemsSubtotal,
      totalAmount,
      now,
      now,
    ),
  ]

  for (const it of itemRows) {
    stmts.push(
      c.env.DB.prepare(
        'INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_min, unit_price_max, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ).bind(it.id, id, it.product_id, it.product_name, it.quantity, it.unit_price_min, it.unit_price_min, it.notes, now),
    )
  }

  await c.env.DB.batch(stmts)

  const created = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first()
  return c.json(toOrder(created as Record<string, unknown>), 201)
})

orderRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const db = c.env.DB
  const existing = await db.prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL').bind(id).first()
  if (!existing) return c.json({ error: { code: 'not_found', message: 'Order tidak ditemukan' } }, 404)

  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const sets: string[] = []
  const params: unknown[] = []

  if (b.production_status !== undefined) {
    const st = str(b.production_status, 'production_status', { max: 20 })
    if (!VALID_STATUS.has(st)) throw new ValidationError('production_status', 'Status produksi tidak valid')
    sets.push('production_status = ?')
    params.push(st)
  }
  if (b.total_amount !== undefined) {
    const amt = b.total_amount === null || b.total_amount === '' ? null : int(b.total_amount, 'total_amount', { min: 0 })
    sets.push('total_amount = ?')
    params.push(amt)
  }
  if (b.deadline_date !== undefined) {
    sets.push('deadline_date = ?')
    params.push(b.deadline_date ? str(b.deadline_date, 'deadline_date', { max: 30 }) : null)
  }
  if (b.notes !== undefined) {
    sets.push('notes = ?')
    params.push(str(b.notes, 'notes', { max: 1000 }))
  }
  if (b.customer_address !== undefined) {
    sets.push('customer_address = ?')
    params.push(str(b.customer_address, 'customer_address', { max: 400 }))
  }
  if (b.shipping_cost !== undefined) {
    sets.push('shipping_cost = ?')
    params.push(int(b.shipping_cost, 'shipping_cost', { min: 0, fallback: 0 }))
  }
  if (!sets.length) throw new ValidationError('body', 'Tidak ada perubahan')

  const now = nowIso()
  sets.push('updated_at = ?')
  params.push(now, id)
  await db.prepare(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`).bind(...params).run()
  await recomputeOrderPayment(db, id, now)

  const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first()
  return c.json(toOrder(updated as Record<string, unknown>))
})

orderRoutes.post('/:id/payments', async (c) => {
  const id = c.req.param('id')
  const db = c.env.DB
  const ord = await db.prepare('SELECT id, order_code, customer_name FROM orders WHERE id = ? AND deleted_at IS NULL').bind(id).first<{
    id: string
    order_code: string
    customer_name: string
  }>()
  if (!ord) return c.json({ error: { code: 'not_found', message: 'Order tidak ditemukan' } }, 404)

  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const amount = int(b.amount, 'amount', { min: 1 })
  const category = str(b.category, 'category', { max: 60 }) || 'Pembayaran Order'
  const method = str(b.payment_method, 'payment_method', { max: 40 }) || 'Transfer BCA'
  const txDate = str(b.transaction_date, 'transaction_date', { max: 20 }) || new Date().toISOString().slice(0, 10)
  const desc = str(b.description, 'description', { max: 300 }) || `${category} — ${ord.customer_name} (#${ord.order_code})`
  const now = nowIso()
  const txId = crypto.randomUUID()

  await db
    .prepare(
      "INSERT INTO transactions (id, order_id, type, category, amount, description, transaction_date, payment_method, created_at, updated_at) VALUES (?, ?, 'income', ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(txId, id, category, amount, desc, txDate, method, now, now)
    .run()

  await recomputeOrderPayment(db, id, now)
  const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first()
  return c.json(toOrder(updated as Record<string, unknown>), 201)
})

orderRoutes.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const now = nowIso()
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE orders SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, id),
    c.env.DB.prepare('UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE order_id = ? AND deleted_at IS NULL').bind(now, now, id),
  ])
  return c.json({ ok: true })
})
