<script setup lang="ts">
import { confirmDialog } from '@/composables/useConfirm'
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref } from 'vue'
import { loadAdminCatalog, removeCategory, saveCategory, type AdminCatalog } from '@/repositories/adminCatalogRepository'
import { mediaUrl } from '@/lib/api'
import { formatPriceRange } from '@/lib/format'
import { refreshPending } from '@/services/syncEngine'
import type { Product } from '@shared/types'
import ProductEditorSheet from '@/components/admin/ProductEditorSheet.vue'
import ProductPreviewModal from '@/components/admin/ProductPreviewModal.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const data = ref<AdminCatalog>({ categories: [], products: [], fromCache: false })
const loading = ref(true)
const error = ref('')
const q = ref('')
const filter = ref<'all' | 'archived' | string>('all')
const editing = ref<Product | null | 'new'>(null)
const previewing = ref<Product | null>(null)
const catById = (id: string) => data.value.categories.find((c) => c.id === id)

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
    if (filter.value === 'archived') {
      if (p.is_active) return false
    } else if (filter.value !== 'all' && p.category_id !== filter.value) {
      return false
    }
    const cat = catName(p.category_id)
    return !q.value || (p.name + p.material + cat).toLowerCase().includes(q.value.toLowerCase())
  }),
)
const nArchived = computed(() => data.value.products.filter((p) => !p.is_active).length)
const countByCat = (id: string) => data.value.products.filter((p) => p.category_id === id).length
const catName = (id: string) => data.value.categories.find((c) => c.id === id)?.name ?? '—'
const catShort = (id: string) => catName(id)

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
  if (!(await confirmDialog({ title: 'Hapus kategori ini?', message: 'Kategori hanya bisa dihapus jika tidak dipakai produk mana pun.', confirmText: 'Hapus', danger: true }))) return
  try {
    await removeCategory(id)
    await load()
  } catch (e) {
    catErr.value = e instanceof Error ? e.message : 'Gagal'
  }
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Katalog &amp; Galeri Karya</h1>
        <p class="mt-0.5 text-sm text-muted">Sinkron ke {{ data.categories.length || 4 }} Kategori Bento &amp; Lightbox di web publik</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-outline !min-h-10 !rounded-xl !text-xs" @click="catOpen = !catOpen; editCat()">
          Kelola Kategori ({{ data.categories.length }})
        </button>
        <button type="button" class="btn btn-primary !min-h-10 !rounded-xl !text-xs" :disabled="!data.categories.length" @click="editing = 'new'">
          + Tambah Karya
        </button>
      </div>
    </header>

    <Transition name="ui-pop">
      <section v-if="catOpen" class="rounded-2xl border border-ink/10 bg-card p-5">
      <div class="flex items-center justify-between">
        <div>
          <p class="eyebrow text-primary">Kelola kategori bento web publik</p>
          <h2 class="font-sans text-lg font-bold">Kategori Katalog Studio ({{ data.categories.length }})</h2>
        </div>
        <button type="button" class="btn btn-ghost !min-h-9 !text-xs" @click="catOpen = false">Tutup ✕</button>
      </div>
      <ul class="mt-4 space-y-2">
        <li v-for="(c, idx) in data.categories" :key="c.id" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
          <div>
            <p class="font-bold">{{ String(idx + 1).padStart(2, '0') }} · {{ c.name }}</p>
            <p class="text-xs text-muted">{{ c.badge || 'Koleksi' }} · {{ countByCat(c.id) }} Karya · {{ c.min_order_label }} · {{ c.lead_time_label }}</p>
          </div>
          <span class="flex gap-2">
            <button type="button" class="btn btn-outline !min-h-9 !rounded-xl !px-3 !text-xs" @click="editCat(c)">Edit</button>
            <button type="button" class="btn btn-danger !min-h-9 !rounded-xl !px-3 !text-xs" @click="delCat(c.id)">Hapus</button>
          </span>
        </li>
      </ul>
      <form class="mt-4 grid gap-3 border-t border-ink/10 pt-4 md:grid-cols-2" @submit.prevent="submitCat">
        <input v-model="catForm.name" class="input" placeholder="Nama kategori *" required maxlength="80" />
        <input v-model="catForm.badge" class="input" placeholder="Badge (mis. BEST SELLER)" maxlength="40" />
        <input v-model="catForm.description" class="input md:col-span-2" placeholder="Deskripsi singkat" maxlength="300" />
        <input v-model="catForm.min_order_label" class="input" placeholder="Min. order (mis. Min. 1 pcs)" />
        <input v-model="catForm.lead_time_label" class="input" placeholder="Lama pengerjaan (mis. 3–5 hari kerja)" />
        <NumberInput v-model="catForm.sort_order" class="input" placeholder="Urutan" />
        <button class="btn btn-primary !rounded-xl">{{ catForm.id ? 'Simpan Kategori' : '+ Tambah Kategori Baru' }}</button>
        <p v-if="catErr" role="alert" class="text-sm text-danger md:col-span-2">{{ catErr }}</p>
      </form>
      </section>
    </Transition>

    <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <input v-model="q" type="search" class="input !min-h-10 !w-full shrink-0 !rounded-xl !bg-card sm:!w-64" placeholder="Cari karya atau kategori…" aria-label="Cari karya" />
      <div class="flex flex-nowrap gap-2 overflow-x-auto scrollbar-none pb-0.5">
        <button type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="filter === 'all'" @click="filter = 'all'">Semua ({{ data.products.length }})</button>
        <button v-for="c in data.categories" :key="c.id" type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="filter === c.id" @click="filter = c.id">
          {{ catShort(c.id) }} ({{ countByCat(c.id) }})
        </button>
        <button v-if="nArchived" type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="filter === 'archived'" @click="filter = 'archived'">Arsip ({{ nArchived }})</button>
      </div>
    </div>
    <p v-if="data.fromCache" class="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Mode offline: menampilkan cache. Perubahan teks produk akan disinkronkan saat online.</p>

    <div v-if="loading" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Skeleton v-for="n in 6" :key="n" class="h-72" /></div>
    <EmptyState v-else-if="error" title="Gagal memuat katalog" :text="error"><button class="btn btn-primary" @click="load">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!list.length" title="Belum ada karya" text="Tambahkan karya pertama atau ubah filter pencarian." />
    <div v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="p in list"
        :key="p.id"
        class="group flex cursor-pointer flex-col rounded-2xl border border-ink/10 bg-card p-4 transition-shadow hover:shadow-md"
        @click="previewing = p"
      >
        <div class="overflow-hidden rounded-2xl">
          <img v-if="p.images[0] && !p.id.startsWith('local-')" :src="mediaUrl(p.images[0])" :alt="p.name" loading="lazy" class="card-zoom-img aspect-[16/9] w-full object-cover" />
          <div v-else class="grid aspect-[16/9] place-items-center bg-surface text-sm text-muted">Belum ada foto</div>
        </div>
        <div class="mt-3 flex items-center justify-between gap-2">
          <p class="eyebrow text-primary">{{ catShort(p.category_id) }} · {{ p.images.length }} foto</p>
          <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/10 text-muted'">{{ p.is_active ? 'Tayang' : 'Arsip' }}</span>
        </div>
        <h2 class="mt-1.5 font-sans text-lg font-bold">{{ p.name }}</h2>
        <p class="mb-3 mt-1 text-xs text-muted tabular">
          {{ formatPriceRange(p.price_min, p.price_max) }} / {{ p.price_unit }} · Min. {{ p.min_order_qty }}<template v-if="p.is_featured"> · Beranda</template><template v-if="p.id.startsWith('local-')"> · menunggu sinkron</template>
        </p>
        <button type="button" class="btn mt-auto w-full !min-h-10 !rounded-xl bg-surface !text-xs text-primary hover:bg-ink/5" @click.stop="editing = p">Edit Karya &amp; Galeri</button>
      </article>
    </div>

    <ProductPreviewModal v-if="previewing" :product="previewing" :category="catById(previewing.category_id)" @close="previewing = null" @edit="editing = $event" />
    <ProductEditorSheet v-if="editing" :product="editing === 'new' ? null : editing" :categories="data.categories" @close="editing = null" @saved="saved" />
  </div>
</template>
