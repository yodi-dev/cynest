import { db } from '@/db/dexie'
import { api, ApiError, OfflineError } from '@/lib/api'
import type { Category, Product } from '@shared/types'

export type ProductInput = Omit<Product, 'id' | 'slug' | 'updated_at' | 'deleted_at'>
export type CategoryInput = Pick<Category, 'name' | 'description' | 'badge' | 'lead_time_label' | 'min_order_label' | 'sort_order'>

export interface AdminCatalog {
  categories: Category[]
  products: Product[]
  fromCache: boolean
}

const isOffline = (e: unknown) => e instanceof OfflineError || !navigator.onLine

export async function loadAdminCatalog(): Promise<AdminCatalog> {
  try {
    const [categories, products] = await Promise.all([
      api.get<Category[]>('/api/admin/categories'),
      api.get<Product[]>('/api/admin/products'),
    ])
    // Pertahankan perubahan lokal yang belum tersinkron (draft offline)
    const pending = await db.sync_queue.where('status').anyOf('pending', 'failed').count()
    if (pending === 0) {
      await db.transaction('rw', db.categories, db.products, async () => {
        await db.categories.clear()
        await db.products.clear()
        await db.categories.bulkPut(categories)
        await db.products.bulkPut(products)
      })
      return { categories, products, fromCache: false }
    }
  } catch (e) {
    if (e instanceof ApiError) throw e
  }
  const [categories, products] = await Promise.all([
    db.categories.filter((c) => !c.deleted_at).sortBy('sort_order'),
    db.products.filter((p) => !p.deleted_at).sortBy('sort_order'),
  ])
  return { categories, products, fromCache: true }
}

async function enqueue(entityId: string, action: 'create' | 'update' | 'delete', payload: unknown) {
  const existing = await db.sync_queue.where('entityId').equals(entityId).filter((r) => r.entity === 'product').toArray()
  const created = existing.find((r) => r.action === 'create')
  if (created) {
    if (action === 'delete') {
      await db.sync_queue.bulkDelete(existing.map((r) => r.localId!))
      return
    }
    await db.sync_queue.update(created.localId!, { payload, status: 'pending' })
    return
  }
  // gabungkan update berurutan menjadi satu
  const pendingUpdate = existing.find((r) => r.action === 'update')
  if (pendingUpdate && action !== 'delete') {
    await db.sync_queue.update(pendingUpdate.localId!, { payload, status: 'pending' })
    return
  }
  await db.sync_queue.add({ entity: 'product', entityId, action, payload, status: 'pending', createdAt: new Date().toISOString() })
}

export async function saveProduct(input: ProductInput, id?: string): Promise<Product> {
  try {
    const saved = id
      ? await api.put<Product>(`/api/admin/products/${id}`, input)
      : await api.post<Product>('/api/admin/products', input)
    await db.products.put(saved)
    return saved
  } catch (e) {
    if (!isOffline(e)) throw e
    const now = new Date().toISOString()
    const localId = id ?? `local-${crypto.randomUUID()}`
    const prev = id ? await db.products.get(id) : undefined
    const row: Product = {
      ...input,
      id: localId,
      slug: prev?.slug ?? localId,
      updated_at: now,
      deleted_at: null,
    }
    await db.products.put(row)
    await enqueue(localId, id && !id.startsWith('local-') ? 'update' : 'create', input)
    return row
  }
}

export async function removeProduct(id: string): Promise<void> {
  try {
    if (!id.startsWith('local-')) await api.del(`/api/admin/products/${id}`)
    await db.products.delete(id)
    await db.sync_queue.where('entityId').equals(id).delete()
  } catch (e) {
    if (!isOffline(e)) throw e
    await db.products.delete(id)
    await enqueue(id, 'delete', null)
  }
}

// Kategori: wajib online (jarang diubah)
export async function saveCategory(input: CategoryInput, id?: string): Promise<Category> {
  const saved = id
    ? await api.put<Category>(`/api/admin/categories/${id}`, input)
    : await api.post<Category>('/api/admin/categories', input)
  await db.categories.put(saved)
  return saved
}

export async function removeCategory(id: string): Promise<void> {
  await api.del(`/api/admin/categories/${id}`)
  await db.categories.delete(id)
}
