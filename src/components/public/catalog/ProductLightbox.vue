<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mediaUrl } from '@/lib/api'
import { formatPriceRange, formatEstimate } from '@/lib/format'
import { useCart } from '@/composables/useCart'
import type { Category, Product } from '@shared/types'

const props = defineProps<{ product: Product; category: Category | undefined; siblings: Product[] }>()
const emit = defineEmits<{ close: []; select: [slug: string] }>()

const cart = useCart()
const dlg = ref<HTMLDialogElement>()

interface Slide { product: Product; key: string }
const slides = computed<Slide[]>(() =>
  props.siblings.flatMap((p) => (p.images.length ? p.images : ['']).map((key) => ({ product: p, key }))),
)
const idx = ref(Math.max(0, slides.value.findIndex((s) => s.product.id === props.product.id)))
const current = computed(() => slides.value[idx.value] ?? slides.value[0])
const product = computed(() => current.value?.product ?? props.product)

const qty = ref(props.product.min_order_qty)
const notes = ref('')
const added = ref(false)

watch(() => product.value.id, (id) => {
  const p = props.siblings.find((x) => x.id === id) ?? props.product
  qty.value = p.min_order_qty
  notes.value = ''
  added.value = false
  emit('select', p.slug)
})

function go(d: number) {
  const n = slides.value.length
  idx.value = (idx.value + d + n) % n
}
const est = computed(() => formatEstimate(product.value.price_min * qty.value, (product.value.price_max ?? product.value.price_min) * qty.value))

function addToCart(openCart = false) {
  const p = product.value
  cart.add({ productId: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? null, quantity: qty.value, notes: notes.value.trim(), priceMin: p.price_min, priceMax: p.price_max, minQty: p.min_order_qty })
  added.value = true
  if (openCart) { emit('close'); cart.open.value = true }
}

let touchX = 0
const onTouchStart = (e: TouchEvent) => (touchX = e.touches[0].clientX)
const onTouchEnd = (e: TouchEvent) => {
  const dx = e.changedTouches[0].clientX - touchX
  if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(1)
  if (e.key === 'ArrowLeft') go(-1)
}
function onBackdrop(e: MouseEvent) {
  if (e.target === dlg.value) emit('close')
}

onMounted(async () => {
  await nextTick()
  dlg.value?.showModal()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  dlg.value?.close()
})
</script>

<template>
  <dialog ref="dlg" aria-label="Detail produk" class="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-[#141a19] p-0 text-ink" @cancel.prevent="emit('close')" @click="onBackdrop">
    <div class="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[1280px] flex-col px-3 py-3 md:px-6 md:py-5">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 text-white">
        <p class="eyebrow text-highlight">Katalog / {{ category?.name }} <span class="font-sans normal-case tracking-normal text-white/60">· {{ slides.length }} foto, {{ siblings.length }} karya</span></p>
        <div class="flex gap-2">
          <button v-if="cart.count.value" class="btn btn-lime" @click="emit('close'); cart.open.value = true">Keranjang ({{ cart.count.value }}) →</button>
          <button class="btn border-white/25 bg-white/10 text-white" @click="emit('close')">✕ Tutup Galeri</button>
        </div>
      </div>

      <div class="grid flex-1 gap-4 rounded-[1.75rem] bg-surface p-3 md:grid-cols-[1.35fr_1fr] md:p-5">
        <div class="flex min-w-0 flex-col gap-3">
          <div class="relative overflow-hidden rounded-2xl bg-ink/5" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
            <img v-if="current?.key" :src="mediaUrl(current.key)" :alt="product.name" class="aspect-[4/3] w-full object-cover md:aspect-auto md:h-[min(62vh,640px)]" />
            <div v-else class="grid aspect-[4/3] place-items-center text-muted">Belum ada foto</div>
            <span class="eyebrow absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1.5 text-highlight">{{ String(idx + 1).padStart(2, '0') }} / {{ String(slides.length).padStart(2, '0') }}<template v-if="product.badge"> · {{ product.badge }}</template></span>
            <template v-if="slides.length > 1">
              <button class="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow" aria-label="Sebelumnya" @click="go(-1)">←</button>
              <button class="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow" aria-label="Berikutnya" @click="go(1)">→</button>
            </template>
          </div>
          <div class="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Foto produk">
            <button v-for="(s, i) in slides" :key="i" role="tab" :aria-selected="i === idx" :aria-label="`Foto ${i + 1}: ${s.product.name}`" class="h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 md:h-20 md:w-28" :class="i === idx ? 'border-primary' : 'border-transparent opacity-70'" @click="idx = i">
              <img v-if="s.key" :src="mediaUrl(s.key)" alt="" loading="lazy" class="size-full object-cover" />
            </button>
          </div>
        </div>

        <div class="flex min-w-0 flex-col rounded-2xl border-2 border-ink bg-card p-5 md:p-6">
          <span v-if="category" class="tag-label self-start">[ {{ category.name }} ]</span>
          <h2 class="mt-3 text-2xl font-bold md:text-3xl">{{ product.name }}</h2>
          <p class="mt-3 font-display text-2xl font-bold text-primary tabular">{{ formatPriceRange(product.price_min, product.price_max) }} / {{ product.price_unit }}
            <span class="ml-1 font-sans text-sm font-medium text-muted">Min. {{ product.min_order_qty }} pcs · ±{{ product.lead_time_days }} hari</span></p>
          <p class="mt-3 text-muted">{{ product.description }}</p>
          <div v-if="product.material || product.specs.length" class="mt-4 rounded-2xl border border-ink/10 bg-surface p-4 text-sm">
            <p v-if="product.material" class="eyebrow text-primary">Spec // {{ product.material }}</p>
            <ul class="mt-2 list-disc space-y-1 pl-5"><li v-for="s in product.specs" :key="s">{{ s }}</li></ul>
          </div>

          <div class="mt-auto space-y-3 pt-5">
            <div class="flex items-center justify-between border-t border-ink/10 pt-4">
              <label for="qty" class="font-semibold">Jumlah Pesanan</label>
              <div class="flex items-center rounded-full bg-primary/10">
                <button class="size-11 text-xl font-bold" aria-label="Kurangi" @click="qty = Math.max(product.min_order_qty, qty - 1)">−</button>
                <input id="qty" v-model.number="qty" type="number" :min="product.min_order_qty" class="w-16 bg-transparent text-center font-bold text-primary tabular outline-none" @blur="qty = Math.max(product.min_order_qty, Math.floor(qty) || product.min_order_qty)" />
                <button class="size-11 text-xl font-bold" aria-label="Tambah" @click="qty++">+</button>
              </div>
            </div>
            <div>
              <label for="notes" class="mb-1 block text-sm font-semibold">Catatan Varian / Desain (Opsional)</label>
              <input id="notes" v-model="notes" maxlength="200" class="input" placeholder="mis. Mix 5 karakter, ring gold" />
            </div>
            <button class="btn btn-primary w-full !min-h-12" @click="addToCart()">+ Tambah ke Keranjang · Est. {{ est }}</button>
            <p v-if="added" role="status" class="text-center text-sm font-semibold text-success">✓ Ditambahkan ke keranjang</p>
            <div class="grid grid-cols-[1fr_auto] gap-2">
              <button class="btn btn-outline" @click="emit('close'); cart.open.value = true">Buka Keranjang<template v-if="cart.count.value"> ({{ cart.count.value }})</template> →</button>
              <button class="btn btn-ghost" @click="emit('close')">← Kembali</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </dialog>
</template>
