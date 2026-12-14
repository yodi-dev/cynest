import Dexie, { type Table } from 'dexie'
import type { Category, Product } from '@shared/types'

export interface SettingRow {
  key: string
  value: unknown
  updated_at: string
}
export interface SyncQueueRow {
  localId?: number
  entity: 'product' | 'category'
  entityId: string
  action: 'create' | 'update' | 'delete'
  payload: unknown
  status: 'pending' | 'failed'
  error?: string
  createdAt: string
}

class CynestDB extends Dexie {
  studio_settings!: Table<SettingRow, string>
  categories!: Table<Category, string>
  products!: Table<Product, string>
  sync_queue!: Table<SyncQueueRow, number>

  constructor() {
    super('cynest')
    // Aturan: perubahan skema berikutnya wajib menaikkan version(N) tanpa menghapus store lama.
    this.version(1).stores({
      studio_settings: 'key, updated_at',
      categories: 'id, slug, sort_order, updated_at, deleted_at',
      products: 'id, category_id, slug, is_featured, is_active, updated_at, deleted_at',
      sync_queue: '++localId, entity, entityId, action, status, createdAt',
    })
  }
}

export const db = new CynestDB()
