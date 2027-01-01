import type { Category, Order, OrderItem, Product, StudioSettings, Transaction, WorkshopPhotos } from '../../shared/types'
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

export function toOrder(r: Record<string, unknown>): Order {
  return {
    id: String(r.id),
    order_code: String(r.order_code),
    order_type: (r.order_type as Order['order_type']) ?? 'catalog',
    customer_name: String(r.customer_name),
    customer_whatsapp: String(r.customer_whatsapp),
    customer_address: String(r.customer_address ?? ''),
    shipping_cost: Number(r.shipping_cost ?? 0),
    title: String(r.title ?? ''),
    material_pref: String(r.material_pref ?? ''),
    quantity: Number(r.quantity ?? 1),
    deadline_date: (r.deadline_date as string | null) ?? null,
    notes: String(r.notes ?? ''),
    reference_image_url: (r.reference_image_url as string | null) ?? null,
    estimated_min: Number(r.estimated_min ?? 0),
    estimated_max: Number(r.estimated_max ?? 0),
    total_amount: r.total_amount == null ? null : Number(r.total_amount),
    production_status: (r.production_status as Order['production_status']) ?? 'baru',
    payment_status: (r.payment_status as Order['payment_status']) ?? 'unpaid',
    paid_amount: Number(r.paid_amount ?? 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    deleted_at: (r.deleted_at as string | null) ?? null,
    items_count: r.items_count == null ? undefined : Number(r.items_count),
  }
}

export function toOrderItem(r: Record<string, unknown>): OrderItem {
  return {
    id: String(r.id),
    order_id: String(r.order_id),
    product_id: (r.product_id as string | null) ?? null,
    product_name: String(r.product_name),
    quantity: Number(r.quantity ?? 1),
    unit_price_min: Number(r.unit_price_min ?? 0),
    unit_price_max: r.unit_price_max == null ? null : Number(r.unit_price_max),
    notes: String(r.notes ?? ''),
    created_at: String(r.created_at),
  }
}

export function toTransaction(r: Record<string, unknown>): Transaction {
  return {
    id: String(r.id),
    order_id: (r.order_id as string | null) ?? null,
    type: r.type === 'expense' ? 'expense' : 'income',
    category: String(r.category ?? ''),
    amount: Number(r.amount ?? 0),
    description: String(r.description ?? ''),
    transaction_date: String(r.transaction_date),
    payment_method: String(r.payment_method ?? 'transfer'),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    deleted_at: (r.deleted_at as string | null) ?? null,
  }
}

export async function loadSettings(db: D1Database): Promise<StudioSettings> {
  const { results } = await db
    .prepare("SELECT key, value FROM studio_settings WHERE key != 'admin_password_hash'")
    .all<{ key: string; value: string }>()
  const map: Record<string, string> = {}
  for (const r of results) map[r.key] = r.value
  let workshop_photos: WorkshopPhotos = { ...DEFAULT_SETTINGS.workshop_photos }
  if (map.workshop_photos_json) {
    try {
      const p = JSON.parse(map.workshop_photos_json) as Partial<WorkshopPhotos>
      workshop_photos = {
        hero: p.hero || workshop_photos.hero,
        fig1: p.fig1 || workshop_photos.fig1,
        fig2: p.fig2 || workshop_photos.fig2,
        fig3: p.fig3 || workshop_photos.fig3,
      }
    } catch {
      /* keep defaults */
    }
  }
  return {
    studio_name: map.studio_name || DEFAULT_SETTINGS.studio_name,
    tagline: map.tagline || DEFAULT_SETTINGS.tagline,
    whatsapp: map.whatsapp || DEFAULT_SETTINGS.whatsapp,
    instagram: map.instagram || DEFAULT_SETTINGS.instagram,
    shopee_url: map.shopee_url || DEFAULT_SETTINGS.shopee_url,
    address: map.address || DEFAULT_SETTINGS.address,
    active_palette: map.active_palette === 'palette-2' ? 'palette-2' : 'palette-1',
    operational_status:
      map.operational_status === 'FULL SLOT' || map.operational_status === 'TUTUP'
        ? map.operational_status
        : 'OPEN ORDER',
    hero_headline: map.hero_headline || DEFAULT_SETTINGS.hero_headline,
    hero_subheadline: map.hero_subheadline || DEFAULT_SETTINGS.hero_subheadline,
    marquee_text: map.marquee_text || DEFAULT_SETTINGS.marquee_text,
    default_lead_time: map.default_lead_time || DEFAULT_SETTINGS.default_lead_time,
    wa_checkout_template: map.wa_checkout_template || DEFAULT_SETTINGS.wa_checkout_template,
    workshop_photos,
    studio_email: map.studio_email || DEFAULT_SETTINGS.studio_email,
    payment_bank_info: map.payment_bank_info || DEFAULT_SETTINGS.payment_bank_info,
    invoice_terms: map.invoice_terms || DEFAULT_SETTINGS.invoice_terms,
  }
}

export const nowIso = () => new Date().toISOString()

