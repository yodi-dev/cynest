<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mediaUrl } from '@/lib/api'
import { formatPriceRange, formatEstimate } from '@/lib/format'
import { closeDialog, openDialog } from '@/lib/motion'
import { trackAddToCart } from '@/lib/metaPixel'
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

function requestClose(after?: () => void) {
  void closeDialog(dlg.value, () => {
    emit('close')
    after?.()
  })
}

function addToCart(openCart = false) {
  const p = product.value
  cart.add({ productId: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? null, quantity: qty.value, notes: notes.value.trim(), priceMin: p.price_min, priceMax: p.price_max, minQty: p.min_order_qty })
  trackAddToCart({
    content_name: p.name,
    content_ids: [p.id],
    content_type: 'product',
    content_category: props.category?.name,
    value: p.price_min * qty.value,
    currency: 'IDR',
    num_items: qty.value,
  })
  added.value = true
  if (openCart) requestClose(() => { cart.open.value = true })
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
  if (e.target === dlg.value) requestClose()
}

onMounted(async () => {
  await nextTick()
  openDialog(dlg.value)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  dlg.value?.close()
})
</script>

<template>
  <dialog ref="dlg" aria-label="Detail produk" class="dialog-lightbox m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ink/75 p-0 text-ink backdrop-blur-[2px]" @cancel.prevent="requestClose()" @click="onBackdrop">
    <div class="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[1260px] flex-col justify-center px-2 py-2 md:px-6 md:py-5" @click.self="requestClose()">
      <div class="dialog-lightbox-panel flex flex-col overflow-hidden rounded-[1.75rem] border border-ink/15 bg-surface shadow-2xl">
        <!-- Top Bar inside cream modal/sheet (PUB-D3 & PUB-M3) -->
        <header class="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-3 md:px-6 md:py-3.5">
          <p class="eyebrow truncate text-primary">
            <span class="hidden sm:inline">Katalog / </span>{{ category?.name }}
            <span class="font-sans font-medium normal-case tracking-normal text-muted"> · {{ siblings.length }} karya</span>
          </p>
          <div class="flex shrink-0 items-center gap-2">
            <button v-if="cart.count.value" class="btn btn-lime !min-h-10 whitespace-nowrap !px-3.5 !text-xs sm:!px-4 sm:!text-sm" @click="requestClose(() => { cart.open.value = true })">
              Keranjang ({{ cart.count.value }})<span class="hidden sm:inline">&nbsp;→</span>
            </button>
            <button class="grid size-10 place-items-center rounded-full border border-ink/10 bg-ink/[0.05] text-sm font-bold text-ink sm:w-auto sm:px-4" aria-label="Tutup galeri" @click="requestClose()">
              <span class="sm:hidden">✕</span>
              <span class="hidden sm:inline">✕ Tutup</span>
            </button>
          </div>
        </header>

        <div class="grid flex-1 gap-4 p-3 md:grid-cols-[1.35fr_1fr] md:p-5">
          <div class="flex min-w-0 flex-col gap-3">
            <div class="relative overflow-hidden rounded-2xl bg-ink/5" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
              <Transition name="ui-fade" mode="out-in">
                <img v-if="current?.key" :key="`${current.product.id}-${current.key}-${idx}`" :src="mediaUrl(current.key)" :alt="product.name" class="aspect-[4/3] w-full object-cover md:aspect-auto md:h-[min(60vh,600px)]" />
                <div v-else key="empty-img" class="grid aspect-[4/3] place-items-center text-muted">Belum ada foto</div>
              </Transition>
              <span class="eyebrow absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1.5 text-highlight">{{ String(idx + 1).padStart(2, '0') }} / {{ String(slides.length).padStart(2, '0') }}<template v-if="product.badge"> · {{ product.badge }}</template></span>
              <template v-if="slides.length > 1">
                <button class="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow" aria-label="Sebelumnya" @click="go(-1)">←</button>
                <button class="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow" aria-label="Berikutnya" @click="go(1)">→</button>
              </template>
            </div>
            <div class="scrollbar-none flex gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Foto produk">
              <button v-for="(s, i) in slides" :key="i" role="tab" :aria-selected="i === idx" :aria-label="`Foto ${i + 1}: ${s.product.name}`" class="h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 md:h-20 md:w-28" :class="i === idx ? 'border-primary' : 'border-transparent opacity-70'" @click="idx = i">
                <img v-if="s.key" :src="mediaUrl(s.key)" alt="" loading="lazy" class="size-full object-cover" />
              </button>
            </div>
          </div>

          <div class="flex min-w-0 flex-col rounded-2xl border-2 border-ink bg-card p-4 sm:p-5 md:p-6">
            <span v-if="category" class="tag-label self-start">[ {{ category.name }} ]</span>
            <h2 class="mt-3 text-2xl font-bold md:text-3xl">{{ product.name }}</h2>
            <p class="mt-2.5 font-display text-2xl font-bold text-primary tabular">{{ formatPriceRange(product.price_min, product.price_max) }} / {{ product.price_unit }}
              <span class="ml-1 font-sans text-xs font-medium text-muted sm:text-sm">Min. {{ product.min_order_qty }} pcs · ±{{ product.lead_time_days }} hari</span></p>
            <p class="mt-2.5 text-sm text-muted sm:text-base">{{ product.description }}</p>
            <div v-if="product.material || product.specs.length" class="mt-4 rounded-2xl border border-ink/10 bg-surface p-3.5 text-sm sm:p-4">
              <p v-if="product.material" class="eyebrow text-primary">Spec // {{ product.material }}</p>
              <ul class="mt-2 list-disc space-y-1 pl-5"><li v-for="s in product.specs" :key="s">{{ s }}</li></ul>
            </div>

            <div class="mt-auto space-y-3 pt-4 sm:pt-5">
              <div class="flex items-center justify-between border-t border-ink/10 pt-3.5 sm:pt-4">
                <label for="qty" class="text-sm font-semibold sm:text-base">Jumlah Pesanan</label>
                <div class="flex items-center rounded-full bg-ink/[0.06]">
                  <button class="size-10 text-lg font-bold sm:size-11 sm:text-xl" aria-label="Kurangi" @click="qty = Math.max(product.min_order_qty, qty - 1)">−</button>
                  <NumberInput id="qty" v-model="qty" :min="product.min_order_qty" class="w-14 bg-transparent text-center text-sm font-bold text-primary tabular outline-none sm:w-16 sm:text-base" @blur="qty = Math.max(product.min_order_qty, Math.floor(qty) || product.min_order_qty)" />
                  <button class="size-10 text-lg font-bold sm:size-11 sm:text-xl" aria-label="Tambah" @click="qty++">+</button>
                </div>
              </div>
              <div>
                <label for="notes" class="mb-1 block text-xs font-semibold sm:text-sm">Catatan Varian / Desain (Opsional)</label>
                <input id="notes" v-model="notes" maxlength="200" class="input !text-sm" placeholder="mis. Mix 5 karakter, ring gold" />
              </div>
              <button class="btn btn-primary w-full !min-h-12 !rounded-2xl whitespace-nowrap !px-4 !text-xs sm:!text-sm" @click="addToCart()">+ Tambah ke Keranjang · Est. {{ est }}</button>
              <Transition name="ui-pop">
                <p v-if="added" role="status" class="text-center text-sm font-semibold text-success">✓ Ditambahkan ke keranjang</p>
              </Transition>
              <div class="grid grid-cols-[1fr_auto] gap-2">
                <button class="btn btn-outline !rounded-2xl whitespace-nowrap !px-3.5 !text-xs sm:!px-5 sm:!text-sm" @click="requestClose(() => { cart.open.value = true })">Buka Keranjang<template v-if="cart.count.value"> ({{ cart.count.value }})</template> →</button>
                <button class="btn btn-ghost !rounded-2xl whitespace-nowrap !px-3.5 !text-xs sm:!px-5 sm:!text-sm" @click="requestClose()">← Kembali</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </dialog>
</template>
