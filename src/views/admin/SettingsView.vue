<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, ApiError } from '@/lib/api'
import { db } from '@/db/dexie'
import { pendingCount } from '@/services/syncEngine'
import type { StudioSettings } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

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
</script>

<template>
  <div class="max-w-2xl">
    <h1 class="text-3xl font-bold">Pengaturan Studio &amp; Tema</h1>
    <p class="mt-1 text-muted">Profil studio tampil di web publik. Palet bisa dibandingkan langsung sebelum disimpan.</p>

    <form v-if="!loading" class="mt-6 space-y-4 rounded-3xl border border-ink/10 bg-card p-6" @submit.prevent="save">
      <label class="block"><span class="text-sm font-semibold">Nama studio</span><input v-model="form.studio_name" class="input mt-1" required maxlength="80" /></label>
      <label class="block"><span class="text-sm font-semibold">Tagline</span><input v-model="form.tagline" class="input mt-1" maxlength="120" /></label>
      <label class="block"><span class="text-sm font-semibold">Nomor WhatsApp (format 62…)</span><input v-model="form.whatsapp" class="input mt-1" inputmode="tel" required /></label>
      <label class="block"><span class="text-sm font-semibold">Instagram (tanpa @)</span><input v-model="form.instagram" class="input mt-1" maxlength="40" /></label>
      <label class="block"><span class="text-sm font-semibold">Alamat singkat</span><input v-model="form.address" class="input mt-1" maxlength="160" /></label>

      <fieldset>
        <legend class="text-sm font-semibold">Palet warna</legend>
        <div class="mt-2 grid gap-3 sm:grid-cols-2">
          <button type="button" class="rounded-2xl border-2 p-4 text-left" :class="form.active_palette === 'palette-1' ? 'border-ink' : 'border-ink/15'" @click="preview('palette-1')">
            <span class="flex gap-1"><i class="size-7 rounded-full" style="background:#0F5D53"></i><i class="size-7 rounded-full" style="background:#9FC23B"></i><i class="size-7 rounded-full" style="background:#D7E030"></i></span>
            <b class="mt-2 block">Palet 01 — Deep Pine</b><span class="text-sm text-muted">Prioritas utama</span>
          </button>
          <button type="button" class="rounded-2xl border-2 p-4 text-left" :class="form.active_palette === 'palette-2' ? 'border-ink' : 'border-ink/15'" @click="preview('palette-2')">
            <span class="flex gap-1"><i class="size-7 rounded-full" style="background:#22B89B"></i><i class="size-7 rounded-full" style="background:#A8E600"></i><i class="size-7 rounded-full" style="background:#D4F020"></i></span>
            <b class="mt-2 block">Palet 02 — Mint Fresh</b><span class="text-sm text-muted">Alternatif pembanding</span>
          </button>
        </div>
      </fieldset>

      <p v-if="msg" role="status" class="rounded-xl bg-green-50 p-3 text-sm text-success">{{ msg }}</p>
      <p v-if="err" role="alert" class="rounded-xl bg-red-50 p-3 text-sm text-danger">{{ err }}</p>
      <button class="btn btn-primary" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan Pengaturan' }}</button>
    </form>

    <section class="mt-6 rounded-3xl border border-ink/10 bg-card p-6">
      <h2 class="font-sans text-lg font-bold">Cache &amp; sinkronisasi</h2>
      <p class="mt-2 text-sm text-muted">IndexedDB: {{ cache.products }} produk · {{ cache.categories }} kategori · {{ pendingCount }} perubahan menunggu sinkron.</p>
    </section>
  </div>
</template>
