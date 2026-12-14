<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'
import { mediaUrl } from '@/lib/api'
import { formatPriceRange, formatShort } from '@/lib/format'
import Skeleton from '@/components/ui/Skeleton.vue'

const { settings, products, categories, loading } = useCatalog()

useHead({
  title: 'Cynest Creative Studio — Creative ideas. Tangible creations.',
  meta: [
    { name: 'description', content: 'Gantungan kunci akrilik & kayu, frame foto, plakat wisuda, dan custom merchandise dari Wanayasa, Banjarnegara.' },
    { property: 'og:title', content: 'Cynest Creative Studio' },
    { property: 'og:description', content: 'Creative ideas. Tangible creations. Custom produk laser, akrilik & kayu.' },
    { property: 'og:image', content: '/img/hero-workshop.webp' },
    { property: 'og:type', content: 'website' },
  ],
})

const featured = computed(() => products.value.filter((p) => p.is_featured).slice(0, 3))
const big = computed(() => featured.value[0])
const small = computed(() => featured.value.slice(1, 3))

const marquee = ['Same spirit, different forms', 'A little space, a lot of ideas', 'Custom craft studio', 'Wanayasa, Banjarnegara']

const pillars = [
  { no: '01', tag: 'Ruang Kreatif', title: 'Eksplorasi Ide & Material', body: 'Terbuka untuk ide baru di luar katalog — eksperimen akrilik bening, kayu MDF laser, hingga mix-media.', chips: ['Akrilik 3mm', 'Kayu MDF', 'Mix media'], cls: 'bg-card text-ink border-2 border-ink' },
  { no: '02', tag: 'Custom Produk', title: 'Satuan Hingga Partai Event', body: 'Fleksibel untuk kado personal mulai 1 pcs, merchandise komunitas, plakat wisuda, sampai medali acara.', chips: ['Min. 1 pcs', 'Event & wisuda', 'Grosir'], cls: 'bg-accent text-ink' },
  { no: '03', tag: 'Desain & Ilustrasi', title: 'Sketsa ke Laser Presisi', body: 'Punya coretan kasar atau foto referensi? Kami bantu rapikan ilustrasi, layout plakat, dan cutting path siap cetak.', chips: ['Bantu layout', 'UV print', 'Die-cut'], cls: 'bg-primary text-white' },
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
    <section class="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-14 pt-10 md:grid-cols-2 md:px-8 md:pb-20 md:pt-16">
      <div>
        <span class="tag-label">[ 01 · Creative Production Studio ]</span>
        <h1 class="mt-5 text-[2.6rem] font-extrabold leading-[1.02] md:text-6xl">Creative ideas.<br />Tangible creations.</h1>
        <p class="mt-5 max-w-md text-lg leading-relaxed text-muted">
          Menjembatani gagasan menjadi karya nyata — gantungan kunci akrilik &amp; kayu, plakat wisuda, frame meja, hingga custom merchandise dengan ketelitian industrial dan jiwa studio seni.
        </p>
        <div class="mt-7 flex flex-wrap gap-3">
          <RouterLink to="/katalog" class="btn btn-primary">Jelajahi Katalog →</RouterLink>
          <RouterLink to="/custom" class="btn btn-outline">Diskusi Custom Order</RouterLink>
        </div>
      </div>
      <figure class="relative">
        <span class="eyebrow tab-shape inline-block bg-primary px-4 py-2 text-highlight">Live from workshop · CYN-01</span>
        <div class="rounded-b-[1.75rem] rounded-tr-[1.75rem] bg-primary p-3 md:p-4">
          <img src="/img/hero-workshop.webp" alt="Mesin laser memotong gantungan kunci akrilik karakter" width="1200" height="800" fetchpriority="high" class="aspect-[4/3] w-full rounded-2xl object-cover" />
          <figcaption class="flex items-end justify-between gap-3 px-2 pb-1 pt-4 text-white">
            <div>
              <p class="font-display font-bold text-highlight">Laser Die-Cut Akrilik &amp; Kayu</p>
              <p class="text-sm text-white/80">Presisi hingga detail karakter terkecil — satuan maupun event.</p>
            </div>
            <span class="eyebrow shrink-0 rounded-md bg-highlight px-2 py-1 text-ink">Open order</span>
          </figcaption>
        </div>
      </figure>
    </section>

    <!-- MARQUEE -->
    <div class="overflow-hidden bg-ink py-3 text-highlight" aria-hidden="true">
      <div class="flex w-max gap-10 whitespace-nowrap font-mono text-xs font-bold uppercase tracking-[0.12em]" style="animation: marquee 30s linear infinite">
        <template v-for="n in 2" :key="n"><span v-for="m in marquee" :key="m + n" class="flex gap-10">{{ m }} <span>•</span></span></template>
      </div>
    </div>

    <!-- FEATURED -->
    <section class="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="eyebrow text-primary">[ 02 · Katalog kurasi ]</p>
          <h2 class="mt-2 text-3xl font-bold md:text-4xl">Karya Pilihan Studio</h2>
        </div>
        <RouterLink to="/katalog" class="btn btn-outline">Lihat Semua Katalog ({{ products.length }}) →</RouterLink>
      </div>

      <div v-if="loading" class="mt-8 grid gap-5 lg:grid-cols-[1.18fr_1fr]">
        <Skeleton class="h-[26rem]" />
        <div class="grid gap-5">
          <Skeleton class="h-44" />
          <div class="grid gap-5 sm:grid-cols-2"><Skeleton class="h-56" /><Skeleton class="h-56" /></div>
        </div>
      </div>
      <div v-else class="mt-8 grid items-stretch gap-5 lg:grid-cols-[1.18fr_1fr]">
        <RouterLink v-if="big" :to="`/katalog/${big.slug}`" class="group flex flex-col rounded-3xl bg-primary p-4 text-white md:p-5">
          <div class="min-h-[15rem] flex-1 overflow-hidden rounded-2xl">
            <img :src="mediaUrl(big.images[0])" :alt="big.name" loading="lazy" class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          </div>
          <div class="flex items-end justify-between gap-4 px-2 pb-1 pt-5">
            <div>
              <p class="eyebrow text-highlight">01 / {{ big.badge || 'Pilihan studio' }} · {{ big.material.split('·')[0] }}</p>
              <h3 class="mt-1.5 text-2xl font-bold md:text-[1.7rem]">{{ big.name }}</h3>
              <p class="mt-1 text-sm text-white/80">{{ big.summary }}</p>
            </div>
            <p class="shrink-0 text-right font-display text-xl font-bold text-highlight tabular">{{ formatPriceRange(big.price_min, big.price_max) }}<span class="block font-sans text-xs font-normal text-white/75">per pcs · min {{ big.min_order_qty }}</span></p>
          </div>
        </RouterLink>

        <div class="flex flex-col gap-5">
          <RouterLink v-if="small[0]" :to="`/katalog/${small[0].slug}`" class="group flex flex-col gap-4 rounded-3xl border border-ink/10 bg-card p-4 sm:flex-row sm:items-center md:p-5">
            <img :src="mediaUrl(small[0].images[0])" :alt="small[0].name" loading="lazy" class="aspect-[4/3] w-full shrink-0 rounded-2xl object-cover sm:h-36 sm:w-48" />
            <div class="min-w-0 flex-1">
              <p class="eyebrow text-primary">02 / {{ small[0].material.split('·')[0] }}</p>
              <h3 class="mt-1 text-xl font-bold">{{ small[0].name }}</h3>
              <p class="mt-1 line-clamp-2 text-sm text-muted">{{ small[0].summary }}</p>
              <p class="mt-2.5 font-bold text-primary tabular">start from {{ formatShort(small[0].price_min) }} / pcs</p>
            </div>
          </RouterLink>

          <div class="grid flex-1 gap-5 sm:grid-cols-2">
            <RouterLink v-if="small[1]" :to="`/katalog/${small[1].slug}`" class="group flex flex-col justify-between rounded-3xl border border-ink/10 bg-card p-4">
              <img :src="mediaUrl(small[1].images[0])" :alt="small[1].name" loading="lazy" class="aspect-[16/10] w-full rounded-2xl object-cover" />
              <div class="pt-3">
                <h3 class="text-base font-bold leading-snug">{{ small[1].name }}</h3>
                <p class="mt-1 font-bold text-primary tabular">start from {{ formatShort(small[1].price_min) }} / pcs</p>
              </div>
            </RouterLink>

            <div class="flex flex-col justify-between rounded-3xl bg-accent p-6" :class="{ 'sm:col-span-2': !small[1] }">
              <div>
                <p class="eyebrow text-primary-deep">[ 04 / Custom lab ]</p>
                <h3 class="mt-2 text-2xl font-bold leading-tight">Punya ide liar di luar katalog?</h3>
                <p class="mt-2 text-sm leading-relaxed text-ink/85">Plakat, medali, souvenir event, atau pajangan custom.</p>
              </div>
              <RouterLink to="/custom" class="btn btn-primary mt-5 w-full">Ajukan Ide Custom →</RouterLink>
            </div>
          </div>
        </div>
      </div>
      <p v-if="!loading && !products.length" class="mt-8 rounded-2xl bg-card p-6 text-center text-muted">Katalog sedang disiapkan. Hubungi kami lewat WhatsApp untuk info produk terbaru.</p>
    </section>

    <!-- PILLARS -->
    <section id="tentang" class="bg-[color-mix(in_srgb,var(--ink)_4%,var(--surface))] py-14 md:py-20">
      <div class="mx-auto max-w-[1200px] px-5 md:px-8">
        <p class="eyebrow text-primary">[ 03 · Layanan &amp; alur kerja ]</p>
        <h2 class="mt-2 text-3xl font-bold md:text-4xl">Tiga Pilar Produksi Cynest</h2>
        <div class="mt-8 grid gap-4 md:grid-cols-3">
          <article v-for="p in pillars" :key="p.no" class="flex flex-col rounded-3xl p-6" :class="p.cls">
            <p class="eyebrow opacity-70">{{ p.no }} / {{ p.tag }}</p>
            <h3 class="mt-8 text-2xl font-bold">{{ p.title }}</h3>
            <p class="mt-2 flex-1 text-[0.95rem] leading-relaxed opacity-85">{{ p.body }}</p>
            <ul class="mt-5 flex flex-wrap gap-2"><li v-for="c in p.chips" :key="c" class="eyebrow rounded-md bg-black/10 px-2 py-1">{{ c }}</li></ul>
          </article>
        </div>

        <div class="mt-4 rounded-3xl border border-ink/10 bg-card p-6 md:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="eyebrow text-primary">[ Alur pemesanan · 4 langkah mudah ] <span class="mt-1 block font-sans text-sm font-normal normal-case tracking-normal text-muted md:mt-0 md:inline">Estimasi produksi 3–7 hari kerja</span></p>
            <RouterLink to="/custom" class="btn btn-primary hidden md:inline-flex">Mulai Konsultasi Custom →</RouterLink>
          </div>
          <ol class="mt-6 grid gap-6 md:grid-cols-4">
            <li v-for="(s, i) in steps" :key="s[0]">
              <p class="eyebrow flex items-center gap-3 text-primary"><span class="rounded bg-primary px-2 py-1 text-highlight">Step {{ String(i + 1).padStart(2, '0') }}</span><span class="h-px flex-1 bg-ink/20"></span></p>
              <h3 class="mt-3 font-sans text-base font-bold">{{ s[0] }}</h3>
              <p class="mt-1 text-sm text-muted">{{ s[1] }}</p>
            </li>
          </ol>
          <RouterLink to="/custom" class="btn btn-primary mt-6 w-full md:hidden">Mulai Konsultasi Custom →</RouterLink>
        </div>
      </div>
    </section>

    <!-- WORKSHOP -->
    <section class="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
      <p class="eyebrow text-primary">[ 04 · Inside the workshop ]</p>
      <h2 class="mt-2 text-3xl font-bold md:text-4xl">A Little Space, A Lot of Ideas.</h2>
      <div class="mt-8 grid gap-4 md:grid-cols-3">
        <figure v-for="(f, i) in [['plakat-wisuda','Fig. 01 — Plakat kayu & meja produksi'],['workspace-design','Fig. 02 — Desain karakter & layouting'],['laser-wood','Fig. 03 — Laser engraving logo Cynest']]" :key="f[0]">
          <img :src="`/img/${f[0]}.webp`" :alt="f[1]" loading="lazy" width="600" height="450" class="aspect-[4/3] w-full rounded-2xl object-cover" />
          <figcaption class="eyebrow mt-2 text-muted">{{ f[1] }} <span v-if="i < 0"></span></figcaption>
        </figure>
      </div>
      <ul class="mt-6 flex flex-wrap gap-2"><li v-for="v in values" :key="v" class="tag-label">{{ v }}</li></ul>
      <p class="mt-8 text-muted">{{ categories.length }} kategori · {{ settings.address }}</p>
    </section>
  </div>
</template>
