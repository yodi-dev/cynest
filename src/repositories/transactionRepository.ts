import type { FinanceSummary, Transaction } from '@shared/types'
import { api } from '@/lib/api'

export interface FinanceLedgerResponse {
  summary: FinanceSummary
  transactions: Transaction[]
}

export const transactionRepository = {
  list(month: string, type?: 'income' | 'expense', q?: string): Promise<FinanceLedgerResponse> {
    const sp = new URLSearchParams({ month })
    if (type) sp.set('type', type)
    if (q) sp.set('q', q)
    return api.get<FinanceLedgerResponse>(`/api/admin/transactions?${sp.toString()}`)
  },
  create(body: {
    type: 'income' | 'expense'
    amount: number
    category: string
    payment_method: string
    transaction_date: string
    description?: string
    order_id?: string | null
  }): Promise<Transaction> {
    return api.post<Transaction>('/api/admin/transactions', body)
  },
  remove(id: string): Promise<{ ok: boolean }> {
    return api.del<{ ok: boolean }>(`/api/admin/transactions/${encodeURIComponent(id)}`)
  },
  exportUrl(month: string, format: 'csv' | 'json'): string {
    return `/api/admin/transactions/export?month=${encodeURIComponent(month)}&format=${format}`
  },
}
