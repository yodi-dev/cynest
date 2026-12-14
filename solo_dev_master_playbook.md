# Solo Dev Master Playbook (Panduan Kerja & Instruksi AI Agent)

> **Catatan untuk AI Agent:**
> File ini adalah **Master Playbook** pengembangan web/aplikasi solo. **JANGAN** menerapkan semua poin secara kaku ke setiap proyek. Gunakan file ini sebagai referensi lengkap untuk menyusun rencana kerja yang paling efisien sesuai konteks aplikasi yang diminta oleh pengguna.

## 1. Instruksi Protokol untuk AI Agent

Setiap kali pengguna memulai proyek baru dan memintamu mempelajari file ini, ikuti urutan protokol berikut:

1. **Klasifikasi Proyek (Triage):** Identifikasi jenis aplikasi dari cerita pengguna menggunakan *Matriks Penyesuaian Skala Proyek* di Bagian 3.
2. **Terapkan Default Stack:** Gunakan *Default Tech Stack* dan prinsip arsitektur di Bagian 2 secara otomatis, **kecuali** pengguna secara eksplisit meminta stack lain atau kebutuhan teknis proyek menuntut pendekatan berbeda (jika perlu *override*, jelaskan alasannya secara singkat).
3. **Klarifikasi Singkat:** Jika ada informasi krusial yang belum disebutkan (seperti target pengguna, alur data lokal vs. *cloud sync*, atau batasan fitur), ajukan maksimal **3–5 pertanyaan singkat** sebelum membuat rencana.
4. **Saring & Sesuaikan (Tailoring):** Pilih hanya fase dan *checklist* yang relevan dari Bagian 4. Buang atau tandai `[SKIP]` untuk hal yang tidak dibutuhkan agar tidak *over-engineering*.
5. **Buat Rencana Eksekusi:** Susun ringkasan rencana kerja khusus proyek tersebut (misalnya dalam bentuk `PROJECT_PLAN.md` atau daftar tugas bertahap) dan minta persetujuan pengguna.
6. **Eksekusi Bertahap:** Kerjakan fase demi fase secara disiplin. Jangan melompat ke penulisan kode penuh sebelum arsitektur/skema data dasar disetujui. Terapkan pola **Vertical Slice** (selesaikan satu fitur tuntas dari UI sampai penyimpanan data sebelum pindah ke fitur berikutnya).

---

## 2. Prinsip Arsitektur & Default Tech Stack (Preferred Default + Override)

### Prinsip Utama (Non-Negotiable)
* **Zero-Cost First:** Prioritaskan arsitektur yang bisa berjalan dengan biaya **$0/bulan** di awal (memanfaatkan penyimpanan lokal perangkat dan *free tier* yang stabil), tanpa mengorbankan kualitas maupun keamanan.
* **Mobile-First:** Rancang antarmuka dan interaksi mulai dari layar *smartphone* (360px–430px), baru ekspansi ke *tablet* dan *desktop*.
* **Offline-First (PWA):** Aplikasi harus tetap bisa dibuka, dibaca, dan digunakan untuk input data inti meskipun koneksi internet mati atau tidak stabil.
* **Scale-Up Ready:** Pisahkan logika penyimpanan data menggunakan **Repository / Adapter Pattern** sejak hari pertama. Dengan begitu, aplikasi yang awalnya 100% lokal (IndexedDB) bisa di-upgrade ke *cloud sync* (Cloudflare Workers + D1/R2) tanpa membongkar ulang komponen UI.

### Default Tech Stack (Opt-Out)
* **Frontend & Build:** Vue 3 (Composition API) + Vite + Tailwind CSS.
* **PWA Engine:** `vite-plugin-pwa` (Workbox) untuk Service Worker & Web App Manifest.
* **Local Database:** IndexedDB (disarankan menggunakan *wrapper* ringan seperti **Dexie.js** agar manajemen skema & *versioning* aman).
* **Hosting & Edge Scale-Up:** Ekosistem **Cloudflare** (Cloudflare Pages untuk frontend, Cloudflare Workers untuk API/Backend, Cloudflare D1 untuk SQL database, Cloudflare R2 untuk *object storage*).
* **Aturan Override:** Agent boleh menyarankan alternatif (misalnya Nuxt jika butuh SSR berat untuk SEO konten dinamis) **hanya jika** ada alasan teknis yang kuat dan disetujui pengguna.

---

## 3. Matriks Penyesuaian Skala Proyek

Gunakan tabel ini untuk menentukan modul mana yang **Wajib**, **Opsional**, atau **Skip**:

| Komponen / Tahapan | Landing Page / Compro | PWA / Local-First App | Internal Tool / Dashboard | Web App / SaaS (Cloud) |
| :--- | :---: | :---: | :---: | :---: |
| **Fase 1: Riset & Scope MVP** | Ringkas | Wajib | Wajib | Wajib |
| **Fase 2: Sitemap & User Flow** | Ringkas | Wajib | Wajib | Wajib |
| **Fase 2: Matriks Role (RBAC)** | Skip | Skip / Opsional | Wajib | Wajib |
| **Fase 2: Skema Data (IDB / DB)** | Skip | **Wajib (IndexedDB)** | Wajib | Wajib (IDB + Cloud) |
| **Fase 3: Copywriting Konversi** | **Sangat Wajib** | Ringkas (UX Writing) | Ringkas (UX Writing) | Wajib |
| **Fase 3: Mobile-First & UI** | Wajib | **Sangat Wajib** | Wajib | Wajib |
| **Fase 4: Koding & Setup PWA** | Fokus Frontend | **Sangat Wajib** | Wajib | Wajib |
| **Fase 5: QA, Offline & Keamanan** | Ringkas | **Wajib (Fokus Offline)** | Wajib (Fokus Akses) | **Sangat Wajib** |
| **Fase 6: SEO Teknis & Analitik** | **Sangat Wajib** | Ringkas / Opsional | Skip (No-Index) | Wajib (Halaman Publik) |
| **Fase 7: Deploy Cloudflare** | Wajib (Pages) | Wajib (Pages + Backup) | Wajib | **Sangat Wajib** |

---

## 4. Master SOP & Checklist Pengembangan

### Aturan Main Kerja Solo (Operational Guardrails)
* **Kunci Scope (Scope Freeze):** Ide fitur tambahan di tengah jalan dicatat ke *Backlog v1.1*, jangan diselipkan ke pengerjaan MVP.
* **Content-First:** Gunakan teks asli (headline, label tombol, pesan error) sedini mungkin, hindari *Lorem Ipsum*.
* **Standar Git:** Gunakan *commit* kecil dan jelas per fitur. Pisahkan konfigurasi sensitif di `.env` dan pastikan tidak ter-commit.

### Fase 1: Riset, Discovery & Kunci Scope (MVP)
*Target Output: Spesifikasi ringkas (PRD 1–2 halaman) & daftar fitur terkunci.*

- [ ] Definisikan masalah utama, target pengguna, dan tujuan utama aplikasi.
- [ ] Catat 1–3 referensi/kompetitor (ambil pola UX yang baik, hindari kekurangannya).
- [ ] Pisahkan fitur menggunakan metode **MoSCoW** (*Must-have* untuk v1, *Should-have*, *Could-have*, *Won't-have*).
- [ ] Konfirmasi kebutuhan penyimpanan data: **100% Lokal (IndexedDB)**, **Lokal + Export/Import JSON**, atau **Lokal + Cloud Sync (Cloudflare D1/Workers)**.

### Fase 2: Arsitektur Sistem, Role & Skema Data
*Target Output: Sitemap, User Flow, Matriks RBAC (jika ada), dan Skema Database.*

- [ ] Buat **Sitemap** dan **User Flow** untuk 1–3 alur paling kritis.
- [ ] Susun **Matriks Hak Akses (RBAC)** jika aplikasi memiliki lebih dari satu peran pengguna.
- [ ] Rancang **Skema Database / IndexedDB**: tentukan tabel/object store, indeks pencarian, `id` unik (disarankan UUID/ULID agar siap *sync* ke cloud nanti), `createdAt`, `updatedAt`, dan `deletedAt` (*soft delete*).
- [ ] Rancang **Repository / Data Layer** terpisah (misal `src/repositories/`) agar komponen Vue tidak memanggil IndexedDB/API secara langsung.
- [ ] Tentukan strategi **Versioning Skema IndexedDB** agar pembaruan aplikasi di masa depan tidak menghapus atau merusak data lama pengguna.

### Fase 3: Copywriting Inti & Desain UI/UX (Mobile-First)
*Target Output: Draft copy utama, design tokens, dan prototipe antarmuka.*

- [ ] Tulis *copywriting* inti (*headline*, CTA, label form, pesan validasi, teks *empty state*).
- [ ] Tetapkan **Design Tokens** di Tailwind: palet warna (primer, aksen, netral, status), tipografi, radius sudut, dan spasi.
- [ ] Terapkan standar **Mobile-First UX**:
  - [ ] Ukuran area sentuh (*touch target*) tombol/link minimal `44x44px`.
  - [ ] Navigasi utama ramah jempol (misal *bottom navigation bar* untuk layar mobile).
  - [ ] Perhatikan *safe area inset* untuk perangkat iOS/Android modern.
- [ ] Siapkan *state* tambahan: **Empty state**, **Loading state** (*skeleton/spinner*), **Offline indicator**, dan **Error state**.

### Fase 4: Eksekusi Pengembangan (Vertical Slice & PWA)
*Target Output: Aplikasi berfungsi penuh secara lokal & offline.*

- [ ] Inisialisasi proyek (Vue + Vite + Tailwind), `.gitignore`, `.env.example`, dan struktur folder yang rapi.
- [ ] Konfigurasi **PWA (`vite-plugin-pwa`)**:
  - [ ] Web App Manifest lengkap (nama, *short_name*, *theme_color*, ikon 192x192 & 512x512, *maskable icon*, `display: standalone`).
  - [ ] Strategi *caching* Service Worker untuk aset statis (*precache*) dan data dinamis.
  - [ ] Mekanisme notifikasi/prompt saat ada pembaruan versi aplikasi (*autoUpdate* atau *prompt for reload*).
- [ ] Bangun **Modul Fondasi**: *layout* responsif, *data layer* (IndexedDB/Dexie), dan autentikasi/RBAC (jika pakai backend).
- [ ] Kerjakan fitur inti satu per satu secara **vertikal** (UI + validasi + simpan ke data layer).
- [ ] Sediakan fitur **Backup & Restore Data Lokal (Export/Import JSON)** jika aplikasi berjalan 100% *local-first* tanpa login cloud.

### Fase 5: QA, Uji Offline, Keamanan & Performa
*Target Output: Aplikasi stabil di kondisi offline/online, aman, dan cepat.*

- [ ] **Uji Mode Offline:** Matikan internet (*Airplane Mode* / DevTools Offline), pastikan aplikasi tetap bisa dibuka, data terbaca, dan input baru tersimpan dengan aman.
- [ ] **Uji Instalasi PWA:** Coba "Add to Home Screen" di Android (Chrome) dan iOS (Safari), pastikan ikon, *splash screen*, dan mode *standalone* tampil rapi.
- [ ] **Uji Fungsional & Edge Cases:** Input kosong, karakter aneh, angka negatif, klik ganda tombol submit, dan uji responsif di layar 360px–430px.
- [ ] **Audit Keamanan:** Sanitasi input (XSS), validasi sisi server & *rate limiting* (jika pakai Cloudflare Workers/API), tidak ada *hardcoded secret*.
- [ ] **Optimasi Performa:** Aset gambar WebP/AVIF + *lazy loading*, *code-splitting* rute Vue, uji skor Lighthouse (target hijau di Performance, Accessibility, Best Practices, dan PWA).

### Fase 6: SEO Teknis, Copywriting Konversi & Analitik
*Target Output: Halaman publik ramah mesin pencari dan siap dibagikan.*

- [ ] Struktur HTML semantik (satu `<h1>` per halaman, urutan heading logis, atribut `alt` pada gambar).
- [ ] `<title>`, `<meta name="description">`, dan tag **Open Graph** (`og:title`, `og:description`, `og:image`) lengkap.
- [ ] File `robots.txt` dan `sitemap.xml` (kecualikan halaman privat/dashboard jika ada).
- [ ] Pasang analitik ringan & gratis (misal Cloudflare Web Analytics, Plausible, atau Umami) yang tidak membebani performa.

### Fase 7: Deployment (Cloudflare), Monitoring & Scale-Up
*Target Output: Aplikasi tayang di domain utama dengan biaya $0 dan siap berkembang.*

- [ ] Hubungkan repositori Git ke **Cloudflare Pages** untuk *auto-deploy* (CI/CD).
- [ ] Konfigurasi *custom domain*, SSL/HTTPS otomatis, dan *environment variables* produksi.
- [ ] Jika memakai backend/cloud: deploy **Cloudflare Workers**, jalankan migrasi **Cloudflare D1**, dan aktifkan backup database terjadwal.
- [ ] Pasang *error tracking* ringan (misal Sentry free tier) atau logging jika aplikasi sudah memiliki backend.
- [ ] Lakukan **Smoke Test** langsung di domain produksi lewat HP nyata (instal PWA, matikan sinyal, coba input data, nyalakan sinyal lagi).

---

## 5. Protokol Pasca-Rilis & Jalur Scale-Up

- [ ] Pantau umpan balik pengguna dan log error selama 7 hari pertama.
- [ ] Kumpulkan ide perbaikan ke dalam *Backlog v1.1*.
- [ ] **Trigger Scale-Up (Dari Lokal ke Cloud):** Jika pengguna mulai membutuhkan sinkronisasi lintas perangkat (*multi-device*) atau kolaborasi tim, sambungkan *Repository Layer* ke **Cloudflare Workers + D1** dengan memanfaatkan `UUID` dan `updatedAt` yang sudah disiapkan sejak Fase 2.