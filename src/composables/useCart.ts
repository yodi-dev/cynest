import { computed, ref, watch } from 'vue'
import type { CartItem } from '@shared/types'

const KEY = 'cynest_cart_v1'

function load(): CartItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

const items = ref<CartItem[]>(typeof localStorage === 'undefined' ? [] : load())
export const cartOpen = ref(false)

if (typeof window !== 'undefined') {
  watch(items, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) items.value = load()
  })
}

export function useCart() {
  const count = computed(() => items.value.length)
  const totalQty = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))
  const estMin = computed(() => items.value.reduce((s, i) => s + i.priceMin * i.quantity, 0))
  const estMax = computed(() => items.value.reduce((s, i) => s + (i.priceMax ?? i.priceMin) * i.quantity, 0))

  function add(item: CartItem) {
    const existing = items.value.find((i) => i.productId === item.productId && i.notes === item.notes)
    if (existing) existing.quantity += item.quantity
    else items.value.push({ ...item })
  }
  function setQty(index: number, qty: number) {
    const it = items.value[index]
    if (it) it.quantity = Math.max(it.minQty, Math.floor(qty) || it.minQty)
  }
  function remove(index: number) {
    items.value.splice(index, 1)
  }
  function clear() {
    items.value = []
  }
  return { items, count, totalQty, estMin, estMax, add, setQty, remove, clear, open: cartOpen }
}
