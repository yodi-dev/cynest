<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mediaUrl } from '@/lib/api'
import { formatPriceRange } from '@/lib/format'
import { closeDialog, openDialog } from '@/lib/motion'
import type { Category, Product } from '@shared/types'

const props = defineProps<{
  product: Product
  category?: Category
}>()

const emit = defineEmits<{
  close: []
  edit: [product: Product]
}>()

const dlg = ref<HTMLDialogElement>()
const idx = ref(0)
const images = computed(() => (props.product.images.length ? props.product.images : []))
const currentImage = computed(() => images.value[idx.value] ?? '')

watch(() => props.product.id, () => { idx.value = 0 })

function go(delta: number) {
  const n = images.value.length
  if (n < 2) return
  idx.value = (idx.value + delta + n) % n
}

function requestClose(after?: () => void) {
  void closeDialog(dlg.value, () => {
    emit('close')
    after?.()
  })
}

function onBackdrop(e: MouseEvent) {
  if (e.target === dlg.value) requestClose()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(1)
  if (e.key === 'ArrowLeft') go(-1)
}

let touchX = 0
const onTouchStart = (e: TouchEvent) => { touchX = e.touches[0]?.clientX ?? 0 }
const onTouchEnd = (e: TouchEvent) => {
  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX
  if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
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
  <dialog
    ref="dlg"
    :aria-label="`Detail ${product.name}`"
    class="dialog-lightbox m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ink/75 p-0 text-ink backdrop-blur-[2px]"
    @cancel.prevent="requestClose()"
    @click="onBackdrop"
  >
    <div
      class="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[1040px] flex-col justify-center px-3 py-3 md:px-6 md:py-5"
      @click.self="requestClose()"
    >
      <div class="dialog-lightbox-panel flex flex-col overflow-hidden rounded-[1.75rem] border border-ink/15 bg-surface shadow-2xl">
        <header class="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-3 md:px-6">
          <div class="flex min-w-0 items-center gap-2">
            <p class="eyebrow truncate text-primary">{{ category?.name ?? 'Katalog' }}</p>
            <span
              class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              :class="product.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/10 text-muted'"
            >
              {{ product.is_active ? 'Tayang' : 'Arsip' }}
            </span>
          </div>
          <button
            type="button"
            class="grid size-10 shrink-0 place-items-center rounded-full border border-ink/10 bg-ink/[0.05] text-sm font-bold text-ink sm:w-auto sm:px-4"
            aria-label="Tutup preview"
            @click="requestClose()"
          >
            <span class="sm:hidden">✕</span>
            <span class="hidden sm:inline">✕ Tutup</span>
          </button>
        </header>

        <div class="grid flex-1 gap-4 p-3.5 md:grid-cols-[1.2fr_1fr] md:p-5">
          <!-- Galeri Foto -->
          <div class="flex min-w-0 flex-col gap-3">
            <div
              class="relative overflow-hidden rounded-2xl bg-ink/5"
              @touchstart.passive="onTouchStart"
              @touchend.passive="onTouchEnd"
            >
              <Transition name="ui-fade" mode="out-in">
                <img
                  v-if="currentImage && !product.id.startsWith('local-')"
                  :key="`${product.id}-${currentImage}-${idx}`"
                  :src="mediaUrl(currentImage)"
                  :alt="product.name"
                  class="aspect-[4/3] w-full object-cover md:aspect-auto md:h-[min(56vh,460px)]"
                />
                <div v-else key="empty-img" class="grid aspect-[4/3] place-items-center text-sm text-muted">
                  Belum ada foto
                </div>
              </Transition>

              <span v-if="images.length" class="eyebrow absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-highlight">
                {{ String(idx + 1).padStart(2, '0') }} / {{ String(images.length).padStart(2, '0') }}
                <template v-if="product.badge"> · {{ product.badge }}</template>
              </span>

              <template v-if="images.length > 1">
                <button
                  type="button"
                  class="absolute left-2.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow"
                  aria-label="Foto sebelumnya"
                  @click="go(-1)"
                >
                  ←
                </button>
                <button
                  type="button"
                  class="absolute right-2.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white text-lg shadow"
                  aria-label="Foto berikutnya"
                  @click="go(1)"
                >
                  →
                </button>
              </template>
            </div>

            <div v-if="images.length > 1" class="scrollbar-none flex gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Thumbnail foto">
              <button
                v-for="(key, i) in images"
                :key="`${key}-${i}`"
                type="button"
                role="tab"
                :aria-selected="i === idx"
                :aria-label="`Foto ${i + 1}`"
                class="h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-opacity"
                :class="i === idx ? 'border-primary opacity-100' : 'border-transparent opacity-65 hover:opacity-100'"
                @click="idx = i"
              >
                <img :src="mediaUrl(key)" alt="" loading="lazy" class="size-full object-cover" />
              </button>
            </div>
          </div>

          <!-- Info Karya -->
          <div class="flex min-w-0 flex-col rounded-2xl border border-ink/10 bg-card p-4 sm:p-5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span v-if="product.badge" class="tag-label !py-1 !text-[11px]">{{ product.badge }}</span>
              <span v-if="product.is_featured" class="rounded-full bg-highlight/50 px-2.5 py-0.5 text-[11px] font-bold text-ink">Beranda</span>
              <span v-if="product.id.startsWith('local-')" class="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">Menunggu sinkron</span>
            </div>

            <h2 class="mt-2.5 text-2xl font-extrabold leading-tight">{{ product.name }}</h2>
            <p class="mt-2 font-display text-2xl font-bold text-primary tabular">
              {{ formatPriceRange(product.price_min, product.price_max) }}
              <span class="font-sans text-xs font-medium text-muted">/ {{ product.price_unit }}</span>
            </p>
            <p class="mt-1 text-xs font-semibold text-muted tabular">
              Min. {{ product.min_order_qty }} {{ product.price_unit }} · Estimasi ±{{ product.lead_time_days }} hari kerja
            </p>

            <p v-if="product.summary" class="mt-3 text-sm font-medium text-ink">{{ product.summary }}</p>
            <p v-if="product.description" class="mt-1.5 whitespace-pre-line text-sm text-muted">{{ product.description }}</p>

            <div v-if="product.material || product.specs.length" class="mt-4 rounded-2xl border border-ink/10 bg-surface p-3.5 text-sm">
              <p v-if="product.material" class="eyebrow text-primary">Material // {{ product.material }}</p>
              <ul v-if="product.specs.length" class="mt-2 list-disc space-y-1 pl-5 text-xs sm:text-sm">
                <li v-for="s in product.specs" :key="s">{{ s }}</li>
              </ul>
            </div>

            <div class="mt-auto grid gap-2 pt-5 sm:grid-cols-2">
              <button
                type="button"
                class="btn btn-primary w-full !min-h-11 !rounded-xl !text-xs"
                @click="requestClose(() => emit('edit', product))"
              >
                Edit Karya &amp; Galeri
              </button>
              <a
                v-if="product.is_active && !product.id.startsWith('local-')"
                :href="`/katalog/${product.slug}`"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-outline w-full !min-h-11 !rounded-xl !text-xs"
              >
                Lihat di Web Publik ↗
              </a>
              <button
                v-else
                type="button"
                class="btn btn-ghost w-full !min-h-11 !rounded-xl !text-xs"
                @click="requestClose()"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </dialog>
</template>
