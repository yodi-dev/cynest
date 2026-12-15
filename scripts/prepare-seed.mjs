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
const extraPhotos = [
  ['hobby-display', 'aset/internet-samples/hobby-display.jpg'],
  ['room-decor', 'aset/internet-samples/room-decor.jpg'],
  ['family-pin', 'aset/internet-samples/family-pin.jpg'],
  ['inst-signage', 'aset/internet-samples/inst-signage.jpg'],
  ['wedding-hantaran', 'aset/internet-samples/wedding-hantaran.jpg'],
]
for (const [n, srcPath] of extraPhotos) {
  await sharp(srcPath).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${MEDIA_OUT}/${n}.webp`)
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
  { id: 'cat-hobby', name: 'Hobby Enthusiast', slug: 'hobby-enthusiast', desc: 'Diecast display, music & vinyl charm, coffee coaster, hiking/adventure, & motor/car.', badge: 'HOBBY', lead: '3–5 hari kerja', min: 'Min. 1 pcs', sort: 1 },
  { id: 'cat-decor', name: 'Room Decor', slug: 'room-decor', desc: 'Jam dinding kayu, frame foto meja, frame poster / art print, & lampu hias akrilik LED.', badge: 'DECOR', lead: '4–6 hari kerja', min: 'Min. 1 pcs', sort: 2 },
  { id: 'cat-family', name: 'Family & Bestfriend', slug: 'family-bestfriend', desc: 'Frame foto custom, gantungan kunci karakter/foto, & pin enamel resin untuk orang terdekat.', badge: 'BEST SELLER', lead: '3–5 hari kerja', min: 'Min. 1 pcs', sort: 3 },
  { id: 'cat-institutions', name: 'Institutions', slug: 'institutions', desc: 'Vandel / plakat, medali, jam dinding, frame foto, sign system / papan ruang, papan nama, & ganci.', badge: 'INSTANSI', lead: '5–7 hari kerja', min: 'Satuan / partai', sort: 4 },
  { id: 'cat-wedding', name: 'Gift & Wedding', slug: 'gift-wedding', desc: 'Frame foto mahar & momen, kotak hantaran kayu grafir, & souvenir pernikahan custom.', badge: 'WEDDING', lead: '5–7 hari kerja', min: 'Min. 1 pcs / paket', sort: 5 },
]

const prods = [
  // 01. Hobby Enthusiast
  { id: 'prd-hobby-diecast', cat: 'cat-hobby', name: 'Display Diecast & Motor/Car Custom', slug: 'display-diecast-motor-car', summary: 'Stand akrilik & kayu untuk koleksi diecast, motor, atau mobil favorit.', desc: 'Display stand kombinasi kayu MDF dan akrilik bening dengan grafir nama/logo koleksi diecast, motor, atau mobil.', badge: 'HOBBY', specs: ['Slot diecast 1:64 / 1:43', 'Grafir nama seri & plat nomor'], pmin: 45000, pmax: 95000, material: 'Akrilik 3mm · Kayu MDF', lead: 5, minq: 1, images: img('hobby-display', 'laser-wood'), featured: 0, sort: 1 },
  { id: 'prd-hobby-charm', cat: 'cat-hobby', name: 'Ganci & Charm Music / Coffee / Adventure', slug: 'ganci-charm-hobby', summary: 'Gantungan kunci & coaster tema musik, kopi, dan hiking/adventure.', desc: 'UV print 2 sisi tajam dengan potongan laser mengikuti siluet ilustrasi musik, kopi, atau alam.', badge: 'POPULER', specs: ['Kemasan: Hologram Zip Pouch + Ring Besi', 'Tema: Music, Coffee, Hiking, Otomotif'], pmin: 15000, pmax: null, material: 'Akrilik 3mm · UV Print 2 sisi', lead: 4, minq: 1, images: img('ganci-akrilik', 'ganci-laser'), featured: 1, sort: 2 },

  // 02. Room Decor
  { id: 'prd-decor-clock-lamp', cat: 'cat-decor', name: 'Jam Dinding Kayu & Lampu Hias LED', slug: 'jam-dinding-lampu-hias-led', summary: 'Jam dinding kayu grafir dan lampu hias akrilik LED warm white.', desc: 'Dekorasi kamar estetik: jam dinding kayu MDF/birch presisi dan lampu tidur akrilik grafir laser dengan base kayu LED.', badge: 'DECOR', specs: ['Mesin jam sweep (tidak berisik)', 'Lampu LED warm white USB'], pmin: 85000, pmax: 165000, material: 'Kayu MDF · Akrilik Grafir · LED', lead: 5, minq: 1, images: img('room-decor', 'laser-wood'), featured: 0, sort: 3 },
  { id: 'prd-decor-frame', cat: 'cat-decor', name: 'Frame Foto & Poster Art Print', slug: 'frame-foto-poster-art-print', summary: 'Frame meja & dinding kayu MDF untuk foto atau art print kamar.', desc: 'Standing frame & wall frame kayu MDF dengan cetak foto atau poster art print sesuai tema ruanganmu.', badge: 'CUSTOM NAMA', specs: ['Tersedia ukuran meja & dinding', 'Grafir nama / quote opsional'], pmin: 45000, pmax: 110000, material: 'Kayu MDF · Cetak Foto', lead: 5, minq: 1, images: img('frame-foto'), featured: 1, sort: 4 },

  // 03. Family & Bestfriend
  { id: 'prd-family-ganci', cat: 'cat-family', name: 'Ganci Kayu & Frame Foto Custom', slug: 'ganci-kayu-frame-custom', summary: 'Foto orang terdekat dalam frame kayu mini bertema IG atau charm 3D.', desc: 'Frame kayu MDF ukir laser dengan slot foto glossy, charm 3D lucu, lengkap dengan ring dan hologram pouch.', badge: 'BEST SELLER', specs: ['Slot foto cetak glossy', 'Cocok untuk kado sahabat & keluarga'], pmin: 18000, pmax: 25000, material: 'Kayu MDF · Ukir Laser', lead: 4, minq: 1, images: img('ganci-kayu-frame', 'ganci-kayu-charm'), featured: 1, sort: 5 },
  { id: 'prd-family-pin', cat: 'cat-family', name: 'Pin Enamel Resin Custom', slug: 'pin-enamel-resin-custom', summary: 'Pin karakter, ilustrasi, atau inisial dengan lapisan resin mengkilap.', desc: 'Pin custom dengan cetak detail tajam dan finishing resin bening anti gores untuk tas, jaket, atau hadiah.', badge: 'BARU', specs: ['Finishing resin glossy', 'Peniti / pengait besi kuat'], pmin: 15000, pmax: 25000, material: 'Akrilik / Logam · Resin', lead: 4, minq: 1, images: img('family-pin', 'ganci-pouch'), featured: 0, sort: 6 },

  // 04. Institutions
  { id: 'prd-inst-plakat', cat: 'cat-institutions', name: 'Vandel / Plakat & Medali Instansi', slug: 'vandel-plakat-medali-instansi', summary: 'Plakat wisuda, penghargaan instansi, dan medali acara custom.', desc: 'Plakat kayu solid finishing doff + emblem resin/akrilik, serta medali lanyard untuk sekolah, kampus, & instansi.', badge: 'INSTANSI', specs: ['Emblem logo instansi resin / akrilik', 'Bisa satuan maupun partai event'], pmin: 85000, pmax: null, material: 'Kayu solid · Resin · Akrilik', lead: 6, minq: 1, images: img('plakat-wisuda', 'medali-craft'), featured: 0, sort: 7 },
  { id: 'prd-inst-sign', cat: 'cat-institutions', name: 'Sign System, Papan Ruang & Papan Nama', slug: 'sign-system-papan-ruang-nama', summary: 'Papan nama meja, papan ruang kantor/sekolah, & sign system grafir.', desc: 'Papan penunjuk ruang, papan info, dan papan nama meja berbahan kayu atau akrilik dengan grafir & cutting presisi.', badge: 'CUSTOM QUOTE', specs: ['Tersedia model tempel dinding & stand meja', 'Desain sesuai identitas instansi'], pmin: 55000, pmax: 150000, material: 'Kayu · Akrilik · Laser Engrave', lead: 5, minq: 1, images: img('inst-signage'), featured: 0, sort: 8 },

  // 05. Gift & Wedding
  { id: 'prd-wedding-hantaran', cat: 'cat-wedding', name: 'Kotak Hantaran Kayu & Frame Mahar', slug: 'kotak-hantaran-kayu-frame-mahar', summary: 'Kotak cincin/hantaran kayu grafir nama pengantin & frame foto momen.', desc: 'Kotak hantaran & ring box kayu dengan ukiran floral serta nama/tanggal pernikahan, dipadukan frame foto custom.', badge: 'WEDDING', specs: ['Grafir nama pasangan & tanggal', 'Kunci pengait kuningan klasik'], pmin: 95000, pmax: 250000, material: 'Kayu solid · Laser Engrave', lead: 6, minq: 1, images: img('wedding-hantaran', 'frame-foto'), featured: 0, sort: 9 },
  { id: 'prd-wedding-souvenir', cat: 'cat-wedding', name: 'Souvenir Pernikahan Custom', slug: 'souvenir-pernikahan-custom', summary: 'Ganci kayu/akrilik, coaster, atau tag souvenir dengan kemasan rapi.', desc: 'Paket souvenir pernikahan custom desain inisial pengantin lengkap dengan kemasan hologram pouch atau kartu ucapan.', badge: 'MIN. 20 PCS', specs: ['Free desain kartu ucapan / tag', 'Kemasan rapi siap bagikan'], pmin: 8000, pmax: 15000, material: 'Kayu MDF · Akrilik', lead: 7, minq: 20, images: img('ganci-pouch', 'ganci-kayu-charm'), featured: 0, sort: 10 },
]

const L = []
L.push('-- Dihasilkan oleh scripts/prepare-seed.mjs (idempoten)')
L.push(`UPDATE products SET deleted_at = ${q(now)} WHERE id IN ('prd-ganci-akrilik','prd-ganci-kayu-frame','prd-ganci-charm','prd-frame-meja','prd-plakat','prd-medali');`)
L.push(`UPDATE categories SET deleted_at = ${q(now)} WHERE id IN ('cat-ganci','cat-frame','cat-plakat','cat-souvenir');`)
for (const [k, v] of Object.entries({ studio_name: 'Cynest Creative Studio', tagline: 'Same spirit, different forms.', whatsapp: '6281228699985', instagram: 'cynest.std', address: 'Wanayasa, Banjarnegara · Jawa Tengah', active_palette: 'palette-1' })) {
  L.push(`INSERT OR IGNORE INTO studio_settings (key,value,updated_at) VALUES (${q(k)},${q(v)},${q(now)});`)
}
for (const c of cats) {
  L.push(`INSERT OR REPLACE INTO categories (id,name,slug,description,badge,lead_time_label,min_order_label,sort_order,created_at,updated_at,deleted_at) VALUES (${q(c.id)},${q(c.name)},${q(c.slug)},${q(c.desc)},${q(c.badge)},${q(c.lead)},${q(c.min)},${c.sort},${q(now)},${q(now)},NULL);`)
}
for (const p of prods) {
  L.push(`INSERT OR REPLACE INTO products (id,category_id,name,slug,summary,description,badge,specs_json,price_min,price_max,price_unit,material,lead_time_days,min_order_qty,images_json,is_featured,is_active,sort_order,created_at,updated_at,deleted_at) VALUES (${q(p.id)},${q(p.cat)},${q(p.name)},${q(p.slug)},${q(p.summary)},${q(p.desc)},${q(p.badge)},${q(JSON.stringify(p.specs))},${p.pmin},${p.pmax ?? 'NULL'},'pcs',${q(p.material)},${p.lead},${p.minq},${q(p.images)},${p.featured},1,${p.sort},${q(now)},${q(now)},NULL);`)
}
writeFileSync('seed-out/seed.sql', L.join('\n') + '\n')
console.log('✓ seed-out/seed.sql')
