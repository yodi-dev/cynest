export interface StudioSettings {
  studio_name: string
  tagline: string
  whatsapp: string // digits, format 62...
  instagram: string // tanpa @
  address: string
  active_palette: 'palette-1' | 'palette-2'
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string
  badge: string
  lead_time_label: string
  min_order_label: string
  sort_order: number
  updated_at: string
  deleted_at: string | null
}

export interface Product {
  id: string
  category_id: string
  name: string
  slug: string
  summary: string
  description: string
  badge: string
  specs: string[]
  price_min: number
  price_max: number | null
  price_unit: string
  material: string
  lead_time_days: number
  min_order_qty: number
  images: string[] // key R2
  is_featured: boolean
  is_active: boolean
  sort_order: number
  updated_at: string
  deleted_at: string | null
}

export interface CartItem {
  productId: string
  slug: string
  name: string
  image: string | null
  quantity: number
  notes: string
  priceMin: number
  priceMax: number | null
  minQty: number
}

export interface BootstrapPayload {
  settings: StudioSettings
  categories: Category[]
  products: Product[]
}

export const DEFAULT_SETTINGS: StudioSettings = {
  studio_name: 'Cynest Creative Studio',
  tagline: 'Same spirit, different forms.',
  whatsapp: '6281228699985',
  instagram: 'cynest.std',
  address: 'Wanayasa, Banjarnegara · Jawa Tengah',
  active_palette: 'palette-1',
}
