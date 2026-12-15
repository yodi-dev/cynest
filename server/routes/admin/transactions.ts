import { Hono } from 'hono'
import type { AppContext } from '../../env'
import { nowIso, toTransaction } from '../../lib/mappers'
import { recomputeOrderPayment } from '../../lib/orderHelpers'
import { int, str, ValidationError } from '../../lib/validate'

export const transactionRoutes = new Hono<AppContext>()

function csvCell(v: string | number | null): string {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

transactionRoutes.get('/', async (c) => {
  const month = c.req.query('month') || new Date().toISOString().slice(0, 7)
  const type = c.req.query('type')
  const q = c.req.query('q')?.trim().toLowerCase()

  const activeOrderFilter = "(order_id IS NULL OR order_id NOT IN (SELECT id FROM orders WHERE deleted_at IS NOT NULL OR production_status = 'batal'))"
  const where = ['deleted_at IS NULL', 'substr(transaction_date, 1, 7) = ?', activeOrderFilter]
  const params: unknown[] = [month]
  if (type === 'income' || type === 'expense') {
    where.push('type = ?')
    params.push(type)
  }
  if (q) {
    where.push('(lower(category) LIKE ? OR lower(description) LIKE ? OR lower(payment_method) LIKE ?)')
    const like = `%${q}%`
    params.push(like, like, like)
  }

  const [listRes, sumRes] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM transactions WHERE ${where.join(' AND ')} ORDER BY transaction_date DESC, created_at DESC LIMIT 300`)
      .bind(...params)
      .all(),
    c.env.DB.prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
        COUNT(CASE WHEN type = 'income' THEN 1 END) AS income_count
      FROM transactions WHERE deleted_at IS NULL AND substr(transaction_date, 1, 7) = ? AND ${activeOrderFilter}`,
    )
      .bind(month)
      .first<{ total_income: number; total_expense: number; income_count: number }>(),
  ])

  const totalIncome = Number(sumRes?.total_income ?? 0)
  const totalExpense = Number(sumRes?.total_expense ?? 0)
  const netProfit = totalIncome - totalExpense
  const margin = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 1000) / 10 : 0

  return c.json({
    summary: {
      month,
      total_income: totalIncome,
      total_expense: totalExpense,
      net_profit: netProfit,
      margin_percent: margin,
      income_count: Number(sumRes?.income_count ?? 0),
    },
    transactions: listRes.results.map((r) => toTransaction(r as Record<string, unknown>)),
  })
})

transactionRoutes.post('/', async (c) => {
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>)
  const type = b.type === 'expense' ? 'expense' : b.type === 'income' ? 'income' : null
  if (!type) throw new ValidationError('type', 'Jenis transaksi harus income atau expense')

  const amount = int(b.amount, 'amount', { min: 1 })
  const category = str(b.category, 'category', { max: 60, required: true })
  const description = str(b.description, 'description', { max: 300 })
  const txDate = str(b.transaction_date, 'transaction_date', { max: 20 }) || new Date().toISOString().slice(0, 10)
  const method = str(b.payment_method, 'payment_method', { max: 40 }) || 'Transfer'
  const orderId = b.order_id ? str(b.order_id, 'order_id', { max: 80 }) : null
  const now = nowIso()
  const id = crypto.randomUUID()

  await c.env.DB.prepare(
    'INSERT INTO transactions (id, order_id, type, category, amount, description, transaction_date, payment_method, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, orderId, type, category, amount, description, txDate, method, now, now)
    .run()

  if (orderId && type === 'income') {
    await recomputeOrderPayment(c.env.DB, orderId, now)
  }

  const row = await c.env.DB.prepare('SELECT * FROM transactions WHERE id = ?').bind(id).first()
  return c.json(toTransaction(row as Record<string, unknown>), 201)
})

transactionRoutes.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const db = c.env.DB
  const existing = await db.prepare('SELECT order_id FROM transactions WHERE id = ? AND deleted_at IS NULL').bind(id).first<{ order_id: string | null }>()
  if (!existing) return c.json({ error: { code: 'not_found', message: 'Transaksi tidak ditemukan' } }, 404)

  const now = nowIso()
  await db.prepare('UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, id).run()
  if (existing.order_id) {
    await recomputeOrderPayment(db, existing.order_id, now)
  }
  return c.json({ ok: true })
})

transactionRoutes.get('/export', async (c) => {
  const month = c.req.query('month') || new Date().toISOString().slice(0, 7)
  const format = c.req.query('format') === 'json' ? 'json' : 'csv'
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM transactions WHERE deleted_at IS NULL AND substr(transaction_date, 1, 7) = ? AND (order_id IS NULL OR order_id NOT IN (SELECT id FROM orders WHERE deleted_at IS NOT NULL OR production_status = 'batal')) ORDER BY transaction_date DESC, created_at DESC",
  )
    .bind(month)
    .all()
  const rows = results.map((r) => toTransaction(r as Record<string, unknown>))

  if (format === 'json') {
    c.header('Content-Disposition', `attachment; filename="cynest-keuangan-${month}.json"`)
    return c.json({ month, exported_at: nowIso(), transactions: rows })
  }

  const header = ['Tanggal', 'Tipe', 'Kategori', 'Nominal', 'Metode', 'Keterangan', 'Order ID'].join(',')
  const lines = rows.map((t) =>
    [t.transaction_date, t.type, t.category, t.amount, t.payment_method, t.description, t.order_id ?? ''].map(csvCell).join(','),
  )
  c.header('Content-Type', 'text/csv; charset=utf-8')
  c.header('Content-Disposition', `attachment; filename="cynest-keuangan-${month}.csv"`)
  return c.body([header, ...lines].join('\n'))
})
