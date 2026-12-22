<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { usePaymentMethods } from '@/composables/usePaymentMethods'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { confirmDialog } from '@/composables/useConfirm'
import type { OrderDetail, ProductionStatus } from '@shared/types'
import { useCatalog } from '@/composables/useCatalog'
import { formatEstimate, formatRupiah as formatRp } from '@/lib/format'
import { closeDialog, openDialog } from '@/lib/motion'
import { orderRepository } from '@/repositories/orderRepository'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'

const route = useRoute()
const router = useRouter()
const { settings } = useCatalog()
const order = ref<OrderDetail | null>(null)
const loading = ref(true)
const err = ref('')
const saving = ref(false)
const finalPriceInput = ref<number | ''>('')
const addressInput = ref('')
const shippingInput = ref<number>(0)
const savedShipMsg = ref('')
const savedPriceMsg = ref('')
const actionErr = ref('')

const payDlg = ref<HTMLDialogElement>()
const payAmount = ref<number>(0)
const payCat = ref('DP Order')
const payMethod = ref('')
const { active: activeMethods } = usePaymentMethods()
watch(activeMethods, (list) => { if (!list.some((m) => m.name === payMethod.value)) payMethod.value = list[0]?.name ?? '' }, { immediate: true })
const payDate = ref(new Date().toISOString().slice(0, 10))
const payDesc = ref('')
const payErr = ref('')
const savingPay = ref(false)

const pipeline: Array<{ id: ProductionStatus; label: string }> = [
  { id: 'baru', label: '1. Baru' },
  { id: 'desain_acc', label: '2. ACC Desain' },
  { id: 'produksi', label: '3. Produksi' },
  { id: 'selesai', label: '4. Selesai' },
]

async function load() {
  loading.value = true
  err.value = ''
  try {
    const res = await orderRepository.get(String(route.params.id))
    order.value = res
    finalPriceInput.value = res.total_amount ?? ''
    addressInput.value = res.customer_address || ''
    shippingInput.value = res.shipping_cost || 0
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal memuat detail order'
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function setStatus(st: ProductionStatus) {
  if (!order.value || saving.value) return
  saving.value = true
  actionErr.value = ''
  try {
    const updated = await orderRepository.update(order.value.id, { production_status: st })
    order.value = { ...order.value, ...updated }
  } catch (e) {
    actionErr.value = e instanceof Error ? e.message : 'Gagal memperbarui status order'
  } finally {
    saving.value = false
  }
}

async function archiveOrder() {
  if (!order.value || saving.value) return
  const restoring = order.value.production_status === 'batal'
  if (
    !restoring &&
    !(await confirmDialog({
      title: `Arsipkan order ${order.value.order_code}?`,
      message: 'Order dipindah ke arsip (Batal) dan pembayarannya tidak dihitung di laporan Keuangan. Anda dapat mengaktifkannya kembali kapan saja.',
      confirmText: 'Arsipkan',
    }))
  ) {
    return
  }
  await setStatus(restoring ? 'baru' : 'batal')
}

async function deleteOrder() {
  if (!order.value || saving.value) return
  if (
    !(await confirmDialog({
      title: `Hapus order ${order.value.order_code}?`,
      message: 'Order beserta catatan pembayarannya akan dihapus dan tidak masuk ke laporan Keuangan.',
      confirmText: 'Hapus',
      danger: true,
    }))
  ) {
    return
  }
  saving.value = true
  actionErr.value = ''
  try {
    await orderRepository.remove(order.value.id)
    router.replace('/admin/order')
  } catch (e) {
    actionErr.value = e instanceof Error ? e.message : 'Gagal menghapus order'
  } finally {
    saving.value = false
  }
}

async function saveFinalPrice() {
  if (!order.value || saving.value) return
  saving.value = true
  actionErr.value = ''
  savedPriceMsg.value = ''
  try {
    const val = finalPriceInput.value === '' ? null : Number(finalPriceInput.value)
    const updated = await orderRepository.update(order.value.id, { total_amount: val })
    order.value = { ...order.value, ...updated }
    savedPriceMsg.value = 'Harga final tersimpan.'
  } catch (e) {
    actionErr.value = e instanceof Error ? e.message : 'Gagal menyimpan harga final'
  } finally {
    saving.value = false
  }
}

async function saveShippingInfo() {
  if (!order.value || saving.value) return
  saving.value = true
  actionErr.value = ''
  savedShipMsg.value = ''
  try {
    const updated = await orderRepository.update(order.value.id, {
      customer_address: addressInput.value.trim(),
      shipping_cost: Math.max(0, Math.floor(Number(shippingInput.value) || 0)),
    })
    order.value = { ...order.value, ...updated }
    savedShipMsg.value = 'Alamat & ongkir tersimpan.'
  } catch (e) {
    actionErr.value = e instanceof Error ? e.message : 'Gagal menyimpan alamat & ongkir'
  } finally {
    saving.value = false
  }
}

function openPayModal() {
  if (!order.value) return
  payErr.value = ''
  const rem = Math.max(0, (order.value.total_amount ?? order.value.estimated_min ?? 0) - order.value.paid_amount)
  payAmount.value = rem > 0 ? Math.round(rem / 2) : 50000
  payCat.value = order.value.paid_amount > 0 ? 'Pelunasan Order' : 'DP Order'
  payDesc.value = `${payCat.value} — ${order.value.customer_name}`
  openDialog(payDlg.value)
}

function closePayModal() {
  void closeDialog(payDlg.value)
}

async function submitPayment() {
  if (!order.value || payAmount.value < 1) {
    payErr.value = 'Nominal pembayaran wajib lebih dari 0.'
    return
  }
  savingPay.value = true
  payErr.value = ''
  try {
    await orderRepository.addPayment(order.value.id, {
      amount: Number(payAmount.value),
      category: payCat.value,
      payment_method: payMethod.value,
      transaction_date: payDate.value,
      description: payDesc.value,
    })
    await closeDialog(payDlg.value)
    await load()
  } catch (e) {
    payErr.value = e instanceof Error ? e.message : 'Gagal mencatat pembayaran'
  } finally {
    savingPay.value = false
  }
}

const waCustomerHref = computed(() => {
  if (!order.value) return '#'
  const digits = order.value.customer_whatsapp.replace(/\D/g, '')
  const norm = digits.startsWith('0') ? '62' + digits.slice(1) : digits
  const msg = `Halo ${order.value.customer_name}, kami dari ${settings.value.studio_name} ingin konfirmasi pesanan ${order.value.order_code}.`
  return `https://wa.me/${norm}?text=${encodeURIComponent(msg)}`
})

const remaining = computed(() => {
  if (!order.value || order.value.total_amount == null) return null
  return Math.max(0, order.value.total_amount - order.value.paid_amount)
})
</script>

<template>
  <div class="space-y-5">
    <div v-if="loading" class="space-y-4"><Skeleton class="h-14" /><Skeleton class="h-80" /></div>
    <EmptyState v-else-if="err || !order" title="Detail order tidak ditemukan" :text="err">
      <RouterLink to="/admin/order" class="btn btn-primary">← Kembali ke Daftar Order</RouterLink>
    </EmptyState>

    <template v-else>
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
        <div class="flex flex-wrap items-center gap-3">
          <RouterLink to="/admin/order" class="btn btn-outline !min-h-10 !rounded-xl !px-3.5 !text-xs">← Kembali ke Daftar Order</RouterLink>
          <h1 class="text-xl font-extrabold md:text-2xl">{{ order.order_code }} · {{ order.customer_name }}</h1>
          <span class="eyebrow rounded-full bg-primary/10 px-3 py-1 text-primary">
            {{ order.order_type === 'custom' ? 'Custom Brief' : `Keranjang · ${order.items.length || 1} Item` }}
          </span>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink :to="`/admin/order/${order.id}/cetak?doc=invoice`" class="btn btn-outline !min-h-10 !rounded-xl !px-3.5 !text-xs">Cetak Invoice</RouterLink>
          <RouterLink :to="`/admin/order/${order.id}/cetak?doc=resi`" class="btn btn-outline !min-h-10 !rounded-xl !px-3.5 !text-xs">Cetak Resi</RouterLink>
          <a :href="waCustomerHref" target="_blank" rel="noopener noreferrer" class="btn btn-lime !min-h-10 !rounded-xl !text-xs">Chat WA Customer ↗</a>
        </div>
      </header>

      <Transition name="ui-pop">
        <p v-if="actionErr" role="alert" class="rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800">{{ actionErr }}</p>
      </Transition>

      <div v-if="order.production_status === 'batal'" role="status" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900">
        <span>Order ini diarsipkan (Batal) dan tidak dihitung dalam laporan Keuangan.</span>
        <button type="button" :disabled="saving" class="underline" @click="archiveOrder">Aktifkan kembali</button>
      </div>

      <div class="grid items-start gap-5 lg:grid-cols-[1.15fr_0.95fr]">
        <!-- Kolom Kiri: Info Pemesan, Pipeline & Rincian Item -->
        <div class="space-y-5">
          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <div class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div><p class="text-xs text-muted">WhatsApp Pemesan</p><p class="mt-0.5 font-bold">{{ order.customer_whatsapp }}</p></div>
              <div><p class="text-xs text-muted">Tanggal Masuk</p><p class="mt-0.5 font-bold tabular">{{ order.created_at.slice(0, 10) }}</p></div>
              <div><p class="text-xs text-muted">Target Deadline</p><p class="mt-0.5 font-bold text-primary tabular">{{ order.deadline_date || 'Fleksibel' }}</p></div>
            </div>
            <p class="eyebrow mt-5 text-muted">Status produksi (ketuk untuk ubah)</p>
            <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                v-for="st in pipeline"
                :key="st.id"
                type="button"
                :disabled="saving"
                class="min-h-10 rounded-xl px-2 text-xs font-bold transition-colors"
                :class="order.production_status === st.id ? 'bg-primary text-highlight' : 'bg-surface text-ink hover:bg-ink/5'"
                @click="setStatus(st.id)"
              >
                {{ st.label }}
              </button>
            </div>
          </section>

          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <h2 class="text-lg font-extrabold">Rincian Item Pesanan ({{ order.items.length || 1 }} Item · {{ order.quantity }} pcs)</h2>
            <div v-if="order.items.length" class="mt-3 space-y-2.5">
              <div v-for="it in order.items" :key="it.id" class="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
                <div class="min-w-0">
                  <p class="font-bold">{{ it.product_name }} · {{ it.quantity }} pcs</p>
                  <p v-if="it.notes" class="text-xs text-muted">{{ it.notes }}</p>
                </div>
                <p class="shrink-0 text-xs font-bold text-primary tabular">
                  Est. {{ formatEstimate(it.unit_price_min * it.quantity, (it.unit_price_max ?? it.unit_price_min) * it.quantity) }}
                </p>
              </div>
            </div>
            <div v-else class="mt-3 rounded-xl bg-surface px-4 py-3">
              <p class="font-bold">{{ order.title }}</p>
              <p v-if="order.material_pref" class="text-xs text-muted">Material: {{ order.material_pref }} · Qty: {{ order.quantity }} pcs</p>
            </div>

            <div v-if="order.notes || order.reference_image_url" class="mt-3 rounded-xl border border-ink/10 bg-surface p-3.5 text-sm">
              <p v-if="order.notes"><span class="font-semibold">Catatan:</span> {{ order.notes }}</p>
              <a v-if="order.reference_image_url" :href="order.reference_image_url" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block font-bold text-primary underline">
                Lihat Lampiran Referensi ↗
              </a>
            </div>
          </section>

          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <h2 class="text-lg font-extrabold">Pengiriman &amp; Dokumen (Invoice / Resi)</h2>
            <div class="mt-3 space-y-3">
              <div>
                <label for="ord-addr" class="block text-xs font-semibold text-muted">Alamat Pengiriman Lengkap (untuk Resi)</label>
                <textarea id="ord-addr" v-model="addressInput" rows="2" class="input mt-1 text-base md:text-sm" placeholder="Jl. Dharma Bakti, Kec. ..., Kab. ..., Kode Pos"></textarea>
              </div>
              <div class="flex flex-wrap items-end gap-2">
                <div class="flex-1 min-w-[160px]">
                  <label for="ord-ship" class="block text-xs font-semibold text-muted">Ongkos Kirim (Rp · 0 = Free / Ambil Studio)</label>
                  <NumberInput id="ord-ship" v-model="shippingInput" min="0" class="input mt-1 !min-h-10 font-bold tabular" />
                </div>
                <button type="button" :disabled="saving" class="btn btn-outline !min-h-10 !rounded-xl !px-4 !text-xs" @click="saveShippingInfo">Simpan Alamat &amp; Ongkir</button>
              </div>
              <p v-if="savedShipMsg" role="status" class="text-xs font-semibold text-success">{{ savedShipMsg }}</p>
            </div>
          </section>
        </div>

        <!-- Kolom Kanan: Harga Final, Pembayaran & Riwayat -->
        <div class="space-y-5">
          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-extrabold">Harga Final &amp; Pembayaran</h2>
              <span
                class="eyebrow rounded-full px-3 py-1"
                :class="order.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : order.payment_status === 'dp' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'"
              >
                {{ order.payment_status === 'paid' ? 'Lunas' : order.payment_status === 'dp' ? 'DP Masuk' : 'Belum Bayar' }}
              </span>
            </div>

            <div class="mt-4 space-y-3 text-sm">
              <div class="flex justify-between">
                <span class="text-muted">Estimasi Awal (Web Publik)</span>
                <span class="font-bold tabular">{{ formatEstimate(order.estimated_min, order.estimated_max) }}</span>
              </div>
              <div>
                <label for="final-price" class="block text-xs font-semibold text-muted">Harga Final + Ongkir (Rp)</label>
                <div class="mt-1 flex gap-2">
                  <NumberInput id="final-price" v-model="finalPriceInput" min="0" class="input !min-h-10 !rounded-xl font-bold tabular" placeholder="245000" />
                  <button type="button" :disabled="saving" class="btn btn-outline !min-h-10 !rounded-xl !px-4 !text-xs" @click="saveFinalPrice">Simpan</button>
                </div>
                <p v-if="savedPriceMsg" role="status" class="mt-1 text-xs font-semibold text-success">{{ savedPriceMsg }}</p>
              </div>
              <div class="flex justify-between border-t border-ink/10 pt-3">
                <span class="text-muted">Sudah Dibayar (Keuangan)</span>
                <span class="font-bold text-primary tabular">{{ formatRp(order.paid_amount) }}</span>
              </div>
              <div v-if="remaining !== null" class="flex justify-between">
                <span class="font-semibold text-muted">Sisa Tagihan</span>
                <span class="font-display text-base font-extrabold tabular" :class="remaining > 0 ? 'text-danger' : 'text-primary'">{{ formatRp(remaining) }}</span>
              </div>
            </div>

            <button type="button" class="btn btn-primary mt-4 w-full !min-h-11 !rounded-xl" @click="openPayModal">Catat DP / Pelunasan →</button>
          </section>

          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <h2 class="text-lg font-extrabold">Riwayat Pembayaran</h2>
            <p v-if="!order.transactions.length" class="mt-2 text-sm text-muted">Belum ada pembayaran tercatat untuk order ini.</p>
            <ul v-else class="mt-3 space-y-2">
              <li v-for="t in order.transactions" :key="t.id" class="flex items-center justify-between rounded-xl bg-surface px-3.5 py-2.5 text-sm">
                <div>
                  <p class="font-mono text-xs font-bold text-primary">{{ t.transaction_date }} · {{ t.payment_method }}</p>
                  <p class="text-xs text-muted">{{ t.description }}</p>
                </div>
                <span class="font-bold text-primary tabular">+ {{ formatRp(t.amount) }}</span>
              </li>
            </ul>
          </section>

          <section class="rounded-2xl border border-ink/10 bg-card p-5">
            <h2 class="text-base font-extrabold">Tindakan Order</h2>
            <p class="mt-1 text-xs text-muted">Arsipkan bila dibatalkan, atau hapus permanen jika duplikat.</p>
            <div class="mt-3 grid grid-cols-2 gap-2.5">
              <button type="button" :disabled="saving" class="btn btn-ghost !min-h-10 !rounded-xl !text-xs" @click="archiveOrder">
                {{ order.production_status === 'batal' ? 'Aktifkan Kembali' : 'Arsipkan Order' }}
              </button>
              <button type="button" :disabled="saving" class="btn btn-danger !min-h-10 !rounded-xl !text-xs" @click="deleteOrder">Hapus Permanen</button>
            </div>
          </section>
        </div>
      </div>
    </template>

    <!-- Modal Catat DP / Lunas -->
    <dialog ref="payDlg" aria-labelledby="pay-modal-title" class="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-ink/10 bg-card p-0 text-ink" @cancel.prevent="closePayModal" @click.self="closePayModal">
      <div class="p-6">
        <div class="flex items-center justify-between border-b border-ink/10 pb-3">
        <h2 id="pay-modal-title" class="text-xl font-extrabold">Catat Pembayaran Order</h2>
        <button type="button" class="grid size-10 place-items-center rounded-full bg-surface" aria-label="Tutup" @click="closePayModal">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
        </button>
      </div>
      <form class="mt-4 space-y-3" @submit.prevent="submitPayment">
        <div>
          <label for="pay-amt" class="block text-xs font-semibold text-muted">Nominal Masuk (Rp) *</label>
          <NumberInput id="pay-amt" v-model="payAmount" min="1" required class="input mt-1 font-bold tabular" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="pay-cat" class="block text-xs font-semibold text-muted">Jenis</label>
            <select id="pay-cat" v-model="payCat" class="input mt-1">
              <option>DP Order</option>
              <option>Pelunasan Order</option>
            </select>
          </div>
          <div>
            <label for="pay-method" class="block text-xs font-semibold text-muted">Metode</label>
            <select id="pay-method" v-model="payMethod" class="input mt-1">
              <option v-for="m in activeMethods" :key="m.id">{{ m.name }}</option>
            </select>
          </div>
        </div>
        <div>
          <label for="pay-date" class="block text-xs font-semibold text-muted">Tanggal</label>
          <input id="pay-date" v-model="payDate" type="date" required class="input mt-1" />
        </div>
        <div>
          <label for="pay-desc" class="block text-xs font-semibold text-muted">Keterangan</label>
          <input id="pay-desc" v-model="payDesc" type="text" class="input mt-1" />
        </div>
        <p v-if="payErr" role="alert" class="text-xs font-semibold text-danger">{{ payErr }}</p>
        <button type="submit" :disabled="savingPay" class="btn btn-primary w-full !min-h-11 !rounded-xl">
          {{ savingPay ? 'Menyimpan…' : 'Simpan ke Buku Kas & Sinkronkan →' }}
        </button>
      </form>
      </div>
    </dialog>
  </div>
</template>
