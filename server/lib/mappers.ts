import type { Category, Product, StudioSettings } from '../../shared/types'
import { DEFAULT_SETTINGS } from '../../shared/types'

function parseJsonArray(s: unknown): string[] {
  try {
    const v = JSON.parse(String(s ?? '[]'))
    return Array.isArray(v) ? v.map(String) : []
  } catch {
    return []
  }
}

export function toCategory(r: Record<string, unknown>): Category {
  return {
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description ?? ''),
    badge: String(r.badge ?? ''),
    lead_time_label: String(r.lead_time_label ?? ''),
    min_order_label: String(r.min_order_label ?? ''),
    sort_order: Number(r.sort_order ?? 0),
    updated_at: String(r.updated_at),
    deleted_at: (r.deleted_at as string | null) ?? null,
  }
}

export function toProduct(r: Record<string, unknown>): Product {
  return {
    id: String(r.id),
    category_id: String(r.category_id),
    name: String(r.name),
    slug: String(r.slug),
    summary: String(r.summary ?? ''),
    description: String(r.description ?? ''),
    badge: String(r.badge ?? ''),
    specs: parseJsonArray(r.specs_json),
    price_min: Number(r.price_min ?? 0),
    price_max: r.price_max == null ? null : Number(r.price_max),
    price_unit: String(r.price_unit ?? 'pcs'),
    material: String(r.material ?? ''),
    lead_time_days: Number(r.lead_time_days ?? 3),
    min_order_qty: Number(r.min_order_qty ?? 1),
    images: parseJsonArray(r.images_json),
    is_featured: Number(r.is_featured) === 1,
    is_active: Number(r.is_active) === 1,
    sort_order: Number(r.sort_order ?? 0),
    updated_at: String(r.updated_at),
    deleted_at: (r.deleted_at as string | null) ?? null,
  }
}

export async function loadSettings(db: D1Database): Promise<StudioSettings> {
  const { results } = await db.prepare('SELECT key, value FROM studio_settings').all<{ key: string; value: string }>()
  const out: Record<string, string> = { ...DEFAULT_SETTINGS }
  for (const r of results) out[r.key] = r.value
  return out as unknown as StudioSettings
}

export const nowIso = () => new Date().toISOString()

