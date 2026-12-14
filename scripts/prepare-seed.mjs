import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const SRC = 'aset/FOTO-clean'
const MEDIA_OUT = 'seed-out/media/products/seed'
mkdirSync(MEDIA_OUT, { recursive: true })
mkdirSync('public/img', { recursive: true })

// 1) Foto produk -> WebP untuk R2
const productPhotos = ['frame-foto', 'ganci-akrilik', 'ganci-kayu-charm', 'ganci-kayu-frame', 'ganci-laser', 'ganci-pouch', 'medali-craft', 'plakat-wisuda', 'laser-wood']
for (const n of productPhotos) {
  await sharp(`${SRC}/${n}.png`).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${MEDIA_OUT}/${n}.webp`)
  console.log('✓ media', n)
}

// 2) Foto landing -> public/img
for (const n of ['hero-workshop', 'studio-chaos', 'workspace-design', 'laser-wood', 'plakat-wisuda']) {
  await sharp(`${SRC}/${n}.png`).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toFile(`public/img/${n}.webp`)
  console.log('✓ img', n)
}

// 3) seed.sql
const now = new Date().toISOString()
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const img = (...names) => JSON.stringify(names.map((n) => `products/seed/${n}.webp`))

const cats = [
  { id: 'cat-ganci', name: 'Gantungan Kunci (Ganci)', slug: 'gantungan-kunci', desc: 'Akrilik UV 2 sisi, kayu MDF ukir laser, frame mini & charm 3D + hologram zip pouch.', badge: 'BEST SELLER', lead: '3–5 hari kerja', min: 'Min. 1 pcs', sort: 1 },
  { id: 'cat-frame', name: 'Frame Foto Meja & Pajangan', slug: 'frame-foto', desc: 'Standing frame kayu MDF tema IG/Pinterest dengan grafir nama, tanggal & foto.', badge: 'CUSTOM NAMA', lead: '4–6 hari kerja', min: 'Min. 1 pcs', sort: 2 },
  { id: 'cat-plakat', name: 'Plakat Wisuda & Penghargaan', slug: 'plakat-penghargaan', desc: 'Plakat kayu solid finishing + emblem resin logo instansi atau akrilik laser elegan.', badge: 'CUSTOM QUOTE', lead: '5–7 hari kerja', min: 'Satuan / partai', sort: 3 },
  { id: 'cat-souvenir', name: 'Souvenir & Medali Event', slug: 'souvenir-medali', desc: 'Medali kayu lanyard custom, name tag, dan paket merchandise komunitas atau acara.', badge: 'MIN. 10 PCS', lead: '4–7 hari kerja', min: 'Min. 10 pcs', sort: 4 },
]

const prods = [
  { id: 'prd-ganci-akrilik', cat: 'cat-ganci', name: 'Ganci Akrilik Karakter Custom', slug: 'ganci-akrilik-karakter-custom', summary: 'Bebas bentuk, ukuran dan ilustrasi kamu sendiri.', desc: 'UV print 2 sisi tajam dengan potongan laser mengikuti siluet gambarmu. Sudah termasuk ring besi tebal & hologram zip pouch.', badge: 'BEST SELLER', specs: ['Kemasan: Hologram Zip Pouch + Ring Besi Tebal', 'Custom: Bebas bentuk, ukuran & ilustrasi sendiri'], pmin: 15000, pmax: null, material: 'Akrilik 3mm · UV Print 2 sisi · Laser Die-Cut', lead: 4, minq: 1, images: img('ganci-akrilik', 'ganci-pouch', 'ganci-laser'), featured: 1, sort: 1 },
  { id: 'prd-ganci-kayu-frame', cat: 'cat-ganci', name: 'Ganci Kayu Frame IG / Pinterest', slug: 'ganci-kayu-frame-ig-pinterest', summary: 'Foto kamu dalam frame kayu bertema IG atau Pinterest.', desc: 'Frame kayu MDF ukir laser dengan slot foto, lengkap dengan ring dan tali manik.', badge: '', specs: ['Slot foto cetak glossy', 'Ukir laser tema IG / Pinterest'], pmin: 18000, pmax: null, material: 'Kayu MDF · Ukir Laser', lead: 4, minq: 1, images: img('ganci-kayu-frame'), featured: 1, sort: 2 },
  { id: 'prd-ganci-charm', cat: 'cat-ganci', name: 'Ganci Kayu Charm 3D + Hologram Pouch', slug: 'ganci-kayu-charm-3d', summary: 'Frame foto ukir laser + charm kucing, lebah, atau bunga timbul.', desc: 'Frame kayu dengan charm 3D timbul dan kemasan hologram zip pouch.', badge: '', specs: ['Charm 3D pilihan', 'Kemasan hologram pouch'], pmin: 22000, pmax: null, material: 'Kayu MDF · Charm 3D', lead: 5, minq: 1, images: img('ganci-kayu-charm', 'ganci-pouch'), featured: 1, sort: 3 },
  { id: 'prd-frame-meja', cat: 'cat-frame', name: 'Frame Foto Meja Kayu Instagram', slug: 'frame-foto-meja-instagram', summary: 'Pajangan meja bertema feed Instagram.', desc: 'Standing frame kayu MDF dengan desain feed Instagram, grafir nama, tanggal & foto.', badge: 'CUSTOM NAMA', specs: ['Grafir nama & tanggal', 'Ukuran meja'], pmin: 45000, pmax: null, material: 'Kayu MDF · Cetak Foto', lead: 5, minq: 1, images: img('frame-foto'), featured: 1, sort: 4 },
  { id: 'prd-plakat', cat: 'cat-plakat', name: 'Plakat Kayu & Akrilik Wisuda / Instansi', slug: 'plakat-kayu-akrilik-wisuda', summary: 'Plakat penghargaan dengan finishing rapi.', desc: 'Plakat kayu solid finishing doff + emblem resin logo instansi atau akrilik laser elegan.', badge: 'CUSTOM QUOTE', specs: ['Emblem logo resin / akrilik', 'Cetak teks & logo sesuai brief'], pmin: 85000, pmax: null, material: 'Kayu solid · Resin · Akrilik', lead: 6, minq: 1, images: img('plakat-wisuda', 'laser-wood'), featured: 0, sort: 5 },
  { id: 'prd-medali', cat: 'cat-souvenir', name: 'Medali Kayu Custom Lanyard Event', slug: 'medali-kayu-custom-lanyard', summary: 'Medali kayu untuk lomba, fun run, dan acara komunitas.', desc: 'Medali kayu ukir/potong laser dengan lanyard custom sesuai tema acara.', badge: 'MIN. 10 PCS', specs: ['Lanyard custom warna', 'Ukir laser logo acara'], pmin: 20000, pmax: null, material: 'Kayu · Lanyard Satin', lead: 6, minq: 10, images: img('medali-craft'), featured: 0, sort: 6 },
]

const L = []
L.push('-- Dihasilkan oleh scripts/prepare-seed.mjs (idempoten)')
for (const [k, v] of Object.entries({ studio_name: 'Cynest Creative Studio', tagline: 'Same spirit, different forms.', whatsapp: '6281228699985', instagram: 'cynest.std', address: 'Wanayasa, Banjarnegara · Jawa Tengah', active_palette: 'palette-1' })) {
  L.push(`INSERT OR IGNORE INTO studio_settings (key,value,updated_at) VALUES (${q(k)},${q(v)},${q(now)});`)
}
for (const c of cats) {
  L.push(`INSERT OR REPLACE INTO categories (id,name,slug,description,badge,lead_time_label,min_order_label,sort_order,created_at,updated_at) VALUES (${q(c.id)},${q(c.name)},${q(c.slug)},${q(c.desc)},${q(c.badge)},${q(c.lead)},${q(c.min)},${c.sort},${q(now)},${q(now)});`)
}
for (const p of prods) {
  L.push(`INSERT OR REPLACE INTO products (id,category_id,name,slug,summary,description,badge,specs_json,price_min,price_max,price_unit,material,lead_time_days,min_order_qty,images_json,is_featured,is_active,sort_order,created_at,updated_at) VALUES (${q(p.id)},${q(p.cat)},${q(p.name)},${q(p.slug)},${q(p.summary)},${q(p.desc)},${q(p.badge)},${q(JSON.stringify(p.specs))},${p.pmin},${p.pmax ?? 'NULL'},'pcs',${q(p.material)},${p.lead},${p.minq},${q(p.images)},${p.featured},1,${p.sort},${q(now)},${q(now)});`)
}
writeFileSync('seed-out/seed.sql', L.join('\n') + '\n')
console.log('✓ seed-out/seed.sql')
