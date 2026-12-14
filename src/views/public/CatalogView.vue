<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { useCart } from '@/composables/useCart'
import { mediaUrl } from '@/lib/api'
import { formatEstimate, formatShort } from '@/lib/format'
import ProductLightbox from '@/components/public/catalog/ProductLightbox.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const { categories, products, loading, error, reload } = useCatalog()
const cart = useCart()

const q = ref('')
const activeCat = ref<string>('all')

const byCat = computed(() => {
  const term = q.value.trim().toLowerCase()
  return categories.value
    .filter((c) => activeCat.value === 'all' || c.id === activeCat.value)
    .map((c) => {
      const items = products.value.filter((p) => p.category_id === c.id)
      const hit = !term || c.name.toLowerCase().includes(term) || c.description.toLowerCase().includes(term) || items.some((p) => (p.name + p.material + p.summary).toLowerCase().includes(term))
      return { c, items, hit }
    })
    .filter((x) => x.hit && x.items.length)
})

const openProduct = computed(() => products.value.find((p) => p.slug === route.params.slug))
const openCategory = computed(() => categories.value.find((c) => c.id === openProduct.value?.category_id))
const siblings = computed(() => (openProduct.value ? products.value.filter((p) => p.category_id === openProduct.value!.category_id) : []))

useHead({
  title: computed(() => (openProduct.value ? `${openProduct.value.name} — Cynest Creative Studio` : 'Katalog Produk — Cynest Creative Studio')),
  meta: [
    { name: 'description', content: computed(() => openProduct.value?.summary || 'Katalog gantungan kunci, frame foto, plakat wisuda & souvenir custom dari Cynest Creative Studio.') },
    { property: 'og:title', content: computed(() => openProduct.value?.name ?? 'Katalog Cynest Creative Studio') },
    { property: 'og:image', content: computed(() => (openProduct.value?.images[0] ? mediaUrl(openProduct.value.images[0]) : '/img/hero-workshop.webp')) },
  ],
})

const open = (slug: string) => router.push(`/katalog/${slug}`)
const close = () => router.push('/katalog')
const select = (slug: string) => slug !== route.params.slug && router.replace(`/katalog/${slug}`)
</script>

<template>
  <div class="mx-auto max-w-[1200px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
    <section class="relative">
      <span class="eyebrow tab-shape inline-block bg-primary px-5 py-2.5 text-highlight">Katalog kategori · {{ categories.length }} koleksi studio</span>
      <div class="rounded-b-[1.75rem] rounded-tr-[1.75rem] bg-primary p-6 md:p-10">
        <h1 class="text-3xl font-extrabold text-white md:text-4xl">Jelajahi Karya Berdasarkan Kategori</h1>
        <p class="mt-3 max-w-2xl text-white/85">Klik kartu kategori untuk melihat galeri lengkap &amp; masukkan beberapa varian ke keranjang sekaligus.</p>
        <div class="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <label class="block w-full lg:max-w-sm"><span class="sr-only">Cari produk</span>
            <input v-model="q" type="search" class="input !rounded-full !bg-white" placeholder="Cari kategori, ganci, frame, plakat..." />
          </label>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
            <button class="chip !border-transparent !bg-primary-deep !text-white" :aria-pressed="activeCat === 'all'" :class="{ '!bg-highlight !text-ink': activeCat === 'all' }" @click="activeCat = 'all'">Semua ({{ categories.length }})</button>
            <button v-for="c in categories" :key="c.id" class="chip !border-transparent !bg-primary-deep !text-white" :class="{ '!bg-highlight !text-ink': activeCat === c.id }" :aria-pressed="activeCat === c.id" @click="activeCat = c.id">{{ c.name.replace(/\(.*\)/, '').split(' & ')[0].trim() }}</button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="loading" class="mt-8 grid gap-5 md:grid-cols-2"><Skeleton v-for="n in 4" :key="n" class="h-96" /></div>
    <EmptyState v-else-if="error" title="Katalog belum bisa dimuat" :text="error"><button class="btn btn-primary" @click="reload">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!byCat.length" title="Tidak ada hasil" text="Coba kata kunci lain atau ajukan custom order."><RouterLink to="/custom" class="btn btn-primary">Ajukan Custom Order →</RouterLink></EmptyState>

    <div v-else class="mt-8 grid gap-5 md:grid-cols-2">
      <article v-for="({ c, items }, n) in byCat" :key="c.id" class="rounded-3xl border-2 border-ink bg-card p-3 md:p-4">
        <button class="grid w-full grid-cols-[2fr_1fr] gap-2 text-left" :aria-label="`Buka galeri ${c.name}`" @click="open(items[0].slug)">
          <img :src="mediaUrl(items[0].images[0])" :alt="items[0].name" loading="lazy" class="row-span-2 aspect-square h-full w-full rounded-2xl object-cover" />
          <img v-if="items[1] || items[0].images[1]" :src="mediaUrl(items[1]?.images[0] ?? items[0].images[1])" alt="" loading="lazy" class="aspect-[4/3] w-full rounded-2xl object-cover" />
          <img v-if="items[2] || items[0].images[2]" :src="mediaUrl(items[2]?.images[0] ?? items[0].images[2])" alt="" loading="lazy" class="aspect-[4/3] w-full rounded-2xl object-cover" />
        </button>
        <div class="px-1 pb-1 pt-4">
          <div class="flex items-center justify-between gap-2">
            <p class="eyebrow text-primary">{{ String(n + 1).padStart(2, '0') }} / {{ c.badge || 'Koleksi' }} · {{ items.length }} karya</p>
            <span class="tag-label">Start from {{ formatShort(Math.min(...items.map((p) => p.price_min))) }}</span>
          </div>
          <h2 class="mt-2 text-2xl font-bold">{{ c.name }}</h2>
          <p class="mt-1 text-sm text-muted">{{ c.description }}</p>
          <div class="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
            <p class="text-sm">{{ [c.min_order_label, c.lead_time_label].filter(Boolean).join(' · ') }}</p>
            <button class="btn btn-primary" @click="open(items[0].slug)">Buka Galeri ({{ items.length }}) →</button>
          </div>
        </div>
      </article>
    </div>

    <section class="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-accent p-6 md:flex-row md:items-center md:p-8">
      <div>
        <p class="eyebrow text-primary-deep">[ Custom lab · ide bebas ]</p>
        <h2 class="mt-1 text-2xl font-extrabold">Belum ketemu bentuk yang dicari? Bisa request custom!</h2>
        <p class="mt-1">Kirim sketsa atau foto ide kamu — langsung terhubung ke WhatsApp studio.</p>
      </div>
      <RouterLink to="/custom" class="btn btn-primary shrink-0">Ajukan Custom Order →</RouterLink>
    </section>

    <button v-if="cart.count.value" class="safe-bottom fixed bottom-4 right-4 z-30 flex items-center gap-3 rounded-full border-2 border-highlight bg-primary py-2 pl-2 pr-5 text-left text-white shadow-xl" @click="cart.open.value = true">
      <span class="grid size-9 place-items-center rounded-full bg-highlight font-bold text-ink">{{ cart.count.value }}</span>
      <span class="text-sm"><b>Keranjang Pesanan · {{ cart.count.value }} Item</b><br /><span class="text-highlight">Est. {{ formatEstimate(cart.estMin.value, cart.estMax.value) }} · Buka →</span></span>
    </button>

    <ProductLightbox v-if="openProduct" :key="openCategory?.id" :product="openProduct" :category="openCategory" :siblings="siblings" @close="close" @select="select" />
  </div>
</template>
