# Arsitektur Sistem & Spesifikasi Teknis — Cynest Creative Studio

Dokumen ini merupakan hasil **Fase 1 (Finalisasi Brand & Scope)** dan **Fase 2 (Arsitektur Sistem, Sitemap, User Flow & Skema Data)** berdasarkan [PROJECT_PLAN.md](file:///d:/Freelance/web-hari/PROJECT_PLAN.md).

---

## 1. Identitas Brand Final (Hasil Fase 1)

| Atribut | Nilai Terkunci |
| :--- | :--- |
| **Nama Studio** | Cynest Creative Studio |
| **WhatsApp Bisnis** | `+62 812-2869-9985` (`https://wa.me/6281228699985`) |
| **Instagram** | `@cynest.std` (`https://instagram.com/cynest.std`) |
| **Domisili** | Wanayasa, Banjarnegara, Jawa Tengah |
| **Esensi Brand** | *Creative ideas. Tangible creations.* (Desain, craft, dan creative production) |
| **Tagline** | *SAME SPIRIT, DIFFERENT FORMS.* / *A LITTLE SPACE, A LOT OF IDEAS.* |
| **Brand Values** | `CREATIVE` · `INDUSTRIAL` · `PLAYFUL` · `EXPERIMENTAL` · `APPROACHABLE` |
| **3 Pilar Layanan** | **Ruang Kreatif** · **Custom Produk** · **Desain & Ilustrasi** |

### Aset Logo Vektor (`aset/svg/`)
Logo di `aset/svg/` menggunakan geometri vektor asli hasil ekspor Illustrator dari `aset/SVG-20261213T134853Z-1-001/`:
- [cynest-mark.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-mark.svg) — Emblem saja (`fill="currentColor"`, untuk watermark & favicon/app icon).
- [cynest-logo.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo.svg) — Emblem + wordmark `CYNEST` (`fill="currentColor"`).
- [cynest-logo-full.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo-full.svg) — Emblem + `CYNEST` + `Creative Studio` (`fill="currentColor"`).
- [cynest-logo-lime-white.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo-lime-white.svg) — Varian resmi *two-tone* (`#D7E030` + subtitle `#FFFFFF`) untuk latar `#0F5D53`.
- [cynest-logo-pine.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo-pine.svg) — Varian resmi Deep Pine Teal (`#0F5D53`) untuk latar cream/putih.
- [cynest-logo-ink.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo-ink.svg) — Varian resmi Rich Ink (`#231F20`).
- [cynest-logo-white.svg](file:///d:/Freelance/web-hari/aset/svg/cynest-logo-white.svg) — Varian resmi Putih (`#FFFFFF`) untuk latar gelap.

---

## 2. Design System Tokens (Palet 01 Prioritas + Palet 02 Alternatif)

### Tipografi (Opsi A — Modern Craft & Expressive)
- **Display / Headline:** `Bricolage Grotesque` (weights `600`, `700`, `800`)
- **Body & Dashboard UI:** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`) + `font-variant-numeric: tabular-nums` pada angka harga, DP, omzet, dan profit.

### Palet 01 — Prioritas Utama (`data-palette="palette-1"`)
Menggunakan kode HEX resmi dari [HEXA COLOR THEME.txt](file:///d:/Freelance/web-hari/aset/HEXA%20COLOR%20THEME.txt) dan [Asset 4.svg](file:///d:/Freelance/web-hari/aset/SVG-20261213T134853Z-1-001/Asset%204.svg):

| Token CSS | Nilai HEX | Peran UI |
| :--- | :--- | :--- |
| `--color-brand-primary` | `#0F5D53` | Official Deep Pine Teal — hero, header, tombol primer |
| `--color-brand-primary-deep` | `#0A423B` | Pine Deep — hover state, active border, dark panel |
| `--color-brand-accent` | `#9FC23B` | Official Organic Lime — blok grafis & highlight CTA |
| `--color-brand-highlight` | `#D7E030` | Official Acid Chartreuse — logo/teks aksen di atas `#0F5D53` |
| `--color-surface` | `#FBF2E8` | Official Warm Cream — latar belakang utama halaman |
| `--color-surface-card` | `#FFFFFF` | Pure White — kartu produk & panel dashboard |
| `--color-ink` | `#231F20` | Official Rich Ink Charcoal — teks utama & border industrial |
| `--color-ink-muted` | `#4E5D59` | Muted Pine-Slate — teks sekunder & caption |

### Palet 02 — Alternatif Pembanding (`data-palette="palette-2"`)
Hasil adaptasi [palet 02 (alternatif).jpg](file:///d:/Freelance/web-hari/aset/palet%2002%20(alternatif).jpg) dengan penyesuaian kontras WCAG agar teks tetap terbaca nyaman:

| Token CSS | Nilai HEX | Peran UI |
| :--- | :--- | :--- |
| `--color-brand-primary` | `#22B89B` | Vibrant Mint/Teal — hero & blok utama |
| `--color-brand-primary-deep` | `#117A68` | Deep Mint — tombol teks putih & hover kontras aman |
| `--color-brand-accent` | `#A8E600` | Bright Lime — blok grafis & highlight |
| `--color-brand-highlight` | `#D4F020` | Neon Chartreuse — dipakai di atas `#231F20` / `#117A68` |
| `--color-surface` | `#FBF2E8` | Official Warm Cream — latar belakang utama |
| `--color-surface-card` | `#FFFFFF` | Pure White — kartu & panel |
| `--color-ink` | `#231F20` | Official Rich Ink Charcoal — teks utama |
| `--color-ink-muted` | `#4A5D59` | Muted Teal Slate — teks sekunder |

> **Mekanisme Pembanding:** Pengaturan tema menyimpan `active_palette` (`palette-1` default) dan menyediakan *preview switcher* ringan di `/admin/pengaturan` (plus query/toggle preview) agar pemilik studio bisa membandingkan Palet 01 dan Palet 02 langsung pada halaman publik.

### Token Status Dashboard & Motif Visual
- **Status UI:** Success `#15803D`, Warning `#D97706`, Danger `#DC2626`, Info `#0284C7`.
- **Motif Signature:** Bentuk *folder-tab curve* (`palet 01.jpg`) untuk blok hero/kartu unggulan, *cropped oversized emblem watermark* (`cynest-mark.svg`), *Bento editorial grid* (`referensi.jpg`), touch target minimal `44×44px`, dan *safe area inset* untuk iPadOS PWA.

---

## 3. Sitemap Aplikasi

### A. Rute Publik (SEO-Indexed, Open Graph Ready)
- `/` — **Landing Page Studio (Konsep A Editorial Craft + Top Menu Konsep C):** Hero *folder-tab*, marquee strip, bento 3 karya pilihan, 3 pilar layanan & alur 4 langkah, galeri *workshop*, serta footer komponen.
- `/katalog` — **Katalog Kategori Bento:** 5 kategori segmen di D1 (`Hobby Enthusiast`, `Room Decor`, `Family & Bestfriend`, `Institutions`, `Gift & Wedding`) + kartu ke-6 **Lain-Lain (Custom Bebas)** menuju `/custom`, **Gallery Lightbox Modal** (multi-foto + tambah ke keranjang), **Floating Cart Pill**, dan **Drawer Keranjang & Checkout Multi-Item** (termasuk input opsional `Alamat Pengiriman` & *deep-link* `/katalog/:slug`).
- `/custom` — **Request Custom Order:** Form konsultasi/pesanan ide bebas (pilih kategori/material chips, estimasi qty, target deadline, deskripsi ide, dan upload gambar referensi maks 3MB) → simpan D1 → buka WhatsApp.

### B. Rute Dashboard Admin (`/admin/*` — `noindex, nofollow`, Code-Split, iPad-First)
- `/admin/login` (`ADM-01`) — Login Single-Owner.
- `/admin` (`ADM-02`) — Ringkasan Studio (4 KPI aktif, order perlu tindakan, arus kas, status web publik, & shortcut cepat).
- `/admin/order` (`ADM-03`) — **Daftar Order** minimalis dengan pencarian, **Filter Tanggal**, **Filter Status Order**, dan **Urutkan (*Order By*)**.
- `/admin/order/:id` (`ADM-03B`) — **Detail Order** terpisah (rincian multi-item keranjang/custom, pipeline 4 tahap, penetapan harga final + ongkir, alamat pengiriman, riwayat order, tombol `Catat DP / Lunas`, `Cetak Invoice`, & `Cetak Resi`).
- `/admin/order/:id/cetak` — **Halaman Cetak Dokumen (`Invoice A4` & `Resi Pengiriman A6`):** Editor cepat baris item invoice, ongkir, no. invoice/tanggal kirim, serta cetak/simpan PDF berbasis `@media print`.
- `/admin/katalog` (`ADM-04`) — Manajemen Katalog & Galeri (grid kartu karya, drawer **Edit Karya & Galeri Lightbox** `ADM-04B`, panel **Kelola Kategori Bento** `ADM-04C`, kompresi WebP otomatis ke R2).
- `/admin/keuangan` (`ADM-05`) — Buku kas pemasukan & pengeluaran, filter transaksi, export CSV/JSON, & modal **Catat Transaksi** `ADM-05B`.
- `/admin/konten` (`ADM-06`) — **Konten Web Publik:** status operasional (`OPEN ORDER` / `FULL SLOT` / `TUTUP`), headline & subheadline hero, marquee, estimasi pengerjaan, 3 slot karya unggulan Beranda, dan 4 foto workshop (`HERO` & `FIG. 01–03`).
- `/admin/pengaturan` (`ADM-07`) — Profil studio, kontak WhatsApp & IG, email studio, info rekening & terms invoice, template pembuka pesan WA, switcher `Palet 01` vs `Palet 02`, status cache IndexedDB, & ganti sandi.

---

## 4. Tiga User Flow Kritis

### Flow 1: Pengunjung Pesan Multi-Item Keranjang / Custom Order → WhatsApp
```mermaid
flowchart LR
    A["Pengunjung buka /katalog (Lightbox -> Keranjang) atau /custom"] --> B["Isi data pemesan, catatan & lampiran referensi (opsional)"]
    B --> C{"Upload gambar referensi?"}
    C -- Ya --> D["POST /api/public/upload (R2, max 3MB)"]
    D --> E["POST /api/public/orders (simpan orders + order_items ke D1)"]
    C -- Tidak --> E
    E --> F["Dapat order_code (mis. CYN-2612-014)"]
    F --> G["Auto-redirect ke wa.me/6281228699985 dengan ringkasan multi-item"]
```

### Flow 2: Owner Kelola Katalog di iPad PWA
```mermaid
flowchart LR
    A["Owner buka /admin/katalog di iPad PWA"] --> B["Tambah/Edit produk & pilih foto"]
    B --> C["Kompresi WebP di browser iPad"]
    C --> D{"Koneksi online?"}
    D -- Online --> E["Upload foto R2 + POST/PUT /api/admin/products (D1) + update Dexie"]
    D -- Offline --> F["Simpan perubahan di Dexie + antrekan di sync_queue"]
    F --> G["Auto-sync ke D1 saat sinyal kembali"]
    E --> H["Produk langsung tampil di /katalog publik"]
```

### Flow 3: Owner Proses Order & Sinkronisasi Keuangan Atomik (Anti Double-Counting)
```mermaid
flowchart TD
    A["Owner buka detail order di /admin/order"] --> B["Update status produksi: baru -> desain_acc -> produksi -> selesai"]
    A --> C["Catat pembayaran baru (DP atau Pelunasan)"]
    C --> D["POST /api/admin/orders/:id/payments (D1 Batch/Transaction)"]
    D --> E["Insert ke tabel transactions (type='income', order_id=:id)"]
    E --> F["Hitung ulang SUM(amount) dari transactions milik order ini"]
    F --> G["Update orders.paid_amount & orders.payment_status (unpaid/dp/paid)"]
```

> **Jaminan Anti *Double-Counting*:** `orders.paid_amount` dan `orders.payment_status` selalu diturunkan dari akumulasi baris `transactions` (`type = 'income'`, `deleted_at IS NULL`) untuk `order_id` terkait, sehingga transisi dari `DP` ke `Lunas` (atau revisi nominal) tidak pernah menggandakan pemasukan di laporan keuangan.

---

## 5. Autentikasi & Keamanan (`RBAC [SKIP]`)

- **Single-Owner Auth:** Karena hanya digunakan oleh 1 pemilik studio, RBAC dilewati (`[SKIP]`). Login menggunakan password admin yang diverifikasi terhadap hash `PBKDF2` (Web Crypto API di Cloudflare Pages Functions) dan menandatangani token sesi `HMAC-SHA256` dengan `SESSION_SECRET` di Cloudflare Secrets.
- **Session Cookie:** `HttpOnly; Secure; SameSite=Lax`, masa berlaku 30 hari agar nyaman saat dibuka sebagai aplikasi PWA di iPad.
- **Proteksi Endpoint Publik:**
  - Validasi payload ketat di server + *honeypot field* anti-bot pada form order.
  - *Rate limiting* per IP pada `POST /api/public/orders` dan `POST /api/public/upload`.
  - Upload gambar publik dibatasi maks **3 MB** dan hanya menerima MIME `image/jpeg`, `image/png`, `image/webp`.
  - Seluruh endpoint `/api/admin/*` wajib melewati middleware verifikasi sesi admin.

---

## 6. Skema Database (Cloudflare D1 & IndexedDB Dexie.js)

### A. DDL Cloudflare D1 (SQLite)

```sql
CREATE TABLE IF NOT EXISTS studio_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price_badge TEXT NOT NULL DEFAULT '',
  lead_time_label TEXT NOT NULL DEFAULT '',
  min_order_qty INTEGER NOT NULL DEFAULT 1,
  bento_thumbs_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price_label TEXT NOT NULL DEFAULT '',
  price_min INTEGER NOT NULL DEFAULT 0,
  price_max INTEGER,
  price_unit TEXT NOT NULL DEFAULT 'pcs',
  material TEXT NOT NULL DEFAULT '',
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  min_order_qty INTEGER NOT NULL DEFAULT 1,
  images_json TEXT NOT NULL DEFAULT '[]',
  is_best_seller INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  featured_slot INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  order_type TEXT NOT NULL CHECK (order_type IN ('cart', 'custom')),
  customer_name TEXT NOT NULL,
  customer_whatsapp TEXT NOT NULL,
  customer_address TEXT NOT NULL DEFAULT '',
  shipping_cost INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  material_pref TEXT NOT NULL DEFAULT '',
  total_items INTEGER NOT NULL DEFAULT 1,
  total_qty INTEGER NOT NULL DEFAULT 1,
  deadline_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  reference_image_url TEXT,
  estimated_min INTEGER NOT NULL DEFAULT 0,
  estimated_max INTEGER,
  final_price INTEGER,
  production_status TEXT NOT NULL DEFAULT 'baru'
    CHECK (production_status IN ('baru', 'desain_acc', 'produksi', 'selesai', 'batal')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'dp', 'paid')),
  paid_amount INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price_min INTEGER NOT NULL DEFAULT 0,
  unit_price_max INTEGER,
  item_notes TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  description TEXT NOT NULL DEFAULT '',
  transaction_date TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'transfer',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active, deleted_at, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(production_status, deleted_at, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_deadline ON orders(deadline_date, deleted_at);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status, deleted_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date, type, deleted_at);
CREATE INDEX IF NOT EXISTS idx_transactions_order ON transactions(order_id, deleted_at);
```

> **Key `studio_settings` (dikelola di `ADM-06` & `ADM-07`):** `studio_name`, `whatsapp_number`, `instagram_handle`, `domicile`, `wa_checkout_template`, `active_palette` (`palette-1` | `palette-2`), `operational_status` (`OPEN ORDER` | `FULL SLOT` | `TUTUP`), `hero_headline`, `hero_subheadline`, `marquee_text`, `default_lead_time`, `workshop_photos_json`.

### B. Skema IndexedDB (Dexie.js v1) untuk Cache & Offline-First iPad

```ts
// src/db/dexie.ts
db.version(1).stores({
  studio_settings: 'key, updated_at',
  categories: 'id, slug, sort_order, updated_at, deleted_at',
  products: 'id, category_id, slug, is_featured, is_active, updated_at, deleted_at',
  orders: 'id, order_code, order_type, production_status, payment_status, deadline_date, created_at, updated_at, deleted_at',
  order_items: 'id, order_id, product_id',
  transactions: 'id, order_id, type, category, transaction_date, updated_at, deleted_at',
  sync_queue: '++localId, entity, entityId, action, status, createdAt'
});
```

- **Aturan Schema Versioning Dexie:** Penambahan indeks atau tabel baru di rilis mendatang wajib menaikkan `db.version(N)` secara inkremental (tanpa menghapus store lama) dan menyertakan fungsi `.upgrade()` bila struktur field berubah.

---

## 7. Repository / Adapter Pattern & Kontrak API

### Struktur Layer Data (`src/repositories/` & `src/services/`)
- `src/repositories/studioRepository.ts` — profil studio & konfigurasi palet aktif.
- `src/repositories/categoryRepository.ts` — baca/kelola kategori.
- `src/repositories/productRepository.ts` — baca katalog publik (SWR) & CRUD produk admin.
- `src/repositories/orderRepository.ts` — kirim order publik, kelola pipeline produksi, catat pembayaran atomik.
- `src/repositories/transactionRepository.ts` — buku kas, filter bulanan, rekap omzet/pengeluaran/profit, export CSV/JSON.
- `src/services/syncEngine.ts` — mengelola `sync_queue` saat dashboard iPad kembali online, termasuk penanda konflik/retry.

### Kontrak REST API (Cloudflare Pages Functions)

| Endpoint | Akses | Fungsi |
| :--- | :--- | :--- |
| `GET /api/public/bootstrap` | Publik | Profil studio, palet aktif, kategori, dan produk aktif untuk halaman landing & katalog |
| `GET /api/public/products/:slug` | Publik | Detail produk aktif berdasarkan slug |
| `POST /api/public/upload` | Publik | Upload gambar referensi custom order ke R2 (maks 3MB) |
| `POST /api/public/orders` | Publik | Simpan order keranjang multi-item (`orders` + `order_items[]`) atau `custom` ke D1, kembalikan `order_code` |
| `POST /api/admin/login` & `/logout` & `GET /api/admin/me` | Admin | Autentikasi & cek sesi Single-Owner |
| `GET/PUT /api/admin/settings` | Admin | Update profil studio, kontak WA, konten publik (`ADM-06`), & `active_palette` (`ADM-07`) |
| `GET/POST/PUT/DELETE /api/admin/categories` | Admin | Manajemen kategori bento (`ADM-04C`) |
| `GET/POST/PUT/DELETE /api/admin/products` | Admin | Manajemen produk katalog & galeri lightbox (`ADM-04B`) |
| `POST /api/admin/media` | Admin | Upload foto produk & workshop WebP ke R2 |
| `GET/POST/PATCH/DELETE /api/admin/orders` & `GET /api/admin/orders/:id` | Admin | Daftar order (filter tanggal/status & `sort`), order manual, detail multi-item, status produksi, & `final_price` |
| `POST /api/admin/orders/:id/payments` | Admin | Catat pembayaran DP/Pelunasan secara atomik ke `transactions` & `orders` |
| `GET/POST/DELETE /api/admin/transactions` | Admin | Arus kas, input pengeluaran, rekap bulanan & export |
| `GET /api/media/*` | Publik | Proxy/stream aset gambar dari bucket R2 dengan cache header optimal |

---

## 8. Seed Data Katalog Awal (`aset/FOTO-clean/` & `aset/internet-samples/`)

Data awal ini dipakai sebagai *seed* agar halaman publik langsung hidup dengan **5 kategori segmen** (+ kartu ke-6 **Lain-Lain (Custom Bebas)** ke `/custom`) dan selaras dengan prototipe Figcraft, lalu seluruh foto, harga, dan deskripsi bisa diubah kapan saja lewat Dashboard iPad:

| Kategori Bento | Nama Karya Awal | Harga Tampil Awal | Foto Seed |
| :--- | :--- | :--- | :--- |
| `01 · Hobby Enthusiast` | Display Diecast & Motor/Car Custom | `45k – 95k / pcs` | `hobby-display.jpg`, `laser-wood.png` |
| `01 · Hobby Enthusiast` | Ganci & Charm Music / Coffee / Adventure | `start from 15k / pcs` | `ganci-akrilik.png`, `ganci-laser.png` |
| `02 · Room Decor` | Jam Dinding Kayu & Lampu Hias LED | `85k – 165k / pcs` | `room-decor.jpg`, `laser-wood.png` |
| `02 · Room Decor` | Frame Foto & Poster Art Print | `45k – 110k / pcs` | `frame-foto.png` |
| `03 · Family & Bestfriend` | Ganci Kayu & Frame Foto Custom | `18k – 25k / pcs` | `ganci-kayu-frame.png`, `ganci-kayu-charm.png` |
| `03 · Family & Bestfriend` | Pin Enamel Resin Custom | `15k – 25k / pcs` | `family-pin.jpg`, `ganci-pouch.png` |
| `04 · Institutions` | Vandel / Plakat & Medali Instansi | `start from 85k / pcs` | `plakat-wisuda.png`, `medali-craft.png` |
| `04 · Institutions` | Sign System, Papan Ruang & Papan Nama | `55k – 150k / pcs` | `inst-signage.jpg` |
| `05 · Gift & Wedding` | Kotak Hantaran Kayu & Frame Mahar | `95k – 250k / pcs` | `wedding-hantaran.jpg`, `frame-foto.png` |
| `05 · Gift & Wedding` | Souvenir Pernikahan Custom | `8k – 15k / pcs` (min. 20) | `ganci-pouch.png`, `ganci-kayu-charm.png` |

> Foto proses kerja (`hero-workshop.png`, `plakat-wisuda.png`, `workspace-design.png`, `laser-wood.png`) digunakan sebagai visual *Hero*, kartu ke-6 *Lain-Lain (Custom Bebas)*, & *Behind the Scenes / Workshop* di Landing Page (`ADM-06`). Saat dikonversi oleh `scripts/prepare-seed.mjs`, semua foto dikompresi ke format **WebP**.
