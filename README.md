# Cynest Creative Studio — Web Publik & Dashboard PWA

Aplikasi hybrid (Landing Page + Katalog Publik + Dashboard PWA iPad-ready) untuk **Cynest Creative Studio** berjalan di Cloudflare Pages + Pages Functions + D1 + R2 (`$0/bulan`).

## Tech Stack
- **Frontend:** Vue 3 (Composition API) + TypeScript + Vite + Tailwind CSS v4 + Vue Router (code-split `/admin/*`) + `@unhead/vue` + `vite-plugin-pwa` (Workbox) + Dexie.js (IndexedDB offline cache & `sync_queue`).
- **Backend:** Cloudflare Pages Functions (`functions/api/[[route]].ts`) dengan Hono (`server/`), PBKDF2-SHA256 + HMAC-SHA256 cookie auth (single-owner), Cloudflare D1, dan Cloudflare R2.

## Setup Pengembangan Lokal

1. **Install dependency:**
   ```bash
   npm install
   ```
2. **Buat password admin & secret lokal (`.dev.vars`):**
   ```bash
   npm run hash-password
   ```
   Salin output `ADMIN_PASSWORD_HASH` dan `SESSION_SECRET` ke file `.dev.vars` (diabaikan oleh Git).
3. **Siapkan ikon PWA, foto WebP, migrasi & seed lokal:**
   ```bash
   npm run icons
   npm run seed:prepare
   npm run db:migrate:local
   npm run db:seed:local
   npm run seed:r2:local
   ```
4. **Jalankan dev server (Vite :5173 + Wrangler Pages Functions :8788):**
   ```bash
   npm run dev
   ```
   - Web Publik: `http://localhost:5173/`
   - Dashboard Admin: `http://localhost:5173/admin`

## Perintah Penting
| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Jalankan frontend Vite + API Wrangler lokal bersamaan |
| `npm run typecheck` | Cek TypeScript frontend (`vue-tsc`) & server (`tsc`) |
| `npm run test` | Jalankan unit test Vitest (`tests/`) |
| `npm run build` | Typecheck + build produksi (`dist/` + PWA manifest & SW) |
| `npm run db:migrate:remote` | Terapkan migrasi D1 ke Cloudflare (`cynest-db`) |
| `npm run db:seed:remote` | Seed data awal ke D1 remote |
| `npm run seed:r2:remote` | Upload foto seed WebP ke R2 remote (`cynest-media`) |
