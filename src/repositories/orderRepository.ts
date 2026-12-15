import type { Order, OrderDetail, ProductionStatus } from '@shared/types'
import { api } from '@/lib/api'

export interface OrderQuery {
  status?: string
  payment_status?: string
  date_from?: string
  date_to?: string
  q?: string
  sort?: 'newest' | 'oldest' | 'deadline'
}

export const orderRepository = {
  list(query: OrderQuery = {}): Promise<Order[]> {
    const sp = new URLSearchParams()
    if (query.status) sp.set('status', query.status)
    if (query.payment_status) sp.set('payment_status', query.payment_status)
    if (query.date_from) sp.set('date_from', query.date_from)
    if (query.date_to) sp.set('date_to', query.date_to)
    if (query.q) sp.set('q', query.q)
    if (query.sort) sp.set('sort', query.sort)
    const qs = sp.toString()
    return api.get<Order[]>(`/api/admin/orders${qs ? `?${qs}` : ''}`)
  },
  get(id: string): Promise<OrderDetail> {
    return api.get<OrderDetail>(`/api/admin/orders/${encodeURIComponent(id)}`)
  },
  create(body: {
    customer_name: string
    customer_whatsapp: string
    customer_address?: string
    shipping_cost?: number
    title?: string
    order_type?: 'catalog' | 'custom'
    quantity?: number
    total_amount?: number | null
    deadline_date?: string | null
    notes?: string
    items?: Array<{
      product_id?: string | null
      product_name: string
      quantity: number
      unit_price: number
      notes?: string
    }>
  }): Promise<Order> {
    return api.post<Order>('/api/admin/orders', body)
  },
  update(
    id: string,
    patch: {
      production_status?: ProductionStatus
      total_amount?: number | null
      deadline_date?: string | null
      notes?: string
      customer_address?: string
      shipping_cost?: number
    },
  ): Promise<Order> {
    return api.patch<Order>(`/api/admin/orders/${encodeURIComponent(id)}`, patch)
  },
  addPayment(
    orderId: string,
    body: {
      amount: number
      category: string
      payment_method: string
      transaction_date: string
      description?: string
    },
  ): Promise<Order> {
    return api.post<Order>(`/api/admin/orders/${encodeURIComponent(orderId)}/payments`, body)
  },
  remove(id: string): Promise<{ ok: boolean }> {
    return api.del<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`)
  },
}
