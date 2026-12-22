# Rencana Kerja Proyek (PROJECT_PLAN.md)

Disusun berdasarkan `solo_dev_master_playbook.md` dan hasil klarifikasi awal bersama pemilik proyek.

---

## 1. Ringkasan & Klasifikasi Proyek (Triage — Playbook Bagian 3)

- **Klasifikasi:** **Hybrid** (Landing Page & Katalog Publik + Web App/Dashboard Cloudflare `$0` + PWA iPad-Ready).
- **Profil Bisnis:** Studio kreatif (gantungan kunci akrilik, plakat, produk kreatif, dan layanan *custom order*) dengan standar visual brand yang tinggi.

### Ringkasan 5 Keputusan Kunci dari Klarifikasi
1. **Alur Pemesanan:** Form pemesanan produk katalog maupun *custom order* di web publik tersimpan ke database (langsung muncul di Dashboard) lalu otomatis mengarahkan pelanggan ke **WhatsApp** dengan ringkasan pesanan terformat untuk konfirmasi dan pembayaran manual.
2. **Pengguna Dashboard:** **Single Owner** — hanya dipakai temanmu sendiri (login admin tunggal, tanpa RBAC kompleks).
3. **Penyimpanan Data:** Seluruh data (**Katalog, Order, Keuangan, Media**) tersinkron di **Cloudflare D1 + R2** (`$0/bulan`) disertai cache offline lokal (**IndexedDB / Dexie.js**) di iPad melalui *Repository / Adapter Pattern*.
4. **Kedalaman Keuangan v1:** Arus kas + status pembayaran order (**Belum Bayar / DP / Lunas** + nominal bayar), pencatatan pengeluaran bahan/operasional, ringkasan omzet & profit bulanan, serta export CSV/JSON.
5. **Kesiapan Aset Brand:** Sudah lengkap (logo, palet warna, font, foto produk, referensi desain) — langsung memakai aset asli sejak awal (*Content-First*).

---

## 2. Arsitektur & Tech Stack (Default Stack — Playbook Bagian 2)

Tidak ada *override* stack; seluruh komponen mengikuti *Default Tech Stack* agar siap berjalan di **$0/bulan**:

- **Frontend & Styling:** Vue 3 (Composition API) + Vite + Tailwind CSS + Vue Router (*code-splitting* terpisah antara rute publik dan rute `/admin`).
- **PWA (iPad & Mobile Ready):** `vite-plugin-pwa` (Workbox) + konfigurasi khusus iPadOS/Safari (`display: standalone`, `apple-touch-icon`, *safe area inset*).
- **Offline / Local Layer:** IndexedDB + **Dexie.js** di balik **Repository / Adapter Pattern** (`src/repositories/`), sehingga komponen UI tidak mengakses API atau DB secara langsung.
- **Backend, Database & Media Storage (`$0` Cloudflare Free Tier):**
  - **Cloudflare Pages:** Hosting SPA publik & dashboard.
  - **Cloudflare Pages Functions / Workers:** API ringan, validasi server, *rate limiting*, dan autentikasi admin.
  - **Cloudflare D1:** SQL database untuk profil studio, kategori, produk, order, dan transaksi keuangan.
  - **Cloudflare R2:** *Object storage* untuk foto produk dan gambar referensi *custom order* (gratis 10GB & bebas biaya *egress*).

---

## 3. Scope MVP & Scope Freeze (MoSCoW)

### Must-Have (v1 — Wajib Masuk MVP)
- **Web Publik (High-Taste Brand UI):**
  - Landing page profil studio sesuai identitas brand (logo, palet warna, tipografi, gaya visual).
  - Katalog produk dengan filter kategori & halaman/modal detail produk.
  - Form pemesanan produk katalog & form *custom order* (termasuk lampiran referensi gambar ringan) yang menyimpan data ke D1 lalu membuka WhatsApp dengan ringkasan pesanan otomatis.
- **Dashboard PWA (iPad-First):**
  - Login admin tunggal untuk akses `/admin/*`.
  - **Manajemen Katalog:** CRUD produk, upload & kompresi foto ke R2, toggle status tampil/arsip.
  - **Manajemen Order:** Daftar order katalog & custom, *pipeline* status produksi (**Baru → Desain/ACC → Produksi → Selesai/Dikirim**), serta status pembayaran (**Belum Bayar / DP / Lunas** + nominal DP/bayar).
  - **Manajemen Keuangan:** Pemasukan yang terhubung dari pembayaran order, input pengeluaran bahan/operasional, ringkasan omzet/pengeluaran/profit bulanan, dan fitur **Export CSV/JSON**.
- **Fondasi Teknis:**
  - PWA *installable* di iPad Safari (*Add to Home Screen*) dengan dukungan cache offline baca/draft di dashboard.
  - SEO & Open Graph lengkap untuk halaman publik, serta `noindex, nofollow` untuk seluruh rute `/admin/*`.

### Should-Have (v1 jika ringkas)
- Pencarian dan filter tanggal/status pada daftar order & transaksi keuangan.
- Tombol salin link produk dengan *Open Graph preview* siap tempel ke Instagram/WhatsApp.

### Won't-Have / Backlog v1.1 (Scope Freeze)
- Payment Gateway otomatis (QRIS/Virtual Account).
- Generator Invoice/Nota PDF otomatis.
- Manajemen stok bahan baku (akrilik, ring gantungan, tinta, dll.).
- Multi-user / pembagian hak akses tim (RBAC).

---

## 4. Rencana Kerja Bertahap (Tailored Checklist Fase 1–7)

### Fase 1: Riset, Intake Aset Brand & Kunci Scope (MVP) — `[WAJIB — SELESAI]`
- [x] Kumpulkan aset brand lengkap: **Cynest Creative Studio**, WhatsApp `+62 812-2869-9985`, Instagram `@cynest.std`, domisili **Wanayasa, Banjarnegara**, logo vektor SVG (`aset/svg/`), Palet 01 (utama) + Palet 02 (alternatif pembanding), Font Opsi A (`Bricolage Grotesque` + `Plus Jakarta Sans`), foto produk seed (`aset/FOTO/`), serta referensi desain (`referensi.jpg` & `brand.jpg`).
- [x] Definisikan masalah utama, target pelanggan, dan tujuan landing page vs dashboard (lihat `ARCHITECTURE.md`).
- [x] Kunci daftar fitur **MoSCoW** v1 dan catat ide tambahan ke *Backlog v1.1*.

### Fase 2: Arsitektur Sistem & Skema Data — `[WAJIB — SELESAI]`
- [x] Susun **Sitemap** dan **3 User Flow inti** (termasuk alur order → WA, katalog iPad → publik, dan pembayaran atomik anti *double-counting* di `ARCHITECTURE.md`).
- [x] `[SKIP]` **Matriks Role (RBAC)** — diganti proteksi **Auth Single-Owner** (`PBKDF2` + session cookie `HttpOnly` dengan `SESSION_SECRET` di Cloudflare env).
- [x] Rancang **Skema Data D1 & IndexedDB** (`studio_settings`, `categories`, `products`, `orders`, `transactions` + `sync_queue` di `ARCHITECTURE.md`).
- [x] Rancang **Repository / Adapter Pattern** (`src/repositories/`) dan strategi *versioning* skema Dexie.js.

### Fase 3: Copywriting Inti & Desain UI/UX — `[SANGAT WAJIB — SELESAI]`
- [x] Terjemahkan aset brand temanmu menjadi **Design Tokens** di Tailwind (warna primer, aksen, netral, status, tipografi display & body, radius sudut, spasi).
- [x] Tulis *copywriting* asli (*Content-First*): headline profil studio, deskripsi nilai jual, label katalog, CTA *custom order*, pesan template WhatsApp, dan microcopy dashboard.
- [x] Desain antarmuka **Mobile-First** untuk halaman publik (360px–430px hingga desktop) dan **iPad-Optimized** untuk dashboard:
  - *Touch target* tombol/navigasi minimal `44x44px`.
  - Tata letak nyaman untuk iPad *portrait* & *landscape* serta memperhatikan *safe area inset*.
  - Siapkan *Empty state*, *Loading skeleton*, *Offline indicator*, dan *Error state*.

### Fase 4: Eksekusi Pengembangan (Vertical Slice & PWA) — `[SANGAT WAJIB — SELESAI]`
- [x] **Fondasi Proyek:** Setup Vue 3 + Vite + Tailwind + Vue Router, `.gitignore`, `.env.example`, konfigurasi `vite-plugin-pwa` (Manifest, ikon 192/512, *maskable*, `apple-touch-icon`, strategi *precache* & update), setup Cloudflare Pages Functions + D1 + R2, Auth admin, dan Repository Layer.
- [x] **Vertical Slice 1:** Landing Page Profil Studio & Design System (visual polish tinggi + data profil studio).
- [x] **Vertical Slice 2:** Katalog Publik (filter & detail produk) + Dashboard Manajemen Produk & Upload Foto ke R2.
- [x] **Vertical Slice 3:** Form Order & *Custom Order* Publik (simpan D1 + lampiran referensi ke R2 → redirect WhatsApp) + Dashboard Manajemen Order & Status Produksi/Pembayaran.
- [x] **Vertical Slice 4:** Dashboard Manajemen Keuangan (pemasukan dari order DP/Lunas, catat pengeluaran, ringkasan omzet & profit bulanan, serta **Export CSV/JSON**).
- [x] **Penyelarasan Figcraft & Struktur 6 Kategori (`v0.2.0`):** Sinkronisasi UI Desktop, Mobile, dan iPad PWA terhadap [cynest-ui-prototype.figcraft](file:///d:/Freelance/web-hari/design/cynest-ui-prototype.figcraft), serta pembaruan katalog menjadi 6 segmen (*Hobby Enthusiast, Room Decor, Family & Bestfriend, Institutions, Gift & Wedding, Lain-Lain / Custom Bebas*).
- [x] `[SKIP]` Restore JSON lokal sebagai penyimpanan utama (diganti sinkronisasi D1, dengan Export CSV/JSON khusus untuk arsip laporan).

### Fase 5: QA, Uji Offline, Keamanan & Performa — `[WAJIB]`
- [ ] **Uji PWA iPad & Mobile:** Install via Safari iPad (*Add to Home Screen*) dan Chrome/Android; cek ikon, mode *standalone*, dan rotasi layar *portrait/landscape*.
- [ ] **Uji Mode Offline:** Putuskan koneksi di dashboard iPad; pastikan data cache terbaca, *offline indicator* tampil, dan input/draft tetap aman sampai koneksi kembali.
- [ ] **Uji Fungsional & Edge Cases:** Validasi input kosong, nominal negatif, klik ganda submit, serta tampilan 360px–430px hingga layar iPad/desktop.
- [ ] **Audit Keamanan:** Proteksi penuh endpoint `/api/admin/*`, sanitasi input (anti-XSS), *rate limiting* pada form publik, batas ukuran & tipe file upload R2, serta nol *hardcoded secret*.
- [ ] **Optimasi Performa:** Kompresi/konversi gambar ke WebP sebelum upload, *lazy loading*, *code-splitting* rute, dan target skor hijau Lighthouse.

### Fase 6: SEO Teknis & Analitik — `[WAJIB — SELESAI]`
- [x] Halaman Publik (`https://cynest.my.id`): HTML semantik (satu `<h1>` per halaman, atribut `alt`), `<title>`, `<meta name="description">`, `<link rel="canonical">`, JSON-LD `LocalBusiness`, dan **Open Graph** URL absolut (`og:title`, `og:description`, `og:image`, `og:url`).
- [x] Siapkan `robots.txt` dan `sitemap.xml` (mengecualikan `/admin/*` dan `/api/*`).
- [x] Halaman Dashboard (`/admin/*`): **`[SKIP]` SEO** — meta `noindex, nofollow` di `App.vue` + header `X-Robots-Tag: noindex, nofollow` di `public/_headers`.
- [x] Pasang **Cloudflare Web Analytics** (gratis & ringan — aktif otomatis di `https://cynest.my.id`).

### Fase 7: Deployment Cloudflare & Smoke Test — `[WAJIB]`
- [x] Hubungkan repositori Git ke **Cloudflare Pages** untuk *auto-deploy* (CI/CD).
- [x] Konfigurasi *custom domain* (`https://cynest.my.id`), SSL/HTTPS, *environment variables*, migrasi **Cloudflare D1**, dan binding bucket **Cloudflare R2**.
- [ ] Aktifkan jadwal backup berkala database D1 dan logging ringan di Workers/Functions.
- [ ] Lakukan **Smoke Test** langsung di domain produksi menggunakan iPad temanmu dan HP pengunjung (install PWA, kirim test order ke WA, update status & keuangan di iPad, uji kondisi offline/online).

---

## 5. Status & Langkah Selanjutnya

> **Status Saat Ini (`v0.11.0`):** **Fase 1 – Fase 4 & Fase 6 selesai.** Domain `https://cynest.my.id` sudah aktif beserta SEO teknis, fitur **Ganti Sandi Admin**, sistem **Motion & Micro-Interactions**, halaman **Tentang Studio** (`/tentang`), optimasi Mobile & iOS PWA, modul **Kalkulator Harga & HPP** (`/admin/kalkulator`), **Modal Preview Katalog Admin**, serta **polish menyeluruh UI Admin** (divider header seragam, toolbar Order tanpa filter tanggal, standar radius `rounded-2xl` & tombol aksi/hapus, filter Dashboard *"Order Perlu Tindakan"*, tautan order di Buku Kas, filter bulan rata kanan, divider & throttle badge sidebar, serta error-handling & helper `orderStatus`).

Langkah berikutnya adalah melanjutkan **Fase 5** (QA end-to-end, uji PWA & mode offline iPad/mobile, audit keamanan, performa Lighthouse) serta **Fase 7** (Smoke Test menyeluruh di domain produksi `https://cynest.my.id`).
