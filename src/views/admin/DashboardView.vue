<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import type { Product } from '@shared/types'
import Skeleton from '@/components/ui/Skeleton.vue'

const products = ref<Product[]>([])
const loading = ref(true)
const fromCache = ref(false)

onMounted(async () => {
  try {
    const r = await loadAdminCatalog()
    products.value = r.products
    fromCache.value = r.fromCache
  } finally {
    loading.value = false
  }
})
const active = computed(() => products.value.filter((p) => p.is_active).length)
const archived = computed(() => products.value.length - active.value)
const cards = computed(() => [
  { label: 'Produk tayang', value: active.value, to: '/admin/katalog' },
  { label: 'Produk arsip', value: archived.value, to: '/admin/katalog' },
  { label: 'Order aktif', value: '—', to: '/admin/order', note: 'Slice 3' },
  { label: 'Profit bulan ini', value: '—', to: '/admin/keuangan', note: 'Slice 4' },
])
</script>

<template>
  <div>
    <h1 class="text-3xl font-bold">Ringkasan</h1>
    <p class="mt-1 text-muted">Selamat datang kembali di studio 👋</p>
    <p v-if="fromCache" class="mt-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Menampilkan data dari cache offline.</p>
    <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <template v-if="loading"><Skeleton v-for="n in 4" :key="n" class="h-28" /></template>
      <RouterLink v-else v-for="c in cards" :key="c.label" :to="c.to" class="rounded-3xl border border-ink/10 bg-card p-5">
        <p class="text-sm text-muted">{{ c.label }}</p>
        <p class="mt-2 font-display text-4xl font-bold text-primary tabular">{{ c.value }}</p>
        <p v-if="c.note" class="eyebrow mt-1 text-muted">Segera · {{ c.note }}</p>
      </RouterLink>
    </div>
  </div>
</template>
