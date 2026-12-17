<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { mediaUrl } from '@/lib/api'
import { vReveal } from '@/lib/motion'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo'
import { formatShort } from '@/lib/format'
import Skeleton from '@/components/ui/Skeleton.vue'

interface MarqueeTile {
  key: string
  src: string
  name: string
  slug: string
  material: string
  priceMin: number
}

interface BentoCluster {
  id: string
  type: 'A' | 'B'
  tiles: MarqueeTile[]
}

const { settings, products, loading } = useCatalog()

useHead({
  title: 'Tentang Studio — Cynest Creative Studio',
  link: [{ rel: 'canonical', href: `${SITE_URL}/tentang` }],
  meta: [
    {
      name: 'description',
      content:
        'CYNEST Creative Studio adalah studio kreatif yang berfokus pada pembuatan produk custom, kerajinan, dan karya visual. Because every idea deserves to become something real.',
    },
    { property: 'og:title', content: `Tentang Studio — ${SITE_NAME}` },
    {
      property: 'og:description',
      content: 'Studio kreatif untuk produk custom, kerajinan, dan karya visual dari Wanayasa, Banjarnegara.',
    },
    {
      property: 'og:image',
      content: computed(() =>
        settings.value.workshop_photos.hero
          ? absoluteUrl(mediaUrl(settings.value.workshop_photos.hero))
          : DEFAULT_OG_IMAGE,
      ),
    },
    { property: 'og:url', content: `${SITE_URL}/tentang` },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:locale', content: 'id_ID' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
})

const values = ['Creative', 'Industrial', 'Playful', 'Experimental', 'Approachable']

const marqueeTiles = computed<MarqueeTile[]>(() => {
  const active = products.value.filter((p) => p.is_active && !p.deleted_at && p.images.length > 0)
  if (!active.length) return []

  const tiles: MarqueeTile[] = []
  for (const p of active) {
    const src = mediaUrl(p.images[0])
    if (src) {
      tiles.push({
        key: `${p.id}-0`,
        src,
        name: p.name,
        slug: p.slug,
        material: p.material,
        priceMin: p.price_min,
      })
    }
  }

  if (tiles.length < 7) {
    for (const p of active) {
      for (let i = 1; i < p.images.length; i++) {
        const src = mediaUrl(p.images[i])
        if (src) {
          tiles.push({
            key: `${p.id}-${i}`,
            src,
            name: p.name,
            slug: p.slug,
            material: p.material,
            priceMin: p.price_min,
          })
        }
      }
    }
  }

  return tiles
})

const bentoClusters = computed<BentoCluster[]>(() => {
  const tiles = marqueeTiles.value
  if (!tiles.length) return []

  const clusters: BentoCluster[] = []
  let cursor = 0
  let clusterIdx = 0

  // Ensure at least 2 clusters (A + B) and consume all unique tiles cleanly
  while (clusters.length < 2 || cursor < tiles.length) {
    const type: 'A' | 'B' = clusterIdx % 2 === 0 ? 'A' : 'B'
    const needed = type === 'A' ? 3 : 4
    const slice: MarqueeTile[] = []
    for (let i = 0; i < needed; i++) {
      const tile = tiles[(cursor + i) % tiles.length]
      slice.push({
        ...tile,
        key: `${tile.key}-c${clusterIdx}-${i}`,
      })
    }
    clusters.push({
      id: `cluster-${clusterIdx}`,
      type,
      tiles: slice,
    })
    cursor += needed
    clusterIdx += 1
    if (clusterIdx >= 8) break
  }

  return clusters
})

function tileSpanClass(type: 'A' | 'B', idx: number): string {
  if (type === 'A') {
    return idx === 0 ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1'
  }
  if (idx === 0) return 'col-span-1 row-span-2'
  if (idx === 1) return 'col-span-2 row-span-1'
  return 'col-span-1 row-span-1'
}
</script>

<template>
  <div>
    <!-- TOP: ANIMATED VIDEO BANNER -->
    <section class="relative aspect-[16/10] w-full overflow-hidden bg-primary-deep sm:aspect-[16/9] md:aspect-[21/9] md:max-h-[75vh]">
      <video
        autoplay
        muted
        loop
        playsinline
        preload="metadata"
        poster="/video/studio-banner-poster.webp"
        class="size-full object-cover"
        aria-label="Animasi laser engraving logo Cynest Creative Studio"
      >
        <source src="/video/studio-banner.webm" type="video/webm" />
        <source src="/video/studio-banner.mp4" type="video/mp4" />
      </video>

      <div
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent"
        aria-hidden="true"
      ></div>

      <div class="absolute inset-x-0 bottom-0">
        <div class="mx-auto flex max-w-[1200px] flex-col justify-end px-5 pb-6 text-white md:px-8 md:pb-10 lg:pb-12">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="eyebrow rounded bg-highlight px-2.5 py-1 text-ink">[ Tentang Studio · Cynest ]</span>
            <span class="eyebrow rounded-full border border-white/25 bg-ink/40 px-3 py-1 text-white/90 backdrop-blur-sm">
              {{ settings.address }} · {{ settings.operational_status }}
            </span>
          </div>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
            CYNEST Creative Studio
          </h1>
        </div>
      </div>
    </section>

    <!-- MIDDLE: STUDIO STORY & MANIFESTO -->
    <section class="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-20">
      <div class="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div v-reveal class="lg:col-span-7">
          <span class="eyebrow inline-block rounded bg-primary px-2.5 py-1 text-highlight">
            [ 01 · Profil &amp; Cerita Studio ]
          </span>
          <h2 class="mt-4 text-3xl font-bold leading-tight md:text-4xl">
            Dari Ide Sederhana Menjadi Karya Nyata.
          </h2>

          <div class="mt-5 space-y-4 text-base leading-relaxed text-ink/85 md:text-lg">
            <p>
              CYNEST Creative Studio adalah studio kreatif yang berfokus pada pembuatan produk custom, kerajinan, dan
              karya visual. Kami menggabungkan ide, desain, dan proses produksi untuk menghadirkan berbagai karya yang
              unik, fungsional, dan memiliki karakter. Dari ide sederhana hingga menjadi sesuatu yang nyata, kami
              percaya setiap kreativitas punya potensi untuk diwujudkan.
            </p>
            <p>
              Kami mengeksplorasi berbagai produk yang tidak hanya menarik secara visual, tetapi juga memiliki fungsi
              dan nilai personal.
            </p>
          </div>

          <ul class="mt-7 flex flex-wrap gap-2" aria-label="Nilai karakter studio">
            <li
              v-for="v in values"
              :key="v"
              class="eyebrow rounded-full border border-ink/10 bg-ink/[0.05] px-3.5 py-1.5 text-primary"
            >
              {{ v }}
            </li>
          </ul>
        </div>

        <aside class="flex flex-col gap-4 lg:col-span-5">
          <div v-reveal="80" class="card-lift rounded-3xl bg-primary p-6 text-white md:p-8">
            <div class="flex items-center justify-between gap-4">
              <span class="eyebrow text-highlight">[ Manifesto ]</span>
              <img
                src="/brand/cynest-logo-lime-white.svg"
                alt=""
                width="48"
                height="48"
                class="h-10 w-auto opacity-95"
              />
            </div>
            <blockquote class="mt-5 font-display text-2xl font-bold leading-snug text-white md:text-3xl">
              “Because every idea deserves to become something real.”
            </blockquote>
            <p class="mt-3 text-sm text-white/75">
              {{ settings.studio_name }} — {{ settings.tagline }}
            </p>
          </div>

          <div v-reveal="140" class="rounded-3xl border border-ink/10 bg-card p-6">
            <p class="eyebrow text-primary">[ Info Workshop ]</p>
            <dl class="mt-4 grid gap-3 text-sm">
              <div class="flex items-baseline justify-between gap-4 border-b border-ink/10 pb-2.5">
                <dt class="text-muted">Lokasi Studio</dt>
                <dd class="text-right font-semibold text-ink">{{ settings.address }}</dd>
              </div>
              <div class="flex items-baseline justify-between gap-4 border-b border-ink/10 pb-2.5">
                <dt class="text-muted">Estimasi Produksi</dt>
                <dd class="text-right font-semibold text-ink">{{ settings.default_lead_time }}</dd>
              </div>
            </dl>
            <div class="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <RouterLink to="/katalog" class="btn btn-primary w-full text-sm">
                Jelajahi Katalog <span class="arrow-shift" aria-hidden="true">→</span>
              </RouterLink>
              <RouterLink to="/custom" class="btn btn-outline w-full text-sm">
                Diskusi Custom
              </RouterLink>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- BOTTOM: BENTO GRID PRODUCT MARQUEE -->
    <section class="overflow-hidden bg-[color-mix(in_srgb,var(--ink)_4%,var(--surface))] py-12 md:py-20">
      <div class="mx-auto flex max-w-[1200px] items-end justify-between gap-4 px-5 md:px-8">
        <div v-reveal>
          <p class="eyebrow text-primary">[ 02 · Galeri Katalog Aktif ]</p>
          <h2 class="mt-2 text-3xl font-bold md:text-4xl">Karya yang Sedang Aktif di Studio</h2>
        </div>
        <RouterLink to="/katalog" class="btn btn-outline hidden shrink-0 md:inline-flex">
          Lihat Semua Katalog <span class="arrow-shift" aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <!-- Loading skeletons -->
      <div v-if="loading && !marqueeTiles.length" class="mx-auto mt-8 flex max-w-[1200px] gap-4 overflow-hidden px-5 md:px-8">
        <div class="grid h-[280px] w-[460px] shrink-0 grid-cols-3 grid-rows-2 gap-3 sm:h-[340px] sm:w-[600px] md:h-[400px] md:w-[740px] md:gap-4">
          <Skeleton class="col-span-2 row-span-2 rounded-3xl" />
          <Skeleton class="col-span-1 row-span-1 rounded-3xl" />
          <Skeleton class="col-span-1 row-span-1 rounded-3xl" />
        </div>
        <div class="grid h-[280px] w-[460px] shrink-0 grid-cols-3 grid-rows-2 gap-3 sm:h-[340px] sm:w-[600px] md:h-[400px] md:w-[740px] md:gap-4">
          <Skeleton class="col-span-1 row-span-2 rounded-3xl" />
          <Skeleton class="col-span-2 row-span-1 rounded-3xl" />
          <Skeleton class="col-span-1 row-span-1 rounded-3xl" />
          <Skeleton class="col-span-1 row-span-1 rounded-3xl" />
        </div>
      </div>

      <!-- Bento Marquee -->
      <div
        v-else-if="bentoClusters.length"
        class="marquee-wrap marquee-bento-wrap relative mt-8 overflow-hidden"
        aria-label="Galeri foto produk aktif Cynest"
      >
        <div class="marquee-bento-track flex w-max gap-3 px-1.5 md:gap-4 md:px-2">
          <div class="flex gap-3 md:gap-4">
            <div
              v-for="cluster in bentoClusters"
              :key="cluster.id"
              class="grid h-[280px] w-[460px] shrink-0 grid-cols-3 grid-rows-2 gap-3 sm:h-[340px] sm:w-[600px] md:h-[400px] md:w-[740px] md:gap-4"
            >
              <RouterLink
                v-for="(tile, idx) in cluster.tiles"
                :key="tile.key"
                :to="`/katalog/${tile.slug}`"
                class="group relative overflow-hidden rounded-2xl border border-ink/10 bg-card md:rounded-3xl"
                :class="tileSpanClass(cluster.type, idx)"
              >
                <img
                  :src="tile.src"
                  :alt="tile.name"
                  loading="lazy"
                  class="card-zoom-img size-full object-cover"
                />
                <div
                  class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 via-ink/35 to-transparent p-3 pt-8 text-white transition-opacity md:p-4"
                >
                  <p class="truncate text-xs font-bold leading-snug sm:text-sm md:text-base">{{ tile.name }}</p>
                  <p class="eyebrow mt-0.5 text-[0.65rem] text-highlight tabular">
                    start from {{ formatShort(tile.priceMin) }}
                  </p>
                </div>
              </RouterLink>
            </div>
          </div>

          <!-- Duplicate track for seamless -50% loop -->
          <div class="marquee-bento-clone flex gap-3 md:gap-4" aria-hidden="true">
            <div
              v-for="cluster in bentoClusters"
              :key="`dup-${cluster.id}`"
              class="grid h-[280px] w-[460px] shrink-0 grid-cols-3 grid-rows-2 gap-3 sm:h-[340px] sm:w-[600px] md:h-[400px] md:w-[740px] md:gap-4"
            >
              <RouterLink
                v-for="(tile, idx) in cluster.tiles"
                :key="`dup-${tile.key}`"
                :to="`/katalog/${tile.slug}`"
                tabindex="-1"
                class="group relative overflow-hidden rounded-2xl border border-ink/10 bg-card md:rounded-3xl"
                :class="tileSpanClass(cluster.type, idx)"
              >
                <img
                  :src="tile.src"
                  :alt="tile.name"
                  loading="lazy"
                  class="card-zoom-img size-full object-cover"
                />
                <div
                  class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 via-ink/35 to-transparent p-3 pt-8 text-white md:p-4"
                >
                  <p class="truncate text-xs font-bold leading-snug sm:text-sm md:text-base">{{ tile.name }}</p>
                  <p class="eyebrow mt-0.5 text-[0.65rem] text-highlight tabular">
                    start from {{ formatShort(tile.priceMin) }}
                  </p>
                </div>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty fallback -->
      <div v-else class="mx-auto mt-8 max-w-[1200px] px-5 md:px-8">
        <div class="rounded-3xl border border-ink/10 bg-card p-8 text-center">
          <p class="text-muted">Galeri produk aktif sedang disiapkan. Punya ide custom? Langsung konsultasikan dengan studio kami.</p>
          <RouterLink to="/custom" class="btn btn-primary mt-4">Ajukan Ide Custom →</RouterLink>
        </div>
      </div>

      <div class="mx-auto mt-6 max-w-[1200px] px-5 md:hidden">
        <RouterLink to="/katalog" class="btn btn-outline w-full">Lihat Semua Katalog →</RouterLink>
      </div>
    </section>
  </div>
</template>
