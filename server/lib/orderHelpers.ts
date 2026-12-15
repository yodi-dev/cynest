import type { PaymentStatus } from '../../shared/types'

export function derivePaymentStatus(paidAmount: number, totalAmount: number | null): PaymentStatus {
  if (paidAmount <= 0) return 'unpaid'
  if (totalAmount != null && totalAmount > 0 && paidAmount >= totalAmount) return 'paid'
  return 'dp'
}

/** Hitung ulang `orders.paid_amount` & `orders.payment_status` dari akumulasi `transactions` aktif (anti double-counting). */
export async function recomputeOrderPayment(db: D1Database, orderId: string, now = new Date().toISOString()): Promise<void> {
  const [ord, sum] = await Promise.all([
    db.prepare('SELECT total_amount FROM orders WHERE id = ? AND deleted_at IS NULL').bind(orderId).first<{ total_amount: number | null }>(),
    db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS total_paid FROM transactions WHERE order_id = ? AND type = 'income' AND deleted_at IS NULL")
      .bind(orderId)
      .first<{ total_paid: number }>(),
  ])
  if (!ord) return
  const paid = Number(sum?.total_paid ?? 0)
  const status = derivePaymentStatus(paid, ord.total_amount)
  await db
    .prepare('UPDATE orders SET paid_amount = ?, payment_status = ?, updated_at = ? WHERE id = ?')
    .bind(paid, status, now, orderId)
    .run()
}

export async function generateOrderCode(db: D1Database, date = new Date()): Promise<string> {
  const yy = String(date.getUTCFullYear()).slice(-2)
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const prefix = `CYN-${yy}${mm}-`
  const row = await db
    .prepare('SELECT order_code FROM orders WHERE order_code LIKE ? ORDER BY order_code DESC LIMIT 1')
    .bind(`${prefix}%`)
    .first<{ order_code: string }>()
  let seq = 1
  if (row?.order_code) {
    const tail = Number(row.order_code.slice(prefix.length))
    if (Number.isFinite(tail) && tail >= 1) seq = tail + 1
  }
  return `${prefix}${String(seq).padStart(3, '0')}`
}

export function sniffImageType(b: Uint8Array): { mime: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: 'image/png', ext: 'png' }
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    return { mime: 'image/webp', ext: 'webp' }
  }
  return null
}
