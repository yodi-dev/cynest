export class ValidationError extends Error {
  constructor(public field: string, message: string) {
    super(message)
  }
}

/** Label ramah-pengguna untuk nama field di pesan validasi. */
const FIELD_LABELS: Record<string, string> = {
  account_info: 'Detail rekening', active_palette: 'Palet warna', address: 'Alamat', amount: 'Nominal', badge: 'Badge',
  category: 'Kategori', category_id: 'Kategori', customer_address: 'Alamat pelanggan', customer_name: 'Nama pelanggan',
  customer_whatsapp: 'Nomor WhatsApp', deadline_date: 'Tanggal deadline', default_lead_time: 'Estimasi pengerjaan standar',
  description: 'Deskripsi', hero_headline: 'Judul hero', hero_subheadline: 'Subjudul hero', instagram: 'Instagram',
  invoice_terms: 'Syarat & ketentuan invoice', lead_time_days: 'Estimasi (hari kerja)', lead_time_label: 'Label estimasi',
  marquee_text: 'Teks berjalan', material: 'Bahan', material_pref: 'Preferensi bahan', min_order_label: 'Label min. order',
  min_order_qty: 'Min. order', name: 'Nama', notes: 'Catatan', operational_status: 'Status operasional', order_id: 'Order',
  payment_bank_info: 'Info rekening', payment_method: 'Metode pembayaran', price_max: 'Harga maks', price_min: 'Harga mulai',
  price_unit: 'Satuan harga', product_id: 'Produk', product_name: 'Nama barang', production_status: 'Status produksi', quantity: 'Jumlah', unit_price: 'Harga satuan',
  reference_image_url: 'Gambar referensi', shipping_cost: 'Ongkir', shopee_url: 'Link toko Shopee', sort_order: 'Urutan', specs: 'Spesifikasi',
  studio_email: 'Email studio', studio_name: 'Nama studio', summary: 'Ringkasan', tagline: 'Tagline', title: 'Judul',
  total_amount: 'Total harga', transaction_date: 'Tanggal transaksi', type: 'Jenis', wa_checkout_template: 'Template pesan WA',
  whatsapp: 'Nomor WhatsApp', 'workshop_photos.hero': 'Foto hero', 'workshop_photos.fig1': 'Foto workshop 1',
  'workshop_photos.fig2': 'Foto workshop 2', 'workshop_photos.fig3': 'Foto workshop 3', images: 'Foto',
}
export const fieldLabel = (f: string) => FIELD_LABELS[f] ?? f
export function str(v: unknown, field: string, opts: { max?: number; required?: boolean } = {}): string {
  const s = typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim()
  if (opts.required && !s) throw new ValidationError(field, `${fieldLabel(field)} wajib diisi`)
  if (s.length > (opts.max ?? 500)) throw new ValidationError(field, `${fieldLabel(field)} terlalu panjang (maks ${opts.max ?? 500} karakter)`)
  return s
}

export function int(v: unknown, field: string, opts: { min?: number; max?: number; fallback?: number } = {}): number {
  if ((v === undefined || v === null || v === '') && opts.fallback !== undefined) return opts.fallback
  const n = Number(v)
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new ValidationError(field, `${fieldLabel(field)} harus berupa angka bulat`)
  if (n < (opts.min ?? 0)) throw new ValidationError(field, `${fieldLabel(field)} minimal ${opts.min ?? 0}`)
  if (n > (opts.max ?? 1_000_000_000)) throw new ValidationError(field, `${fieldLabel(field)} terlalu besar`)
  return n
}

export function bool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true'
}

export function strList(v: unknown, field: string, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(v)) return []
  if (v.length > maxItems) throw new ValidationError(field, `${fieldLabel(field)} maksimal ${maxItems} item`)
  return v.map((x) => str(x, field, { max: maxLen })).filter(Boolean)
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'item'
  )
}

const MEDIA_KEY_RE = /^(products|references)\/[A-Za-z0-9_\-./]+\.(webp|jpe?g|png)$/
export function mediaKey(v: unknown): string {
  const s = String(v ?? '')
  if (!MEDIA_KEY_RE.test(s) || s.includes('..')) throw new ValidationError('images', 'Key gambar tidak valid')
  return s
}

export function optionalHttpUrl(v: unknown, field: string, max = 300): string {
  const raw = str(v, field, { max })
  if (!raw) return ''
  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw) ? raw : `https://${raw}`
  let url: URL
  try {
    url = new URL(candidate)
  } catch {
    throw new ValidationError(field, `${fieldLabel(field)} harus berupa tautan http/https yang valid`)
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname.includes('.')) {
    throw new ValidationError(field, `${fieldLabel(field)} harus berupa tautan http/https yang valid`)
  }
  return candidate
}
