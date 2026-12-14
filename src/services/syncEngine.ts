import { ref } from 'vue'
import { db } from '@/db/dexie'
import { api, ApiError } from '@/lib/api'
import type { Product } from '@shared/types'

export const pendingCount = ref(0)
export const syncing = ref(false)

export async function refreshPending() {
  pendingCount.value = await db.sync_queue.count()
}

let running = false
/** Kirim antrean offline ke server (berurutan). Berhenti bila jaringan putus. */
export async function flushQueue(): Promise<void> {
  if (running || !navigator.onLine) return
  running = true
  syncing.value = true
  try {
    const items = await db.sync_queue.orderBy('createdAt').toArray()
    for (const it of items) {
      try {
        if (it.action === 'create') {
          const saved = await api.post<Product>('/api/admin/products', it.payload)
          await db.products.delete(it.entityId)
          await db.products.put(saved)
        } else if (it.action === 'update') {
          const saved = await api.put<Product>(`/api/admin/products/${it.entityId}`, it.payload)
          await db.products.put(saved)
        } else {
          await api.del(`/api/admin/products/${it.entityId}`)
        }
        await db.sync_queue.delete(it.localId!)
      } catch (e) {
        if (e instanceof ApiError && e.status !== 401) {
          await db.sync_queue.update(it.localId!, { status: 'failed', error: e.message })
          continue
        }
        break // offline / 401 — coba lagi nanti
      }
    }
  } finally {
    running = false
    syncing.value = false
    await refreshPending()
  }
}

export function startSyncEngine() {
  refreshPending()
  window.addEventListener('online', () => void flushQueue())
  void flushQueue()
}
