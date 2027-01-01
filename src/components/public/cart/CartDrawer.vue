<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '@/composables/useCart'
import { useCatalog } from '@/composables/useCatalog'
import { api, mediaUrl } from '@/lib/api'
import { formatEstimate } from '@/lib/format'
import { trackContact, trackInitiateCheckout, trackLead } from '@/lib/metaPixel'
import { closeDialog, openDialog } from '@/lib/motion'

const cart = useCart()
const router = useRouter()
const { settings } = useCatalog()
const dlg = ref<HTMLDialogElement>()

const customerName = ref('')
const customerWa = ref('')
const customerAddress = ref('')
const deadlineDate = ref('')
const notes = ref('')
const website = ref('') // honeypot
const refUrl = ref<string | null>(null)
const refName = ref('')
const uploading = ref(false)
const submitting = ref(false)
const err = ref('')

const confirmed = ref<{
  orderCode: string
  estMin: number
  estMax: number
  waMessage: string
} | null>(null)

watch(cart.open, async (v) => {
  if (v && cart.items.value.length > 0 && !confirmed.value) {
    trackInitiateCheckout({
      content_ids: cart.items.value.map((i) => i.productId),
      num_items: cart.totalQty.value,
      value: cart.estMin.value,
      currency: 'IDR',
    })
  }
  await nextTick()
  if (v) openDialog(dlg.value)
  else await closeDialog(dlg.value)
})

function close() {
  cart.open.value = false
  if (confirmed.value) confirmed.value = null
}

const est = computed(() => formatEstimate(cart.estMin.value, cart.estMax.value))

const waLink = computed(() => {
  const msg = confirmed.value?.waMessage || ''
  return `https://wa.me/${settings.value.whatsapp}?text=${encodeURIComponent(msg)}`
})

async function onPickFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  err.value = ''
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', f)
    const res = await api.post<{ key: string; url: string }>('/api/public/upload', fd)
    refUrl.value = res.url
    refName.value = f.name
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal upload referensi'
  } finally {
    uploading.value = false
  }
}

async function submitOrder() {
  err.value = ''
  if (!cart.items.value.length) return
  if (!customerName.value.trim() || !customerWa.value.trim()) {
    err.value = 'Nama dan No. WhatsApp wajib diisi.'
    return
  }
  submitting.value = true
  try {
    const snapshot = cart.items.value.map((i) => ({ ...i }))
    const res = await api.post<{ order_code: string; estimated_min: number; estimated_max: number }>('/api/public/orders', {
      order_type: 'catalog',
      customer_name: customerName.value.trim(),
      customer_whatsapp: customerWa.value.trim(),
      customer_address: customerAddress.value.trim(),
      deadline_date: deadlineDate.value || null,
      notes: notes.value.trim(),
      reference_image_url: refUrl.value,
      website: website.value,
      items: snapshot.map((i) => ({
        product_id: i.productId,
        quantity: i.quantity,
        notes: i.notes,
      })),
    })

    const itemLines = snapshot.map(
      (i, idx) => `• ${idx + 1}. ${i.name} — ${i.quantity} pcs${i.notes ? ` (${i.notes})` : ''}`,
    )
    const msg = [
      `${settings.value.wa_checkout_template} (${snapshot.length} Item):`,
      `• Kode Antrean: ${res.order_code}`,
      `• Pemesan: ${customerName.value.trim()} (${customerWa.value.trim()})`,
      ...itemLines,
      `• Estimasi: ${formatEstimate(res.estimated_min, res.estimated_max)}${deadlineDate.value ? ` | Deadline: ${deadlineDate.value}` : ''}`,
      customerAddress.value.trim() ? `• Alamat: ${customerAddress.value.trim()}` : '',
      notes.value.trim() ? `• Catatan: ${notes.value.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    confirmed.value = {
      orderCode: res.order_code,
      estMin: res.estimated_min,
      estMax: res.estimated_max,
      waMessage: msg,
    }
    trackLead({
      content_name: 'Catalog Order',
      content_ids: snapshot.map((i) => i.productId),
      num_items: snapshot.reduce((sum, i) => sum + i.quantity, 0),
      value: res.estimated_min,
      currency: 'IDR',
    })
    cart.clear()
    customerName.value = ''
    customerWa.value = ''
    customerAddress.value = ''
    deadlineDate.value = ''
    notes.value = ''
    refUrl.value = null
    refName.value = ''
  } catch (ex) {
    err.value = ex instanceof Error ? ex.message : 'Gagal mengirim pesanan'
  } finally {
    submitting.value = false
  }
}

function toCustom() {
  close()
  router.push('/custom')
}
</script>

<template>
  <dialog
    ref="dlg"
    aria-labelledby="cart-drawer-title"
    class="dialog-sheet m-0 ml-auto h-dvh max-h-none w-full max-w-[34rem] bg-card p-0 text-ink"
    @cancel.prevent="close"
    @close="() => { if (cart.open.value) close() }"
    @click="(e) => e.target === dlg && close()"
  >
    <div class="safe-top safe-bottom flex h-dvh flex-col">
      <header class="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-4 sm:p-5">
        <div class="min-w-0">
          <p class="eyebrow text-primary">[ {{ confirmed ? 'Order tercatat di studio' : 'Keranjang studio' }} ]</p>
          <h1 id="cart-drawer-title" class="mt-1 text-xl font-bold sm:text-2xl">
            {{ confirmed ? `Pesanan ${confirmed.orderCode} Tersimpan` : `Keranjang Pesanan (${cart.count.value} Item)` }}
          </h1>
        </div>
        <button type="button" class="grid size-10 shrink-0 place-items-center rounded-full bg-ink/[0.06] text-ink sm:size-11" aria-label="Tutup keranjang" @click="close">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M2 2L14 14M14 2L2 14" />
          </svg>
        </button>
      </header>

      <!-- Konfirmasi Order (PUB-D5 / PUB-M5) -->
      <Transition name="ui-swap" mode="out-in">
        <div v-if="confirmed" key="confirmed" class="flex flex-1 flex-col justify-between overflow-y-auto p-5">
          <div class="space-y-4">
            <p class="text-sm text-muted">
              Order tersimpan di antrean studio Cynest. Kirim ringkasan ke WhatsApp untuk ACC desain &amp; DP.
            </p>
            <div class="rounded-2xl border border-ink/10 bg-surface p-4">
              <p class="eyebrow text-primary">Preview pesan WhatsApp otomatis</p>
              <pre class="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">{{ confirmed.waMessage }}</pre>
            </div>
          </div>
          <div class="mt-6 space-y-2.5">
            <a :href="waLink" target="_blank" rel="noopener noreferrer" class="btn btn-primary w-full !min-h-12" @click="trackContact('cart_confirm_wa')">Konfirmasi WhatsApp →</a>
            <button type="button" class="btn btn-outline w-full" @click="close">← Kembali ke Katalog</button>
          </div>
        </div>

        <!-- Keranjang & Form Data Pemesan -->
        <div v-else key="cart-form" class="flex min-h-0 flex-1 flex-col">
          <div class="flex-1 space-y-3 overflow-y-auto p-5">
            <p v-if="!cart.items.value.length" class="rounded-2xl bg-surface p-6 text-center text-muted">
              Keranjang masih kosong. Buka katalog, pilih karya, lalu tambahkan ke keranjang.
            </p>
            <TransitionGroup v-else name="ui-list" tag="div" class="space-y-3">
              <article v-for="(it, i) in cart.items.value" :key="it.productId + it.notes" class="flex items-center gap-3 rounded-2xl border border-ink/10 bg-surface p-3">
                <img v-if="it.image" :src="mediaUrl(it.image)" :alt="it.name" class="size-16 shrink-0 rounded-xl object-cover sm:size-20" />
                <div class="min-w-0 flex-1">
                  <h2 class="truncate font-sans text-sm font-bold sm:text-base">{{ it.name }}</h2>
                  <p v-if="it.notes" class="truncate text-xs text-muted sm:text-sm">{{ it.notes }}</p>
                  <div class="mt-2 flex items-center justify-between gap-1.5 sm:gap-2">
                    <span class="whitespace-nowrap text-xs font-bold text-primary tabular sm:order-2 sm:text-sm">Est. {{ formatEstimate(it.priceMin * it.quantity, (it.priceMax ?? it.priceMin) * it.quantity) }}</span>
                    <div class="flex shrink-0 items-center rounded-full border border-ink/15 bg-card sm:order-1">
                      <button type="button" class="size-8 text-sm font-bold sm:size-9" aria-label="Kurangi" @click="cart.setQty(i, it.quantity - 1)">−</button>
                      <span class="w-7 text-center text-xs font-bold tabular sm:w-8 sm:text-sm">{{ it.quantity }}</span>
                      <button type="button" class="size-8 text-sm font-bold sm:size-9" aria-label="Tambah" @click="cart.setQty(i, it.quantity + 1)">+</button>
                    </div>
                    <button type="button" class="min-h-8 shrink-0 rounded-full bg-red-100 px-2.5 text-xs font-semibold text-red-700 sm:order-3 sm:min-h-9 sm:px-3" @click="cart.remove(i)">Hapus</button>
                  </div>
                </div>
              </article>
            </TransitionGroup>

            <div class="grid grid-cols-2 gap-2.5">
              <button type="button" class="btn !min-h-10 !rounded-xl border border-dashed border-ink/25 bg-surface !text-xs text-primary" @click="close">+ Katalog Lain</button>
              <button type="button" class="btn !min-h-10 !rounded-xl bg-ink/[0.06] !text-xs text-primary" @click="toCustom">+ Custom Bebas →</button>
            </div>
          </div>

          <form v-if="cart.items.value.length" class="border-t border-ink/10 bg-surface p-5" @submit.prevent="submitOrder">
            <p class="eyebrow text-primary">Data pemesan (antrean studio)</p>
            <input v-model="website" type="text" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />
            <div class="mt-3 grid grid-cols-2 gap-2.5">
              <div>
                <label for="cart-name" class="block text-xs font-semibold text-muted">Nama / Instansi *</label>
                <input id="cart-name" v-model="customerName" type="text" required autocomplete="name" class="input mt-1 !min-h-10 !bg-card !text-sm" placeholder="Rani Kusuma" />
              </div>
              <div>
                <label for="cart-wa" class="block text-xs font-semibold text-muted">No. WhatsApp *</label>
                <input id="cart-wa" v-model="customerWa" type="tel" required autocomplete="tel" class="input mt-1 !min-h-10 !bg-card !text-sm" placeholder="0812-3456-7890" />
              </div>
              <div>
                <label for="cart-dl" class="block text-xs font-semibold text-muted">Target Deadline</label>
                <input id="cart-dl" v-model="deadlineDate" type="date" class="input mt-1 !min-h-10 !bg-card !text-sm" />
              </div>
              <div>
                <label for="cart-ref" class="block text-xs font-semibold text-muted">Referensi Desain</label>
                <label for="cart-ref" class="input mt-1 flex !min-h-10 cursor-pointer items-center justify-center !border-accent !bg-card !text-xs font-bold text-primary">
                  <input id="cart-ref" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="onPickFile" />
                  {{ uploading ? 'Mengupload…' : refName ? `✓ ${refName}` : '+ Upload File' }}
                </label>
              </div>
            </div>
            <div class="mt-2.5">
              <label for="cart-addr" class="block text-xs font-semibold text-muted">Alamat Pengiriman (Opsional)</label>
              <input id="cart-addr" v-model="customerAddress" type="text" autocomplete="street-address" class="input mt-1 !min-h-10 !bg-card !text-sm" placeholder="Jalan, Kecamatan, Kota, Kode Pos (atau kosongkan jika ambil di studio)" />
            </div>
            <div class="mt-2.5">
              <label for="cart-notes" class="block text-xs font-semibold text-muted">Catatan Tambahan (Opsional)</label>
              <input id="cart-notes" v-model="notes" type="text" class="input mt-1 !min-h-10 !bg-card !text-sm" placeholder="Misal: Pisah per kelas / kirim J&T Cargo" />
            </div>

            <p v-if="settings.operational_status === 'TUTUP'" role="alert" class="mt-2.5 rounded-xl bg-red-100 p-2.5 text-xs font-semibold text-red-800">
              Studio sedang tutup sementara — pengiriman pesanan baru dinonaktifkan.
            </p>
            <p v-else-if="settings.operational_status === 'FULL SLOT'" role="status" class="mt-2.5 rounded-xl bg-amber-100 p-2.5 text-xs font-semibold text-amber-900">
              Slot produksi sedang penuh — estimasi pengerjaan menyesuaikan antrean berikutnya.
            </p>

            <p v-if="err" role="alert" class="mt-2 text-xs font-semibold text-danger">{{ err }}</p>

            <div class="mt-3 flex items-baseline justify-between border-t border-ink/10 pt-3">
              <p class="text-xs font-semibold text-muted">Total {{ cart.count.value }} Item ({{ cart.totalQty.value }} pcs)</p>
              <p class="font-display text-lg font-bold text-primary tabular">Est. {{ est }}</p>
            </div>
            <p class="mt-0.5 text-[11px] text-muted">*Harga final &amp; ongkir dikonfirmasi via WA setelah ACC desain.</p>
            <button type="submit" :disabled="submitting || uploading || settings.operational_status === 'TUTUP'" class="btn btn-primary mt-3 w-full !min-h-12">
              {{ settings.operational_status === 'TUTUP' ? 'Studio Sedang Tutup' : submitting ? 'Menyimpan Pesanan…' : 'Kirim Pesanan & Lanjut WA →' }}
            </button>
          </form>
        </div>
      </Transition>
    </div>
  </dialog>
</template>
