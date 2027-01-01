<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { useCart } from '@/composables/useCart'
import { mediaUrl } from '@/lib/api'
import { vReveal } from '@/lib/motion'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo'
import { formatEstimate, formatShort } from '@/lib/format'
import { trackViewContent } from '@/lib/metaPixel'
import ProductLightbox from '@/components/public/catalog/ProductLightbox.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const { categories, products, loading, error, reload } = useCatalog()
const cart = useCart()

const byCat = computed(() => {
  return categories.value
    .map((c) => {
      const items = products.value.filter((p) => p.category_id === c.id)
      const photos: string[] = []
      for (const item of items) {
        if (item.images[0] && !photos.includes(item.images[0])) photos.push(item.images[0])
      }
      for (const item of items) {
        for (const img of item.images) {
          if (photos.length >= 3) break
          if (img && !photos.includes(img)) photos.push(img)
        }
      }
      return { c, items, photos: photos.slice(0, 3) }
    })
    .filter((x) => x.items.length)
})

const openProduct = computed(() => products.value.find((p) => p.slug === route.params.slug))
const openCategory = computed(() => categories.value.find((c) => c.id === openProduct.value?.category_id))
const siblings = computed(() => (openProduct.value ? products.value.filter((p) => p.category_id === openProduct.value!.category_id) : []))

let lastViewedProductId: string | null = null
watch(
  openProduct,
  (p) => {
    if (!p) {
      lastViewedProductId = null
      return
    }
    if (p.id === lastViewedProductId) return
    lastViewedProductId = p.id
    trackViewContent({
      content_name: p.name,
      content_ids: [p.id],
      content_type: 'product',
      content_category: openCategory.value?.name,
      value: p.price_min,
      currency: 'IDR',
    })
  },
  { immediate: true },
)

useHead({
  title: computed(() => (openProduct.value ? `${openProduct.value.name} — Cynest Creative Studio` : 'Katalog Produk — Cynest Creative Studio')),
  link: [{ rel: 'canonical', href: computed(() => (openProduct.value ? `${SITE_URL}/katalog/${openProduct.value.slug}` : `${SITE_URL}/katalog`)) }],
  meta: [
    { name: 'description', content: computed(() => openProduct.value?.summary || 'Katalog gantungan kunci, frame foto, plakat wisuda & souvenir custom dari Cynest Creative Studio.') },
    { property: 'og:title', content: computed(() => openProduct.value?.name ?? 'Katalog Cynest Creative Studio') },
    { property: 'og:description', content: computed(() => openProduct.value?.summary || 'Katalog gantungan kunci, frame foto, plakat wisuda & souvenir custom dari Cynest Creative Studio.') },
    { property: 'og:image', content: computed(() => (openProduct.value?.images[0] ? absoluteUrl(mediaUrl(openProduct.value.images[0])) : DEFAULT_OG_IMAGE)) },
    { property: 'og:url', content: computed(() => (openProduct.value ? `${SITE_URL}/katalog/${openProduct.value.slug}` : `${SITE_URL}/katalog`)) },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:type', content: computed(() => (openProduct.value ? 'product' : 'website')) },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
})

const open = (slug: string) => router.push(`/katalog/${slug}`)
const close = () => router.push('/katalog')
const select = (slug: string) => slug !== route.params.slug && router.replace(`/katalog/${slug}`)

const cartBump = ref(false)
let bumpTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => cart.totalQty.value,
  (next, prev) => {
    if (next > prev) {
      cartBump.value = false
      clearTimeout(bumpTimer)
      requestAnimationFrame(() => {
        cartBump.value = true
        bumpTimer = setTimeout(() => { cartBump.value = false }, 240)
      })
    }
  },
)
</script>

<template>
  <div class="mx-auto max-w-[1200px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
    <!-- Clean Editorial Header (Figcraft PUB-D2 / PUB-M2) -->
    <section class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div class="max-w-2xl">
        <span class="tag-label hero-stagger" style="--stagger: 0">[ 02 · Katalog kategori ]</span>
        <h1 class="hero-stagger mt-3 text-3xl font-extrabold md:text-5xl" style="--stagger: 1">Jelajahi Karya Berdasarkan Kategori</h1>
        <p class="hero-stagger mt-3 text-sm text-muted md:text-base" style="--stagger: 2">
          <span class="md:hidden">Ketuk salah satu kategori untuk melihat galeri karya &amp; masukkan beberapa varian ke keranjang.</span>
          <span class="hidden md:inline">Klik salah satu kategori untuk melihat galeri karya &amp; masukkan beberapa varian ke keranjang.</span>
        </p>
        <p class="eyebrow mt-4 inline-flex items-center rounded-full bg-ink/5 px-3.5 py-1.5 text-primary md:hidden">
          {{ categories.length + 1 }} koleksi · Bisa satuan &amp; event
        </p>
      </div>
      <div class="hidden shrink-0 rounded-2xl border border-ink/10 bg-ink/[0.04] px-4 py-2.5 text-right md:block">
        <p class="eyebrow text-primary">{{ categories.length + 1 }} koleksi studio</p>
        <p class="mt-0.5 text-xs font-bold text-ink">Bisa Satuan · Bisa Event</p>
      </div>
    </section>

    <div v-if="loading" class="mt-8 grid gap-5 md:grid-cols-2"><Skeleton v-for="n in 4" :key="n" class="h-96" /></div>
    <EmptyState v-else-if="error" title="Katalog belum bisa dimuat" :text="error"><button class="btn btn-primary" @click="reload">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!byCat.length" title="Katalog belum tersedia" text="Ajukan custom order langsung ke studio."><RouterLink to="/custom" class="btn btn-primary">Ajukan Custom Order →</RouterLink></EmptyState>

    <div v-else class="mt-8 grid gap-5 md:grid-cols-2">
      <article v-for="({ c, items, photos }, n) in byCat" :key="c.id" v-reveal="(n % 2) * 70" class="group card-lift flex cursor-pointer flex-col rounded-3xl border-2 border-ink bg-card p-3 md:p-4" @click="open(items[0].slug)">
        <button
          class="grid h-56 w-full gap-2 overflow-hidden rounded-2xl text-left sm:h-64"
          :class="photos.length >= 3 ? 'grid-cols-[2fr_1fr] grid-rows-2' : photos.length === 2 ? 'grid-cols-[1.5fr_1fr] grid-rows-1' : 'grid-cols-1 grid-rows-1'"
          :aria-label="`Buka galeri ${c.name}`"
          @click.stop="open(items[0].slug)"
        >
          <span
            v-if="photos[0]"
            class="block h-full min-h-0 w-full overflow-hidden rounded-2xl"
            :class="photos.length >= 3 ? 'row-span-2' : ''"
          >
            <img
              :src="mediaUrl(photos[0])"
              :alt="items[0].name"
              loading="lazy"
              class="card-zoom-img h-full w-full object-cover"
            />
          </span>
          <span v-if="photos[1]" class="block h-full min-h-0 w-full overflow-hidden rounded-2xl">
            <img
              :src="mediaUrl(photos[1])"
              alt=""
              loading="lazy"
              class="card-zoom-img h-full w-full object-cover"
            />
          </span>
          <span v-if="photos[2]" class="block h-full min-h-0 w-full overflow-hidden rounded-2xl">
            <img
              :src="mediaUrl(photos[2])"
              alt=""
              loading="lazy"
              class="card-zoom-img h-full w-full object-cover"
            />
          </span>
        </button>
        <div class="flex flex-1 flex-col px-1 pb-1 pt-4">
          <div class="flex items-center justify-between gap-2">
            <p class="eyebrow text-primary">{{ String(n + 1).padStart(2, '0') }} / {{ c.badge || 'Koleksi' }} · {{ items.length }} karya</p>
            <span class="tag-label shrink-0 !rounded-lg !px-3 !py-1.5 !text-xs sm:!text-sm">Start from {{ formatShort(Math.min(...items.map((p) => p.price_min))) }}</span>
          </div>
          <h2 class="mt-2 text-2xl font-bold">{{ c.name }}</h2>
          <p class="mb-4 mt-1 text-sm text-muted">{{ c.description }}</p>
          <div class="mt-auto flex items-center justify-between gap-3 border-t border-ink/10 pt-3.5">
            <p class="text-xs text-muted sm:text-sm">{{ [c.min_order_label, c.lead_time_label].filter(Boolean).join(' · ') }}</p>
            <button class="btn btn-primary shrink-0 whitespace-nowrap !px-4 !text-xs sm:!px-5 sm:!text-sm" @click.stop="open(items[0].slug)">
              Buka Galeri<span class="hidden sm:inline">&nbsp;({{ items.length }})</span> <span class="arrow-shift" aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </article>

      <!-- Kartu 06: Lain-Lain (Custom Bebas) -->
      <article v-reveal="(byCat.length % 2) * 70" class="group card-lift flex cursor-pointer flex-col rounded-3xl border-2 border-ink bg-card p-3 md:p-4" @click="router.push('/custom')">
        <RouterLink to="/custom" class="grid h-56 w-full grid-cols-[2fr_1fr] grid-rows-2 gap-2 overflow-hidden rounded-2xl text-left sm:h-64" aria-label="Ajukan Custom Order Lain-Lain">
          <span class="row-span-2 block h-full min-h-0 w-full overflow-hidden rounded-2xl">
            <img src="/img/workspace-design.webp" alt="Konsultasi & desain custom studio Cynest" loading="lazy" class="card-zoom-img h-full w-full object-cover" />
          </span>
          <span class="block h-full min-h-0 w-full overflow-hidden rounded-2xl">
            <img src="/img/hero-workshop.webp" alt="" loading="lazy" class="card-zoom-img h-full w-full object-cover" />
          </span>
          <span class="block h-full min-h-0 w-full overflow-hidden rounded-2xl">
            <img src="/img/laser-wood.webp" alt="" loading="lazy" class="card-zoom-img h-full w-full object-cover" />
          </span>
        </RouterLink>
        <div class="flex flex-1 flex-col px-1 pb-1 pt-4">
          <div class="flex items-center justify-between gap-2">
            <p class="eyebrow text-primary">{{ String(byCat.length + 1).padStart(2, '0') }} / Custom Lab · Ide Bebas</p>
            <span class="tag-label shrink-0">Konsultasi</span>
          </div>
          <h2 class="mt-2 text-2xl font-bold">Lain-Lain (Custom Bebas)</h2>
          <p class="mb-4 mt-1 text-sm text-muted">Custom suka-suka di luar list produk Cynest — alur Konsultasi → Desain → Deal → Proses.</p>
          <div class="mt-auto flex items-center justify-between gap-3 border-t border-ink/10 pt-3.5">
            <p class="text-xs text-muted sm:text-sm">Bebas bentuk &amp; bahan · 3–7 hari</p>
            <RouterLink to="/custom" class="btn btn-primary shrink-0 whitespace-nowrap !px-4 !text-xs sm:!px-5 sm:!text-sm">
              Ajukan Custom <span class="arrow-shift" aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>
      </article>
    </div>

    <section v-reveal class="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-accent p-6 md:flex-row md:items-center md:p-8">
      <div>
        <p class="eyebrow text-primary-deep">[ Custom lab · ide bebas ]</p>
        <h2 class="mt-1 text-2xl font-extrabold">Belum ketemu bentuk yang dicari? Bisa request custom.</h2>
        <p class="mt-1">Kirim sketsa atau foto ide kamu — langsung terhubung ke WhatsApp studio.</p>
      </div>
      <RouterLink to="/custom" class="btn btn-primary shrink-0">Ajukan Custom Order <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
    </section>

    <Transition name="ui-slide-up">
      <button v-if="cart.count.value" class="safe-bottom fixed bottom-4 right-4 z-30 flex items-center gap-3 rounded-full border-2 border-highlight bg-primary py-2 pl-2 pr-5 text-left text-white shadow-xl" @click="cart.open.value = true">
        <span class="grid size-9 place-items-center rounded-full bg-highlight font-bold text-ink" :class="{ 'badge-bump': cartBump }">{{ cart.count.value }}</span>
        <span class="text-sm"><b>Keranjang Pesanan · {{ cart.count.value }} Item</b><br /><span class="text-highlight">Est. {{ formatEstimate(cart.estMin.value, cart.estMax.value) }} · Buka →</span></span>
      </button>
    </Transition>

    <ProductLightbox v-if="openProduct" :key="openCategory?.id" :product="openProduct" :category="openCategory" :siblings="siblings" @close="close" @select="select" />
  </div>
</template>
