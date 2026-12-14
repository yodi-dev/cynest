<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/composables/useCart'
import { useCatalog } from '@/composables/useCatalog'
import { mediaUrl } from '@/lib/api'
import { formatEstimate } from '@/lib/format'

const cart = useCart()
const router = useRouter()
const { settings } = useCatalog()
const dlg = ref<HTMLDialogElement>()

watch(cart.open, async (v) => {
  await nextTick()
  if (v && !dlg.value?.open) dlg.value?.showModal()
  if (!v && dlg.value?.open) dlg.value.close()
})

const close = () => (cart.open.value = false)
const est = computed(() => formatEstimate(cart.estMin.value, cart.estMax.value))

// Sementara (sebelum Vertical Slice 3): kirim ringkasan keranjang langsung ke WhatsApp studio.
const waHref = computed(() => {
  const lines = cart.items.value.map((i, n) => `${n + 1}. ${i.name} — ${i.quantity} pcs${i.notes ? ` (${i.notes})` : ''}`)
  const text = `Halo ${settings.value.studio_name}, saya mau tanya/pesan:\n${lines.join('\n')}\n\nMohon info harga final & estimasi pengerjaan. Terima kasih!`
  return `https://wa.me/${settings.value.whatsapp}?text=${encodeURIComponent(text)}`
})

function toCustom() {
  close()
  router.push('/custom')
}
</script>

<template>
  <dialog ref="dlg" aria-label="Keranjang pesanan" class="m-0 ml-auto h-dvh max-h-none w-full max-w-[34rem] bg-card p-0 text-ink" @close="cart.open.value = false" @click="(e) => e.target === dlg && close()">
    <div class="safe-top safe-bottom flex h-dvh flex-col">
      <header class="flex items-start justify-between gap-3 border-b border-ink/10 p-5">
        <div>
          <p class="eyebrow text-primary">[ Keranjang studio · multi-item ]</p>
          <h2 class="mt-1 text-2xl font-bold">Keranjang Pesanan ({{ cart.count.value }} Item)</h2>
        </div>
        <button class="grid size-11 place-items-center rounded-full bg-primary/10 text-xl" aria-label="Tutup keranjang" @click="close">✕</button>
      </header>

      <div class="flex-1 space-y-3 overflow-y-auto p-5">
        <p v-if="!cart.items.value.length" class="rounded-2xl bg-surface p-6 text-center text-muted">Keranjang masih kosong. Buka katalog, pilih karya, lalu tambahkan ke keranjang.</p>
        <article v-for="(it, i) in cart.items.value" :key="it.productId + it.notes" class="flex gap-3 rounded-2xl border border-ink/10 bg-surface p-3">
          <img v-if="it.image" :src="mediaUrl(it.image)" :alt="it.name" class="size-20 shrink-0 rounded-xl object-cover" />
          <div class="min-w-0 flex-1">
            <h3 class="font-sans text-base font-bold">{{ it.name }}</h3>
            <p v-if="it.notes" class="truncate text-sm text-muted">{{ it.notes }}</p>
            <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center rounded-full bg-card">
                <button class="size-10 font-bold" aria-label="Kurangi" @click="cart.setQty(i, it.quantity - 1)">−</button>
                <span class="w-10 text-center font-bold tabular">{{ it.quantity }}</span>
                <button class="size-10 font-bold" aria-label="Tambah" @click="cart.setQty(i, it.quantity + 1)">+</button>
              </div>
              <span class="font-bold text-primary tabular">Est. {{ formatEstimate(it.priceMin * it.quantity, (it.priceMax ?? it.priceMin) * it.quantity) }}</span>
              <button class="min-h-11 px-2 text-sm font-semibold text-danger" @click="cart.remove(i)">Hapus</button>
            </div>
          </div>
        </article>
        <button class="flex min-h-12 w-full items-center justify-between rounded-2xl bg-primary/10 px-4 font-semibold text-primary" @click="toCustom">
          <span>+ Tambah ide custom di luar katalog</span><span>Buka Form →</span>
        </button>
      </div>

      <footer class="border-t border-ink/10 bg-surface p-5">
        <div class="flex items-baseline justify-between">
          <p class="text-muted">Total {{ cart.count.value }} item ({{ cart.totalQty.value }} pcs)</p>
          <p class="font-display text-xl font-bold text-primary tabular">Est. {{ est }}</p>
        </div>
        <p class="mt-1 text-xs text-muted">*Harga final &amp; ongkir dikonfirmasi via WhatsApp setelah ACC desain.</p>
        <a :href="cart.items.value.length ? waHref : undefined" target="_blank" rel="noopener noreferrer" class="btn btn-primary mt-3 w-full !min-h-12" :aria-disabled="!cart.items.value.length" :class="{ 'pointer-events-none opacity-50': !cart.items.value.length }">Tanya via WhatsApp →</a>
        <p class="mt-2 text-center text-xs text-muted">Form data pemesan &amp; pencatatan order otomatis menyusul di tahap berikutnya.</p>
      </footer>
    </div>
  </dialog>
</template>
