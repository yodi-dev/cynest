import { computed, ref } from 'vue'
import type { PaymentMethod } from '@shared/types'
import { api } from '@/lib/api'

const CACHE_KEY = 'cyn_payment_methods'
const FALLBACK: PaymentMethod[] = [
  { id: 'pm-bri', name: 'Transfer BRI', type: 'bank', account_info: '', is_active: true, sort_order: 0 },
  { id: 'pm-bca', name: 'Transfer BCA', type: 'bank', account_info: '', is_active: true, sort_order: 1 },
  { id: 'pm-qris', name: 'QRIS', type: 'qris', account_info: '', is_active: true, sort_order: 2 },
  { id: 'pm-cash', name: 'Cash', type: 'cash', account_info: '', is_active: true, sort_order: 3 },
]

function cached(): PaymentMethod[] {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return Array.isArray(v) && v.length ? v : FALLBACK
  } catch {
    return FALLBACK
  }
}

const methods = ref<PaymentMethod[]>(cached())
let loaded = false

export async function refreshPaymentMethods(): Promise<void> {
  try {
    methods.value = await api.get<PaymentMethod[]>('/api/admin/payment-methods')
    localStorage.setItem(CACHE_KEY, JSON.stringify(methods.value))
    loaded = true
  } catch {
    /* offline: pakai cache terakhir */
  }
}

export function usePaymentMethods() {
  if (!loaded) void refreshPaymentMethods()
  const active = computed(() => methods.value.filter((m) => m.is_active))
  /** Nama metode untuk dropdown; sertakan `current` bila sudah dinonaktifkan/dihapus agar tidak hilang. */
  const names = (current?: string) => {
    const list = active.value.map((m) => m.name)
    return current && !list.includes(current) ? [current, ...list] : list
  }
  return { methods, active, names }
}
