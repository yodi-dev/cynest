<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, ApiError } from '@/lib/api'
import { logout } from '@/composables/useAuth'
import { db } from '@/db/dexie'
import { pendingCount } from '@/services/syncEngine'
import PaymentMethodsManager from '@/components/admin/PaymentMethodsManager.vue'
import type { StudioSettings } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

const router = useRouter()

const form = ref<StudioSettings>({ ...DEFAULT_SETTINGS })
const loading = ref(true)
const saving = ref(false)
const msg = ref('')
const err = ref('')
const cache = ref({ products: 0, categories: 0 })

onMounted(async () => {
  try {
    form.value = await api.get<StudioSettings>('/api/admin/settings')
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal memuat'
  } finally {
    loading.value = false
  }
  cache.value = { products: await db.products.count(), categories: await db.categories.count() }
})

function preview(p: StudioSettings['active_palette']) {
  form.value.active_palette = p
  document.documentElement.dataset.palette = p
}

async function save() {
  saving.value = true
  msg.value = ''
  err.value = ''
  try {
    form.value = await api.put<StudioSettings>('/api/admin/settings', form.value)
    await db.studio_settings.put({ key: 'settings', value: form.value, updated_at: new Date().toISOString() })
    msg.value = 'Pengaturan tersimpan.'
  } catch (e) {
    err.value = e instanceof ApiError ? e.message : 'Gagal menyimpan (periksa koneksi)'
  } finally {
    saving.value = false
  }
}

async function out() {
  await logout()
  router.replace('/admin/login')
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Pengaturan Studio</h1>
        <p class="mt-0.5 text-sm text-muted">Kontak bisnis, template pesan WA, tema warna, &amp; status PWA</p>
      </div>
      <button type="button" class="btn btn-danger !min-h-10 !rounded-xl !text-xs" @click="out">Keluar Sesi</button>
    </header>

    <div v-if="!loading" class="grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <!-- Kolom Kiri: Profil Studio & Kontak WhatsApp -->
      <form class="space-y-4 rounded-3xl border border-ink/10 bg-card p-5 md:p-6" @submit.prevent="save">
        <h2 class="text-lg font-extrabold">Profil Studio &amp; Kontak WhatsApp</h2>
        <label class="block"><span class="text-xs font-semibold text-muted">Nama Studio</span><input v-model="form.studio_name" class="input mt-1 font-semibold" required maxlength="80" /></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block"><span class="text-xs font-semibold text-muted">No. WhatsApp Order (62…)</span><input v-model="form.whatsapp" class="input mt-1 font-semibold" inputmode="tel" required /></label>
          <label class="block"><span class="text-xs font-semibold text-muted">Instagram (tanpa @)</span><input v-model="form.instagram" class="input mt-1 font-semibold" maxlength="40" /></label>
        </div>
        <label class="block"><span class="text-xs font-semibold text-muted">Domisili Workshop</span><input v-model="form.address" class="input mt-1" maxlength="160" /></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block"><span class="text-xs font-semibold text-muted">Email Studio (Invoice)</span><input v-model="form.studio_email" type="email" class="input mt-1" maxlength="120" /></label>
          <label class="block"><span class="text-xs font-semibold text-muted">Tagline</span><input v-model="form.tagline" class="input mt-1" maxlength="120" /></label>
        </div>
        <label class="block"><span class="text-xs font-semibold text-muted">Info Rekening Pembayaran (Invoice, cadangan)</span><textarea v-model="form.payment_bank_info" class="input mt-1 font-mono text-xs" rows="2" maxlength="300"></textarea></label>
        <label class="block"><span class="text-xs font-semibold text-muted">Terms &amp; Conditions (Invoice)</span><textarea v-model="form.invoice_terms" class="input mt-1 text-xs" rows="2" maxlength="400"></textarea></label>
        <label class="block"><span class="text-xs font-semibold text-muted">Template Pembuka Pesan WA Checkout</span><textarea v-model="form.wa_checkout_template" class="input mt-1 text-sm" rows="2" maxlength="300"></textarea></label>

        <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ msg }}</p>
        <p v-if="err" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>
        <button class="btn btn-primary w-full !min-h-11 !rounded-xl" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan Pengaturan Studio' }}</button>
      </form>

      <!-- Kolom Kanan: Tema Warna & Status PWA -->
      <div class="space-y-5">
        <PaymentMethodsManager />
        <section class="rounded-3xl border border-ink/10 bg-card p-5 md:p-6">
          <h2 class="text-lg font-extrabold">Tema Warna Web Publik</h2>
          <div class="mt-4 space-y-3">
            <button type="button" class="flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-colors" :class="form.active_palette === 'palette-1' ? 'border-primary bg-surface/60' : 'border-ink/10 hover:border-ink/25'" @click="preview('palette-1')">
              <div class="flex items-center gap-3">
                <span class="flex shrink-0 gap-1"><i class="size-5 rounded-full" style="background:#0F5D53"></i><i class="size-5 rounded-full" style="background:#9FC23B"></i><i class="size-5 rounded-full" style="background:#D7E030"></i></span>
                <div>
                  <b class="block text-sm">Palet 01 — Deep Pine &amp; Organic Lime</b>
                  <span class="font-mono text-[11px] text-muted">#0F5D53 · #9FC23B · #D7E030 · #FBF2E8</span>
                </div>
              </div>
              <span class="eyebrow shrink-0 rounded-full px-2.5 py-1" :class="form.active_palette === 'palette-1' ? 'bg-primary text-highlight' : 'bg-surface text-muted'">
                {{ form.active_palette === 'palette-1' ? 'Aktif' : 'Preview' }}
              </span>
            </button>

            <button type="button" class="flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-colors" :class="form.active_palette === 'palette-2' ? 'border-primary bg-surface/60' : 'border-ink/10 hover:border-ink/25'" @click="preview('palette-2')">
              <div class="flex items-center gap-3">
                <span class="flex shrink-0 gap-1"><i class="size-5 rounded-full" style="background:#117A68"></i><i class="size-5 rounded-full" style="background:#22B89B"></i><i class="size-5 rounded-full" style="background:#A8E600"></i></span>
                <div>
                  <b class="block text-sm">Palet 02 — Vibrant Mint &amp; Bright Lime</b>
                  <span class="font-mono text-[11px] text-muted">#117A68 · #22B89B · #A8E600 · #FBF2E8</span>
                </div>
              </div>
              <span class="eyebrow shrink-0 rounded-full px-2.5 py-1" :class="form.active_palette === 'palette-2' ? 'bg-primary text-highlight' : 'bg-surface text-muted'">
                {{ form.active_palette === 'palette-2' ? 'Aktif' : 'Preview' }}
              </span>
            </button>
          </div>
        </section>

        <section class="rounded-3xl border border-ink/10 bg-card p-5 md:p-6">
          <h2 class="text-lg font-extrabold">Status PWA &amp; Keamanan</h2>
          <ul class="mt-3 space-y-1.5 text-sm text-muted">
            <li>• IndexedDB (Dexie.js): {{ cache.products }} produk · {{ cache.categories }} kategori tersimpan</li>
            <li>• Antrean Sync Tertunda: {{ pendingCount }} item</li>
            <li>• Cloudflare D1 + R2: Terhubung</li>
            <li>• Keamanan: Single-Owner Auth + Session 30 Hari</li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
