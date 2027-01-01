import { db } from '@/db/dexie'
import { api } from '@/lib/api'
import type { BootstrapPayload, Category, Product, StudioSettings } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

/** Baca cache lokal (cepat/offline). */
export async function readCachedCatalog(): Promise<BootstrapPayload | null> {
  const [s, categories, products] = await Promise.all([
    db.studio_settings.get('settings'),
    db.categories.filter((c) => !c.deleted_at).sortBy('sort_order'),
    db.products.filter((p) => !p.deleted_at && p.is_active).sortBy('sort_order'),
  ])
  if (!s && !categories.length && !products.length) return null
  return { settings: { ...DEFAULT_SETTINGS, ...(s?.value as Partial<StudioSettings> | undefined) }, categories, products }
}

/** Ambil dari server lalu perbarui cache (data publik = hanya yang aktif). */
export async function fetchPublicCatalog(): Promise<BootstrapPayload> {
  const data = await api.get<BootstrapPayload>('/api/public/bootstrap')
  await db.transaction('rw', db.studio_settings, db.categories, db.products, async () => {
    await db.studio_settings.put({ key: 'settings', value: data.settings, updated_at: new Date().toISOString() })
    await db.categories.clear()
    await db.products.clear()
    await db.categories.bulkPut(data.categories)
    await db.products.bulkPut(data.products)
  })
  return data
}

export type { Category, Product }
