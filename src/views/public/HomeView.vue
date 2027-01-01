<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { mediaUrl } from '@/lib/api'
import { trackContact, trackShopeeClick } from '@/lib/metaPixel'
import { vReveal } from '@/lib/motion'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/seo'
import { formatPriceRange, formatShort } from '@/lib/format'
import Skeleton from '@/components/ui/Skeleton.vue'

const { settings, products, categories, loading } = useCatalog()

useHead({
  title: 'Cynest Creative Studio — Creative ideas. Tangible creations.',
  link: [{ rel: 'canonical', href: `${SITE_URL}/` }],
  meta: [
    { name: 'description', content: 'Gantungan kunci akrilik & kayu, frame foto, plakat wisuda, dan custom merchandise dari Wanayasa, Banjarnegara.' },
    { property: 'og:title', content: SITE_NAME },
    { property: 'og:description', content: 'Creative ideas. Tangible creations. Custom produk laser, akrilik & kayu.' },
    { property: 'og:image', content: computed(() => (settings.value.workshop_photos.hero ? absoluteUrl(mediaUrl(settings.value.workshop_photos.hero)) : DEFAULT_OG_IMAGE)) },
    { property: 'og:url', content: `${SITE_URL}/` },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:locale', content: 'id_ID' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ],
})

const featured = computed(() => products.value.filter((p) => p.is_featured).slice(0, 3))
const big = computed(() => featured.value[0])
const small = computed(() => featured.value.slice(1, 3))
const waUrl = computed(() => `https://wa.me/${settings.value.whatsapp}`)
const shopeeUrl = computed(() => {
  const raw = settings.value.shopee_url?.trim() || ''
  return /^https?:\/\//i.test(raw) ? raw : ''
})

const heroTitleLines = computed(() => {
  const raw = settings.value.hero_headline || 'Creative ideas. Tangible creations.'
  const idx = raw.indexOf('.')
  if (idx > 0 && idx < raw.length - 1) return [raw.slice(0, idx + 1).trim(), raw.slice(idx + 1).trim()]
  return [raw]
})
const marqueeItems = computed(() => {
  const raw = settings.value.marquee_text
  const parts = raw ? raw.split('•').map((s) => s.trim()).filter(Boolean) : []
  return parts.length ? parts : ['Same spirit, different forms', 'A little space, a lot of ideas', 'Custom craft studio', 'Wanayasa, Banjarnegara']
})
const workshopFigs = computed(() => [
  [mediaUrl(settings.value.workshop_photos.fig1) || '/img/plakat-wisuda.webp', 'Fig. 01 — Plakat kayu & meja produksi'],
  [mediaUrl(settings.value.workshop_photos.fig2) || '/img/workspace-design.webp', 'Fig. 02 — Desain karakter & layouting'],
  [mediaUrl(settings.value.workshop_photos.fig3) || '/img/laser-wood.webp', 'Fig. 03 — Laser engraving logo Cynest'],
])

const pillars = [
  { no: '01', tag: 'Ruang Kreatif', title: 'Eksplorasi Ide & Material', body: 'Terbuka untuk ide baru di luar katalog — eksperimen akrilik bening, kayu MDF ukir laser, hingga mix-media.', chips: ['Akrilik 3mm', 'Kayu MDF', 'Mix media'], cls: 'bg-card text-ink border-2 border-ink', dotWrap: 'bg-primary/10', dot: 'bg-primary' },
  { no: '02', tag: 'Custom Produk', title: 'Satuan Hingga Partai Event', body: 'Fleksibel untuk kado personal mulai 1 pcs, merchandise komunitas, plakat wisuda, sampai medali acara.', chips: ['Min. 1 pcs', 'Event & wisuda', 'Grosir'], cls: 'bg-accent text-ink', dotWrap: 'bg-ink/10', dot: 'bg-ink' },
  { no: '03', tag: 'Desain & Ilustrasi', title: 'Sketsa ke Laser Presisi', body: 'Punya coretan kasar atau foto referensi? Kami bantu rapikan ilustrasi, layout plakat, dan cutting path siap cetak.', chips: ['Bantu layout', 'UV print', 'Die-cut'], cls: 'bg-primary text-white', dotWrap: 'bg-white/15', dot: 'bg-highlight' },
]
const steps = [
  ['Kirim Ide / Referensi', 'Pilih produk katalog atau kirim sketsa & brief lewat form custom.'],
  ['ACC Desain & DP via WA', 'Kami kirim preview desain dan estimasi harga untuk kamu setujui di WhatsApp.'],
  ['Laser Cut & Hand-Finish', 'Proses UV print, potong/grafir laser presisi, dan perakitan detail manual.'],
  ['QC, Hologram Pouch & Kirim', 'Cek kualitas akhir, kemas rapi pakai hologram pouch, siap kirim atau ambil studio.'],
]
const values = ['Creative', 'Industrial', 'Playful', 'Experimental', 'Approachable']
</script>

<template>
  <div>
    <!-- HERO -->
    <section class="mx-auto grid max-w-[1200px] items-center gap-8 px-5 pb-12 pt-8 md:grid-cols-2 md:gap-10 md:px-8 md:pb-20 md:pt-16">
      <div>
        <span class="tag-label hero-stagger" style="--stagger: 0">[ 01 · Creative Production Studio ]</span>
        <h1 class="hero-stagger mt-4 text-[2.6rem] font-extrabold leading-[1.02] md:mt-5 md:text-6xl" style="--stagger: 1">
          <template v-for="(line, idx) in heroTitleLines" :key="idx">
            <br v-if="idx > 0" />{{ line }}
          </template>
        </h1>
        <p class="hero-stagger mt-4 max-w-md text-base leading-relaxed text-muted md:mt-5 md:text-lg" style="--stagger: 2">
          {{ settings.hero_subheadline }}
        </p>
        <div class="hero-stagger mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3 md:mt-7" style="--stagger: 3">
          <RouterLink to="/katalog" class="btn btn-primary w-full !rounded-xl px-3 text-sm sm:w-auto sm:px-5 sm:text-[0.95rem]">Jelajahi Katalog <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
          <RouterLink to="/custom" class="btn btn-outline w-full !rounded-xl px-3 text-sm sm:w-auto sm:px-5 sm:text-[0.95rem]">
            <span class="sm:hidden">Custom Order</span>
            <span class="hidden sm:inline">Diskusi Custom Order</span>
          </RouterLink>
        </div>
        <div v-if="shopeeUrl" class="hero-stagger mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted md:mt-4" style="--stagger: 4">
          <span>Atau order langsung:</span>
          <div class="inline-flex flex-wrap items-center gap-1">
            <a :href="waUrl" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary-deep hover:decoration-primary" @click="trackContact('hero_wa')">WhatsApp ↗</a>
            <span class="text-ink/25" aria-hidden="true">·</span>
            <a :href="shopeeUrl" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary-deep hover:decoration-primary" @click="trackShopeeClick('hero_shopee')">Order via Shopee ↗</a>
          </div>
        </div>
      </div>

      <figure class="hero-card-float relative">
        <span class="eyebrow tab-shape inline-block bg-primary px-4 py-2 text-highlight">Live from workshop · CYN-01</span>
        <div class="rounded-b-[1.75rem] rounded-tr-[1.75rem] bg-primary p-3 md:p-4">
          <img :src="mediaUrl(settings.workshop_photos.hero) || '/img/hero-workshop.webp'" alt="Mesin laser memotong gantungan kunci akrilik karakter" width="1200" height="800" fetchpriority="high" class="aspect-[4/3] w-full rounded-2xl object-cover" />
          <figcaption class="flex items-end justify-between gap-3 px-2 pb-1 pt-3.5 text-white md:pt-4">
            <div>
              <p class="font-display font-bold text-highlight">Laser Die-Cut Akrilik &amp; Kayu</p>
              <p class="hidden text-sm text-white/80 sm:block">Presisi hingga detail karakter terkecil — satuan maupun event.</p>
            </div>
            <span class="eyebrow shrink-0 rounded-md bg-highlight px-2.5 py-1 text-ink">{{ settings.operational_status }}</span>
          </figcaption>
        </div>
      </figure>
    </section>

    <!-- MARQUEE -->
    <div class="marquee-wrap overflow-hidden bg-ink py-3 text-highlight" aria-hidden="true">
      <div class="marquee-track flex w-max gap-10 whitespace-nowrap font-mono text-xs font-bold uppercase tracking-[0.12em]">
        <template v-for="n in 6" :key="n"><span v-for="m in marqueeItems" :key="m + n" class="flex gap-10">{{ m }} <span>•</span></span></template>
      </div>
    </div>

    <!-- FEATURED BENTO (02) -->
    <section class="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-20">
      <div v-reveal class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="eyebrow text-primary">[ 02 · Katalog kurasi ]</p>
          <h2 class="mt-2 text-3xl font-bold md:text-4xl">Karya Pilihan Studio</h2>
        </div>
        <RouterLink to="/katalog" class="btn btn-outline hidden md:inline-flex">Lihat Semua Kategori ({{ (categories.length || 5) + 1 }}) <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
      </div>

      <div v-if="loading" class="mt-6 grid gap-4 md:mt-8 lg:grid-cols-[1.18fr_1fr]">
        <Skeleton class="h-80 lg:h-[26rem]" />
        <div class="grid gap-4">
          <Skeleton class="h-44" />
          <div class="grid grid-cols-2 gap-3 lg:gap-5"><Skeleton class="h-48" /><Skeleton class="h-48" /></div>
        </div>
      </div>

      <div v-else class="mt-6 grid items-stretch gap-3.5 md:mt-8 md:gap-5 lg:grid-cols-[1.18fr_1fr]">
        <RouterLink v-if="big" v-reveal="0" :to="`/katalog/${big.slug}`" class="group card-lift flex flex-col rounded-3xl bg-primary p-4 text-white md:p-5">
          <div class="aspect-[16/10] overflow-hidden rounded-2xl lg:aspect-auto lg:min-h-[15rem] lg:flex-1">
            <img :src="mediaUrl(big.images[0])" :alt="big.name" loading="lazy" class="card-zoom-img size-full object-cover" />
          </div>
          <div class="flex flex-col gap-2 px-1 pb-1 pt-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4 md:px-2 md:pt-5">
            <div>
              <p class="eyebrow text-highlight">01 / {{ big.badge || 'Pilihan studio' }} · {{ big.material.split('·')[0] }}</p>
              <h3 class="mt-1.5 text-xl font-bold md:text-[1.7rem]">{{ big.name }}</h3>
              <p class="mt-1 hidden text-sm text-white/80 sm:block">{{ big.summary }}</p>
            </div>
            <p class="shrink-0 font-display text-xl font-bold text-highlight tabular sm:text-right">
              {{ formatPriceRange(big.price_min, big.price_max) }}
              <span class="ml-1.5 font-sans text-xs font-normal text-white/75 sm:ml-0 sm:block">per pcs · min {{ big.min_order_qty }}</span>
            </p>
          </div>
        </RouterLink>

        <div class="flex flex-col gap-3.5 md:gap-5">
          <!-- Mobile: 2 kolom sejajar; Desktop (lg): 1 horizontal + baris bawah 2 kolom -->
          <div class="grid grid-cols-2 gap-3 lg:contents">
            <RouterLink
              v-if="small[0]"
              v-reveal="60"
              :to="`/katalog/${small[0].slug}`"
              class="group card-lift flex flex-col justify-between rounded-2xl border border-ink/10 bg-card p-3 lg:flex-row lg:items-center lg:gap-5 lg:rounded-3xl lg:p-5"
            >
              <div class="aspect-square w-full shrink-0 overflow-hidden rounded-xl lg:h-36 lg:w-48 lg:aspect-[4/3] lg:rounded-2xl">
                <img :src="mediaUrl(small[0].images[0])" :alt="small[0].name" loading="lazy" class="card-zoom-img size-full object-cover" />
              </div>
              <div class="min-w-0 flex-1 pt-2.5 lg:pt-0">
                <p class="eyebrow hidden text-primary lg:block">02 / {{ small[0].material.split('·')[0] }}</p>
                <h3 class="text-sm font-bold leading-snug lg:mt-1 lg:text-xl">{{ small[0].name }}</h3>
                <p class="mt-1 hidden line-clamp-2 text-sm text-muted lg:block">{{ small[0].summary }}</p>
                <p class="mt-1.5 text-sm font-extrabold text-primary tabular lg:mt-2.5 lg:text-lg">start from {{ formatShort(small[0].price_min) }} / pcs</p>
              </div>
            </RouterLink>

            <RouterLink
              v-if="small[1]"
              v-reveal="120"
              :to="`/katalog/${small[1].slug}`"
              class="group card-lift flex flex-col justify-between rounded-2xl border border-ink/10 bg-card p-3 lg:hidden"
            >
              <div class="aspect-square w-full overflow-hidden rounded-xl">
                <img :src="mediaUrl(small[1].images[0])" :alt="small[1].name" loading="lazy" class="card-zoom-img size-full object-cover" />
              </div>
              <div class="pt-2.5">
                <h3 class="text-sm font-bold leading-snug">{{ small[1].name }}</h3>
                <p class="mt-1.5 text-sm font-extrabold text-primary tabular lg:text-base">start from {{ formatShort(small[1].price_min) }} / pcs</p>
              </div>
            </RouterLink>
          </div>

          <div class="grid flex-1 gap-5 lg:grid-cols-2">
            <RouterLink
              v-if="small[1]"
              v-reveal="120"
              :to="`/katalog/${small[1].slug}`"
              class="group card-lift hidden flex-col justify-between rounded-3xl border border-ink/10 bg-card p-4 lg:flex"
            >
              <div class="aspect-[16/10] w-full overflow-hidden rounded-2xl">
                <img :src="mediaUrl(small[1].images[0])" :alt="small[1].name" loading="lazy" class="card-zoom-img size-full object-cover" />
              </div>
              <div class="pt-3">
                <h3 class="text-base font-bold leading-snug">{{ small[1].name }}</h3>
                <p class="mt-1 text-base font-extrabold text-primary tabular">start from {{ formatShort(small[1].price_min) }} / pcs</p>
              </div>
            </RouterLink>

            <div v-reveal="160" class="card-lift flex flex-col justify-between rounded-3xl bg-accent p-5 md:p-6" :class="{ 'lg:col-span-2': !small[1] }">
              <div>
                <p class="eyebrow text-primary-deep">[ 04 / Custom lab ]</p>
                <h3 class="mt-2 text-2xl font-bold leading-tight">Punya ide liar di luar katalog?</h3>
                <p class="mt-2 text-sm leading-relaxed text-ink/85">Plakat, medali, souvenir event, atau pajangan custom sesuai desainmu.</p>
              </div>
              <RouterLink to="/custom" class="btn btn-primary mt-5 w-full">Ajukan Ide Custom <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
            </div>
          </div>
        </div>
      </div>

      <RouterLink to="/katalog" class="btn btn-outline mt-4 w-full md:hidden">Lihat Semua Kategori ({{ (categories.length || 5) + 1 }}) →</RouterLink>
      <p v-if="!loading && !products.length" class="mt-8 rounded-2xl bg-card p-6 text-center text-muted">Katalog sedang disiapkan. Hubungi kami lewat WhatsApp untuk info produk terbaru.</p>
    </section>

    <!-- PILLARS & PIPELINE (03) -->
    <section id="tentang" class="bg-[color-mix(in_srgb,var(--ink)_4%,var(--surface))] py-12 md:py-20">
      <div class="mx-auto max-w-[1200px] px-5 md:px-8">
        <div v-reveal>
          <span class="eyebrow inline-block rounded bg-primary px-2.5 py-1 text-highlight">[ 03 · Layanan &amp; alur kerja ]</span>
          <h2 class="mt-3 text-3xl font-bold md:text-4xl">Tiga Pilar Produksi Cynest</h2>
        </div>

        <div class="mt-6 grid gap-3.5 md:mt-8 md:grid-cols-3 md:gap-4">
          <article v-for="(p, idx) in pillars" :key="p.no" v-reveal="idx * 70" class="card-lift flex flex-col rounded-3xl p-5 md:p-6" :class="p.cls">
            <div class="flex items-center justify-between gap-3">
              <p class="eyebrow opacity-75">{{ p.no }} / {{ p.tag }}</p>
              <span class="grid size-7 shrink-0 place-items-center rounded-lg" :class="p.dotWrap" aria-hidden="true">
                <span class="size-1.5 rounded-full" :class="p.dot"></span>
              </span>
            </div>
            <h3 class="mt-5 text-xl font-bold md:mt-8 md:text-2xl">{{ p.title }}</h3>
            <p class="mt-2 flex-1 text-sm leading-relaxed opacity-85 md:text-[0.95rem]">{{ p.body }}</p>
            <ul class="mt-4 flex flex-wrap gap-2 md:mt-5"><li v-for="c in p.chips" :key="c" class="eyebrow rounded-md bg-black/10 px-2 py-1">{{ c }}</li></ul>
          </article>
        </div>

        <div v-reveal="100" class="mt-4 rounded-3xl border border-ink/10 bg-card p-5 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="eyebrow text-primary">[ Alur pemesanan · 3–7 hari kerja ]</p>
            <RouterLink to="/custom" class="btn btn-primary hidden md:inline-flex">Mulai Konsultasi Custom <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
          </div>
          <ol class="mt-5 grid grid-cols-2 gap-4 md:mt-6 md:grid-cols-4 md:gap-6">
            <li v-for="(s, i) in steps" :key="s[0]">
              <p class="eyebrow flex items-center gap-2 text-primary">
                <span class="rounded bg-primary px-2 py-0.5 text-highlight md:py-1">Step {{ String(i + 1).padStart(2, '0') }}</span>
                <span class="hidden h-px flex-1 bg-ink/20 md:block"></span>
              </p>
              <h3 class="mt-2.5 font-sans text-sm font-bold leading-snug md:mt-3 md:text-base">{{ s[0] }}</h3>
              <p class="mt-1 hidden text-sm text-muted md:block">{{ s[1] }}</p>
            </li>
          </ol>
          <RouterLink to="/custom" class="btn btn-primary mt-5 w-full md:hidden">Mulai Konsultasi Custom <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
        </div>
      </div>
    </section>

    <!-- WORKSHOP (04) -->
    <section class="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-20">
      <div v-reveal>
        <p class="eyebrow text-primary">[ 04 · Inside the workshop ]</p>
        <h2 class="mt-2 text-3xl font-bold md:text-4xl">A Little Space, A Lot of Ideas.</h2>
        <p class="mt-2 max-w-2xl text-sm text-muted md:text-base">Dikerjakan langsung di workshop {{ settings.address }} — bisa ambil di tempat atau kirim ke seluruh Indonesia.</p>
      </div>

      <div class="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-3 md:gap-4">
        <figure
          v-for="(f, i) in workshopFigs"
          :key="f[0]"
          v-reveal="i * 70"
          class="group"
          :class="i === 0 ? 'col-span-2 md:col-span-1' : ''"
        >
          <div class="overflow-hidden rounded-2xl">
            <img :src="f[0]" :alt="f[1]" loading="lazy" width="600" height="450" class="card-zoom-img w-full object-cover" :class="i === 0 ? 'aspect-[16/10] md:aspect-[4/3]' : 'aspect-[4/3]'" />
          </div>
          <figcaption class="eyebrow mt-2 text-muted">{{ f[1] }}</figcaption>
        </figure>
      </div>

      <RouterLink to="/custom" class="btn btn-primary mt-6 w-full md:hidden">Mulai Pesan Custom <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
      <div v-reveal="80" class="mt-7 hidden items-center justify-between gap-4 md:flex">
        <ul class="flex flex-wrap gap-2">
          <li v-for="v in values" :key="v" class="eyebrow rounded-full bg-ink/[0.06] px-3.5 py-1.5 text-primary">{{ v }}</li>
        </ul>
        <RouterLink to="/custom" class="btn btn-primary shrink-0">Mulai Pesan Custom <span class="arrow-shift" aria-hidden="true">→</span></RouterLink>
      </div>
    </section>
  </div>
</template>
