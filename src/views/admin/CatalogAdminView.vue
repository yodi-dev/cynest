<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { loadAdminCatalog, removeCategory, saveCategory, type AdminCatalog } from '@/repositories/adminCatalogRepository'
import { mediaUrl } from '@/lib/api'
import { formatRupiah } from '@/lib/format'
import { refreshPending } from '@/services/syncEngine'
import type { Product } from '@shared/types'
import ProductEditorSheet from '@/components/admin/ProductEditorSheet.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const data = ref<AdminCatalog>({ categories: [], products: [], fromCache: false })
const loading = ref(true)
const error = ref('')
const q = ref('')
const filter = ref<'all' | 'active' | 'archived'>('all')
const editing = ref<Product | null | 'new'>(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await loadAdminCatalog()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat'
  } finally {
    loading.value = false
    refreshPending()
  }
}
onMounted(load)

const list = computed(() =>
  data.value.products.filter((p) => {
    if (filter.value === 'active' && !p.is_active) return false
    if (filter.value === 'archived' && p.is_active) return false
    return !q.value || (p.name + p.material).toLowerCase().includes(q.value.toLowerCase())
  }),
)
const nActive = computed(() => data.value.products.filter((p) => p.is_active).length)
const catName = (id: string) => data.value.categories.find((c) => c.id === id)?.name ?? '—'

function saved() {
  editing.value = null
  load()
}

// Pengelola kategori ringkas
const catOpen = ref(false)
const catForm = ref({ id: '', name: '', description: '', badge: '', lead_time_label: '', min_order_label: '', sort_order: 0 })
const catErr = ref('')
function editCat(c?: (typeof data.value.categories)[number]) {
  catForm.value = c ? { ...c } : { id: '', name: '', description: '', badge: '', lead_time_label: '', min_order_label: '', sort_order: data.value.categories.length + 1 }
  catErr.value = ''
}
async function submitCat() {
  try {
    const { id, ...input } = catForm.value
    await saveCategory(input, id || undefined)
    editCat()
    await load()
  } catch (e) {
    catErr.value = e instanceof Error ? e.message : 'Gagal'
  }
}
async function delCat(id: string) {
  if (!confirm('Hapus kategori ini?')) return
  try {
    await removeCategory(id)
    await load()
  } catch (e) {
    catErr.value = e instanceof Error ? e.message : 'Gagal'
  }
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold">Manajemen Katalog Produk</h1>
        <p class="mt-1 text-muted">Perubahan otomatis tayang di web publik &amp; tersinkron ke Cloudflare D1 + R2.</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-outline" @click="catOpen = !catOpen; editCat()">Kategori</button>
        <button class="btn btn-primary" :disabled="!data.categories.length" @click="editing = 'new'">+ Tambah Produk Baru</button>
      </div>
    </div>

    <section v-if="catOpen" class="mt-5 rounded-3xl border border-ink/10 bg-card p-5">
      <h2 class="font-sans text-lg font-bold">Kategori</h2>
      <ul class="mt-3 divide-y divide-ink/10">
        <li v-for="c in data.categories" :key="c.id" class="flex items-center justify-between gap-3 py-2">
          <span>{{ c.name }} <span class="text-sm text-muted">· urutan {{ c.sort_order }}</span></span>
          <span class="flex gap-2"><button class="btn btn-ghost !min-h-10" @click="editCat(c)">Edit</button><button class="btn btn-danger !min-h-10" @click="delCat(c.id)">Hapus</button></span>
        </li>
      </ul>
      <form class="mt-4 grid gap-3 md:grid-cols-2" @submit.prevent="submitCat">
        <input v-model="catForm.name" class="input" placeholder="Nama kategori *" required maxlength="80" />
        <input v-model="catForm.badge" class="input" placeholder="Badge (mis. BEST SELLER)" maxlength="40" />
        <input v-model="catForm.description" class="input md:col-span-2" placeholder="Deskripsi singkat" maxlength="300" />
        <input v-model="catForm.min_order_label" class="input" placeholder="Min. order (mis. Min. 1 pcs)" />
        <input v-model="catForm.lead_time_label" class="input" placeholder="Lama pengerjaan (mis. 3–5 hari kerja)" />
        <input v-model.number="catForm.sort_order" type="number" class="input" placeholder="Urutan" />
        <button class="btn btn-primary">{{ catForm.id ? 'Simpan kategori' : 'Tambah kategori' }}</button>
        <p v-if="catErr" role="alert" class="text-sm text-danger md:col-span-2">{{ catErr }}</p>
      </form>
    </section>

    <div class="mt-5 flex flex-wrap items-center gap-2">
      <input v-model="q" type="search" class="input !w-full sm:!w-72" placeholder="Cari produk di katalog…" aria-label="Cari produk" />
      <button class="chip" :aria-pressed="filter === 'all'" @click="filter = 'all'">Semua ({{ data.products.length }})</button>
      <button class="chip" :aria-pressed="filter === 'active'" @click="filter = 'active'">Tayang ({{ nActive }})</button>
      <button class="chip" :aria-pressed="filter === 'archived'" @click="filter = 'archived'">Arsip ({{ data.products.length - nActive }})</button>
    </div>
    <p v-if="data.fromCache" class="mt-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Mode offline: menampilkan cache. Perubahan teks produk akan disinkronkan saat online.</p>

    <div v-if="loading" class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Skeleton v-for="n in 6" :key="n" class="h-72" /></div>
    <EmptyState v-else-if="error" title="Gagal memuat katalog" :text="error"><button class="btn btn-primary" @click="load">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!list.length" title="Belum ada produk" text="Tambahkan produk pertama atau ubah filter pencarian." />
    <div v-else class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="p in list" :key="p.id" class="rounded-3xl border border-ink/10 bg-card p-4">
        <img v-if="p.images[0] && !p.id.startsWith('local-')" :src="mediaUrl(p.images[0])" :alt="p.name" loading="lazy" class="aspect-[16/9] w-full rounded-2xl object-cover" />
        <div v-else class="grid aspect-[16/9] place-items-center rounded-2xl bg-surface text-sm text-muted">Belum ada foto</div>
        <h2 class="mt-3 font-sans text-lg font-bold">{{ p.name }}</h2>
        <p class="text-sm text-muted">{{ catName(p.category_id) }}<span v-if="p.id.startsWith('local-')"> · menunggu sinkron</span></p>
        <div class="mt-2 flex items-center justify-between">
          <span class="font-bold text-primary tabular">{{ formatRupiah(p.price_min) }}</span>
          <span class="rounded-full px-3 py-1 text-sm font-semibold" :class="p.is_active ? 'bg-green-100 text-success' : 'bg-ink/10 text-muted'">{{ p.is_active ? 'Tayang' : 'Arsip' }}</span>
        </div>
        <button class="btn btn-ghost mt-3 w-full border-ink/10 !bg-surface" @click="editing = p">Edit Produk</button>
      </article>
    </div>

    <ProductEditorSheet v-if="editing" :product="editing === 'new' ? null : editing" :categories="data.categories" @close="editing = null" @saved="saved" />
  </div>
</template>
