<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, ApiError, OfflineError } from '@/lib/api'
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

const pwForm = ref({ current_password: '', new_password: '', confirm_password: '' })
const showPw = ref(false)
const pwSaving = ref(false)
const pwMsg = ref('')
const pwErr = ref('')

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

function normalizeShopeeUrl() {
  const raw = form.value.shopee_url.trim()
  if (!raw) {
    form.value.shopee_url = ''
    return
  }
  form.value.shopee_url = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw) ? raw : `https://${raw}`
}

async function save() {
  normalizeShopeeUrl()
  saving.value = true
  msg.value = ''
  err.value = ''
  try {
    const saved = await api.put<StudioSettings>('/api/admin/settings', form.value)
    form.value = saved
    await db.studio_settings.put({ key: 'settings', value: saved, updated_at: new Date().toISOString() })
    msg.value = 'Pengaturan tersimpan.'
  } catch (e) {
    if (e instanceof ApiError) err.value = e.message
    else if (e instanceof OfflineError) err.value = 'Gagal menyimpan (periksa koneksi)'
    else err.value = e instanceof Error ? e.message : 'Gagal menyimpan pengaturan'
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  pwMsg.value = ''
  pwErr.value = ''
  if (pwForm.value.new_password.length < 8) {
    pwErr.value = 'Sandi baru minimal 8 karakter.'
    return
  }
  if (pwForm.value.confirm_password !== pwForm.value.new_password) {
    pwErr.value = 'Konfirmasi sandi baru tidak cocok.'
    return
  }
  if (pwForm.value.new_password === pwForm.value.current_password) {
    pwErr.value = 'Sandi baru tidak boleh sama dengan sandi lama.'
    return
  }
  pwSaving.value = true
  try {
    await api.post('/api/admin/change-password', pwForm.value)
    pwMsg.value = 'Sandi admin berhasil diperbarui.'
    pwForm.value = { current_password: '', new_password: '', confirm_password: '' }
  } catch (e) {
    pwErr.value = e instanceof ApiError ? e.message : 'Gagal mengubah sandi (periksa koneksi)'
  } finally {
    pwSaving.value = false
  }
}

async function out() {
  await logout()
  router.replace('/admin/login')
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Pengaturan Studio</h1>
        <p class="mt-0.5 text-sm text-muted">Kontak bisnis, template pesan WA, tema warna, &amp; status PWA</p>
      </div>
      <button type="button" class="btn btn-danger !min-h-10 !rounded-xl !text-xs" @click="out">Keluar Sesi</button>
    </header>

    <div v-if="!loading" class="grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <!-- Kolom Kiri: Profil Studio & Kontak WhatsApp -->
      <form class="space-y-4 rounded-2xl border border-ink/10 bg-card p-5 md:p-6" @submit.prevent="save">
        <h2 class="text-lg font-extrabold">Profil Studio &amp; Kontak WhatsApp</h2>
        <label class="block"><span class="text-xs font-semibold text-muted">Nama Studio</span><input v-model="form.studio_name" class="input mt-1 font-semibold" required maxlength="80" /></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block"><span class="text-xs font-semibold text-muted">No. WhatsApp Order (62…)</span><input v-model="form.whatsapp" class="input mt-1 font-semibold" inputmode="tel" required /></label>
          <label class="block"><span class="text-xs font-semibold text-muted">Instagram (tanpa @)</span><input v-model="form.instagram" class="input mt-1 font-semibold" maxlength="40" /></label>
        </div>
        <label class="block">
          <span class="text-xs font-semibold text-muted">Link Toko Shopee (Opsional)</span>
          <input
            v-model="form.shopee_url"
            type="url"
            inputmode="url"
            class="input mt-1"
            maxlength="300"
            placeholder="https://shopee.co.id/namatoko (kosongkan jika belum ada)"
            @blur="normalizeShopeeUrl"
          />
          <span class="mt-1 block text-xs text-muted">Jika diisi, tombol “Order via Shopee” otomatis muncul di beranda &amp; footer.</span>
        </label>
        <label class="block"><span class="text-xs font-semibold text-muted">Domisili Workshop</span><input v-model="form.address" class="input mt-1" maxlength="160" /></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block"><span class="text-xs font-semibold text-muted">Email Studio (Invoice)</span><input v-model="form.studio_email" type="email" class="input mt-1" maxlength="120" /></label>
          <label class="block"><span class="text-xs font-semibold text-muted">Tagline</span><input v-model="form.tagline" class="input mt-1" maxlength="120" /></label>
        </div>
        <label class="block"><span class="text-xs font-semibold text-muted">Info Rekening Pembayaran (Invoice, cadangan)</span><textarea v-model="form.payment_bank_info" class="input mt-1 font-mono text-base md:text-xs" rows="2" maxlength="300"></textarea></label>
        <label class="block"><span class="text-xs font-semibold text-muted">Terms &amp; Conditions (Invoice)</span><textarea v-model="form.invoice_terms" class="input mt-1 text-base md:text-xs" rows="2" maxlength="400"></textarea></label>
        <label class="block"><span class="text-xs font-semibold text-muted">Template Pembuka Pesan WA Checkout</span><textarea v-model="form.wa_checkout_template" class="input mt-1 text-base md:text-sm" rows="2" maxlength="300"></textarea></label>

        <Transition name="ui-pop">
          <p v-if="msg" role="status" class="rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ msg }}</p>
        </Transition>
        <Transition name="ui-pop">
          <p v-if="err" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ err }}</p>
        </Transition>
        <button class="btn btn-primary w-full !min-h-11 !rounded-xl" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan Pengaturan Studio' }}</button>
      </form>

      <!-- Kolom Kanan: Metode Pembayaran, Tema Warna & Status PWA -->
      <div class="space-y-5">
        <PaymentMethodsManager />
        <section class="rounded-2xl border border-ink/10 bg-card p-5 md:p-6">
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

        <form class="space-y-3 rounded-2xl border border-ink/10 bg-card p-5 md:p-6" @submit.prevent="changePassword">
          <h2 class="text-lg font-extrabold">Ganti Sandi Admin</h2>
          <p class="text-xs text-muted">Perubahan sandi langsung berlaku di D1 untuk login berikutnya.</p>
          <label class="block">
            <span class="text-xs font-semibold text-muted">Sandi Lama</span>
            <input v-model="pwForm.current_password" :type="showPw ? 'text' : 'password'" class="input mt-1" autocomplete="current-password" required />
          </label>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="text-xs font-semibold text-muted">Sandi Baru (min. 8 karakter)</span>
              <input v-model="pwForm.new_password" :type="showPw ? 'text' : 'password'" class="input mt-1" autocomplete="new-password" minlength="8" maxlength="128" required />
            </label>
            <label class="block">
              <span class="text-xs font-semibold text-muted">Konfirmasi Sandi Baru</span>
              <input v-model="pwForm.confirm_password" :type="showPw ? 'text' : 'password'" class="input mt-1" autocomplete="new-password" minlength="8" maxlength="128" required />
            </label>
          </div>
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted">
            <input v-model="showPw" type="checkbox" class="size-4 accent-primary" />
            Tampilkan sandi
          </label>
          <Transition name="ui-pop">
            <p v-if="pwMsg" role="status" class="rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">{{ pwMsg }}</p>
          </Transition>
          <Transition name="ui-pop">
            <p v-if="pwErr" role="alert" class="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{{ pwErr }}</p>
          </Transition>
          <button class="btn btn-primary w-full !min-h-11 !rounded-xl" :disabled="pwSaving">{{ pwSaving ? 'Menyimpan…' : 'Simpan Sandi Baru' }}</button>
        </form>

        <section class="rounded-2xl border border-ink/10 bg-card p-5 md:p-6">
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
