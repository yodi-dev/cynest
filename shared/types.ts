export type OperationalStatus = 'OPEN ORDER' | 'FULL SLOT' | 'TUTUP'

export interface WorkshopPhotos {
  hero: string
  fig1: string
  fig2: string
  fig3: string
}

export interface StudioSettings {
  studio_name: string
  tagline: string
  whatsapp: string // digits, format 62...
  instagram: string // tanpa @
  shopee_url: string
  address: string
  active_palette: 'palette-1' | 'palette-2'
  operational_status: OperationalStatus
  hero_headline: string
  hero_subheadline: string
  marquee_text: string
  default_lead_time: string
  wa_checkout_template: string
  workshop_photos: WorkshopPhotos
  studio_email: string
  payment_bank_info: string
  invoice_terms: string
}

export const PAYMENT_METHOD_TYPES = ['bank', 'ewallet', 'qris', 'cash', 'other'] as const
export type PaymentMethodType = (typeof PAYMENT_METHOD_TYPES)[number]
export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  bank: 'Transfer Bank',
  ewallet: 'E-Wallet',
  qris: 'QRIS',
  cash: 'Tunai',
  other: 'Lainnya',
}

export interface PaymentMethod {
  id: string
  name: string
  type: PaymentMethodType
  account_info: string
  is_active: boolean
  sort_order: number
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

export type ProductionStatus = 'baru' | 'desain_acc' | 'produksi' | 'selesai' | 'batal'
export type PaymentStatus = 'unpaid' | 'dp' | 'paid'
export type OrderType = 'catalog' | 'custom'

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  quantity: number
  unit_price_min: number
  unit_price_max: number | null
  notes: string
  created_at: string
}

export interface Order {
  id: string
  order_code: string
  order_type: OrderType
  customer_name: string
  customer_whatsapp: string
  customer_address: string
  shipping_cost: number
  title: string
  material_pref: string
  quantity: number
  deadline_date: string | null
  notes: string
  reference_image_url: string | null
  estimated_min: number
  estimated_max: number
  total_amount: number | null
  production_status: ProductionStatus
  payment_status: PaymentStatus
  paid_amount: number
  created_at: string
  updated_at: string
  deleted_at: string | null
  items_count?: number
}

export interface Transaction {
  id: string
  order_id: string | null
  type: 'income' | 'expense'
  category: string
  amount: number
  description: string
  transaction_date: string
  payment_method: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface OrderDetail extends Order {
  items: OrderItem[]
  transactions: Transaction[]
}

export interface FinanceSummary {
  month: string
  total_income: number
  total_expense: number
  net_profit: number
  margin_percent: number
  income_count: number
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
  shopee_url: '',
  address: 'Wanayasa, Banjarnegara · Jawa Tengah',
  active_palette: 'palette-1',
  operational_status: 'OPEN ORDER',
  hero_headline: 'Creative ideas. Tangible creations.',
  hero_subheadline:
    'Dari ide mentah jadi karya nyata — ganci akrilik & kayu, frame meja, plakat wisuda, sampai souvenir custom satuan maupun event.',
  marquee_text: 'SAME SPIRIT, DIFFERENT FORMS   •   WANAYASA STUDIO',
  default_lead_time: '3–7 Hari Kerja · ACC Desain & DP via WA',
  wa_checkout_template: 'Halo Cynest Creative Studio! Saya mau konfirmasi pesanan:',
  workshop_photos: {
    hero: '/img/hero-workshop.webp',
    fig1: '/img/plakat-wisuda.webp',
    fig2: '/img/workspace-design.webp',
    fig3: '/img/laser-wood.webp',
  },
  studio_email: 'cynest.std@gmail.com',
  payment_bank_info: 'BRI ID : 6612 0101 7503 533\nName : HARI SETIAWAN',
  invoice_terms: 'Jika ada complain, barang rusak atau tidak sesuai, silahkan contact cynest studio untuk konfirmasi & ditindaklanjuti.',
}
