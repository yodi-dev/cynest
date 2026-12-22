<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { Order, Product } from '@shared/types'
import { formatRupiah } from '@/lib/format'
import { closeDialog, openDialog } from '@/lib/motion'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import { orderRepository } from '@/repositories/orderRepository'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'

const router = useRouter()
const orders = ref<Order[]>([])
const loading = ref(true)
const err = ref('')

const q = ref('')
const statusFilter = ref('')
const paymentFilter = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const sort = ref<'newest' | 'oldest' | 'deadline'>('newest')
const showDateFilter = ref(false)
const hasDateFilter = computed(() => Boolean(dateFrom.value || dateTo.value))

function clearDates() {
  dateFrom.value = ''
  dateTo.value = ''
  load()
}

const modalOpen = ref(false)
const dlg = ref<HTMLDialogElement>()
const savingManual = ref(false)
const manualErr = ref('')
const catalogProducts = ref<Product[]>([])

interface ManualItem {
  product_id: string
  product_name: string
  quantity: number
  unit_price: number | ''
  notes: string
}
const blankItem = (): ManualItem => ({ product_id: '', product_name: '', quantity: 1, unit_price: '', notes: '' })

const manual = ref({
  customer_name: '',
  customer_whatsapp: '',
  title: '',
  total_amount: '' as string | number,
  deadline_date: '',
  notes: '',
  items: [blankItem()] as ManualItem[],
})

const manualSubtotal = computed(() =>
  manual.value.items.reduce((s, it) => s + (Number(it.unit_price) || 0) * (Number(it.quantity) || 0), 0),
)
const manualTotalQty = computed(() =>
  manual.value.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0),
)

function onPickProduct(it: ManualItem) {
  if (!it.product_id) return
  const p = catalogProducts.value.find((x) => x.id === it.product_id)
  if (!p) return
  it.product_name = p.name
  it.unit_price = p.price_min
  it.quantity = Math.max(Number(it.quantity) || 1, p.min_order_qty || 1)
}

function addManualItem() {
  if (manual.value.items.length < 30) manual.value.items.push(blankItem())
}

function removeManualItem(idx: number) {
  if (manual.value.items.length > 1) manual.value.items.splice(idx, 1)
}

async function load() {
  loading.value = true
  err.value = ''
  try {
    orders.value = await orderRepository.list({
      status: statusFilter.value || undefined,
      payment_status: paymentFilter.value || undefined,
      date_from: dateFrom.value || undefined,
      date_to: dateTo.value || undefined,
      q: q.value || undefined,
      sort: sort.value,
    })
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal memuat daftar order'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  load()
  try {
    const cat = await loadAdminCatalog()
    catalogProducts.value = cat.products.filter((p) => p.is_active)
  } catch {
    /* pilihan produk opsional; tetap bisa input barang custom */
  }
})

function setQuickFilter(st: string, pay = '') {
  statusFilter.value = st
  paymentFilter.value = pay
  load()
}

function openManual() {
  manualErr.value = ''
  modalOpen.value = true
  openDialog(dlg.value)
}

function closeManual() {
  modalOpen.value = false
  void closeDialog(dlg.value)
}

async function submitManual() {
  manualErr.value = ''
  if (!manual.value.customer_name.trim() || !manual.value.customer_whatsapp.trim()) {
    manualErr.value = 'Nama pemesan dan No. WA wajib diisi.'
    return
  }
  const items = manual.value.items.map((it) => ({
    product_id: it.product_id || null,
    product_name: it.product_name.trim(),
    quantity: Math.max(1, Number(it.quantity) || 1),
    unit_price: Math.max(0, Number(it.unit_price) || 0),
    notes: it.notes.trim(),
  }))
  if (items.some((it) => !it.product_name)) {
    manualErr.value = 'Setiap barang wajib memiliki nama.'
    return
  }
  savingManual.value = true
  try {
    const created = await orderRepository.create({
      customer_name: manual.value.customer_name.trim(),
      customer_whatsapp: manual.value.customer_whatsapp.trim(),
      title: manual.value.title.trim() || undefined,
      total_amount: manual.value.total_amount !== '' ? Number(manual.value.total_amount) : null,
      deadline_date: manual.value.deadline_date || null,
      notes: manual.value.notes.trim(),
      items,
    })
    closeManual()
    router.push(`/admin/order/${created.id}`)
  } catch (e) {
    manualErr.value = e instanceof Error ? e.message : 'Gagal menyimpan order manual'
  } finally {
    savingManual.value = false
  }
}

function badgeClass(o: Order) {
  if (o.production_status === 'selesai') {
    if (o.payment_status === 'paid') return 'bg-primary/10 text-primary'
    if (o.payment_status === 'dp') return 'bg-amber-100 text-amber-800'
    return 'bg-red-100 text-red-700'
  }
  if (o.production_status === 'baru') return 'bg-sky-100 text-sky-800'
  if (o.production_status === 'desain_acc') return 'bg-amber-100 text-amber-800'
  if (o.production_status === 'produksi') return 'bg-emerald-100 text-emerald-800'
  return 'bg-ink/10 text-muted'
}

function statusLabel(o: Order) {
  const map: Record<string, string> = {
    baru: 'Baru',
    desain_acc: 'ACC Desain',
    produksi: 'Produksi',
    selesai: 'Selesai',
    batal: 'Batal',
  }
  const pay = o.payment_status === 'paid' ? ' · Lunas' : o.payment_status === 'dp' ? ' · DP' : ' · Belum Bayar'
  return `${map[o.production_status] ?? o.production_status}${pay}`
}

const shortDate = (iso: string | null) => (iso ? iso.slice(0, 10) : '—')
const activeQuick = computed(() => `${statusFilter.value}|${paymentFilter.value}`)
const hasAnyFilter = computed(() => Boolean(q.value.trim() || statusFilter.value || paymentFilter.value || dateFrom.value || dateTo.value || sort.value !== 'newest'))

function resetAllFilters() {
  q.value = ''
  statusFilter.value = ''
  paymentFilter.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  sort.value = 'newest'
  showDateFilter.value = false
  load()
}
</script>

<template>
  <div class="space-y-4 sm:space-y-5">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <h1 class="text-2xl font-extrabold md:text-3xl">Daftar Order</h1>
        <p class="mt-0.5 text-xs text-muted sm:text-sm">{{ orders.length }} order tercatat · Ketuk baris untuk rincian &amp; pembayaran</p>
      </div>
      <button type="button" class="btn btn-primary w-full shrink-0 !min-h-11 !rounded-xl sm:w-auto" @click="openManual">+ Order Manual</button>
    </header>

    <!-- Toolbar Filter & Urutkan -->
    <section aria-label="Filter dan pencarian order" class="space-y-3 rounded-2xl border border-ink/10 bg-card p-3.5 sm:p-4">
      <form class="space-y-2.5" @submit.prevent="load">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <!-- Search -->
          <div class="relative min-w-0 flex-1">
            <label class="sr-only" for="ord-search">Cari order</label>
            <svg class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
            </svg>
            <input
              id="ord-search"
              v-model="q"
              type="search"
              class="input !min-h-10 w-full !rounded-xl !bg-surface !pl-9 text-base md:text-sm"
              placeholder="Cari nama atau kode order…"
              @input="load"
            />
          </div>

          <!-- Desktop: Rentang tanggal inline kompak -->
          <div class="hidden shrink-0 items-center gap-1.5 rounded-xl border border-ink/15 bg-surface px-2.5 lg:flex">
            <input
              id="ord-from-lg"
              v-model="dateFrom"
              type="date"
              aria-label="Dari tanggal"
              class="min-h-9 bg-transparent text-xs font-semibold text-ink outline-none"
              @change="load"
            />
            <span class="text-xs font-bold text-muted" aria-hidden="true">–</span>
            <input
              id="ord-to-lg"
              v-model="dateTo"
              type="date"
              aria-label="Sampai tanggal"
              class="min-h-9 bg-transparent text-xs font-semibold text-ink outline-none"
              @change="load"
            />
            <button
              v-if="hasDateFilter"
              type="button"
              class="grid size-7 place-items-center rounded-lg text-muted hover:bg-ink/10 hover:text-ink"
              aria-label="Reset tanggal"
              title="Reset tanggal"
              @click="clearDates"
            >
              ✕
            </button>
          </div>

          <!-- Mobile/Tablet: Tombol Tanggal + Urutkan sejajar | Desktop: hanya Urutkan -->
          <div class="flex items-center gap-2 lg:shrink-0">
            <button
              type="button"
              class="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors lg:hidden"
              :class="showDateFilter || hasDateFilter ? 'border-primary bg-primary/10 text-primary' : 'border-ink/15 bg-surface text-ink'"
              @click="showDateFilter = !showDateFilter"
            >
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>{{ hasDateFilter ? 'Tanggal •' : 'Tanggal' }}</span>
            </button>

            <label class="sr-only" for="ord-sort">Urutkan order</label>
            <select
              id="ord-sort"
              v-model="sort"
              class="input !min-h-10 min-w-0 flex-1 !rounded-xl !bg-surface text-base font-bold text-primary lg:w-44 lg:flex-none lg:text-xs"
              @change="load"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="deadline">Deadline Terdekat</option>
            </select>
          </div>
        </div>

        <!-- Mobile/Tablet: Panel Tanggal Collapsible -->
        <div v-if="showDateFilter || hasDateFilter" class="grid grid-cols-2 gap-2 rounded-xl bg-surface/60 p-2.5 lg:hidden">
          <label class="flex min-w-0 flex-col gap-1 text-[11px] font-semibold text-muted">
            <span>Dari tanggal</span>
            <input id="ord-from" v-model="dateFrom" type="date" class="input !min-h-10 min-w-0 w-full !rounded-xl !bg-card !px-2.5 text-base" @change="load" />
          </label>
          <label class="flex min-w-0 flex-col gap-1 text-[11px] font-semibold text-muted">
            <span>Sampai tanggal</span>
            <input id="ord-to" v-model="dateTo" type="date" class="input !min-h-10 min-w-0 w-full !rounded-xl !bg-card !px-2.5 text-base" @change="load" />
          </label>
          <button v-if="hasDateFilter" type="button" class="col-span-2 justify-self-start text-xs font-bold text-primary hover:underline" @click="clearDates">
            Reset tanggal
          </button>
        </div>
      </form>

      <!-- Baris Status Chips -->
      <div class="flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
        <div class="scrollbar-none flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Filter status order">
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === '|'" @click="setQuickFilter('', '')">Semua</button>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === 'baru|'" @click="setQuickFilter('baru', '')">Baru</button>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === 'desain_acc|'" @click="setQuickFilter('desain_acc', '')">ACC Desain</button>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === 'produksi|'" @click="setQuickFilter('produksi', '')">Produksi</button>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === 'selesai|'" @click="setQuickFilter('selesai', '')">Selesai</button>
          <span class="mx-1 h-5 w-px shrink-0 bg-ink/15" aria-hidden="true"></span>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === '|unpaid_or_dp'" @click="setQuickFilter('', 'unpaid_or_dp')">Belum Lunas</button>
          <button type="button" class="chip shrink-0 !min-h-9 !px-3.5 !text-xs" :aria-pressed="activeQuick === 'batal|'" @click="setQuickFilter('batal', '')">Arsip / Batal</button>
        </div>
        <button
          v-if="hasAnyFilter"
          type="button"
          class="hidden shrink-0 text-xs font-bold text-muted hover:text-primary md:inline-flex"
          @click="resetAllFilters"
        >
          Reset filter
        </button>
      </div>
    </section>

    <div v-if="loading" class="space-y-3"><Skeleton v-for="n in 4" :key="n" class="h-16" /></div>
    <EmptyState v-else-if="err" title="Gagal memuat order" :text="err"><button type="button" class="btn btn-primary" @click="load">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!orders.length" title="Belum ada order" text="Order dari web publik atau order manual akan tampil di sini." />

    <!-- Daftar Order: Kartu bertumpuk di Mobile, Tabel di Tablet/Desktop -->
    <div v-else class="rounded-2xl border border-ink/10 bg-card p-3 md:p-4">
      <ul class="space-y-2.5 sm:hidden">
        <li v-for="o in orders" :key="o.id">
          <RouterLink :to="`/admin/order/${o.id}`" class="block rounded-xl bg-surface p-3.5 transition-colors hover:bg-ink/5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-mono text-xs font-bold text-primary">{{ o.order_code }}</p>
                <p class="truncate font-display text-base font-bold text-ink">{{ o.customer_name }}</p>
              </div>
              <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold" :class="badgeClass(o)">{{ statusLabel(o) }}</span>
            </div>
            <div class="mt-2 flex items-center justify-between gap-2 border-t border-ink/10 pt-2 text-xs text-muted">
              <span>{{ o.order_type === 'custom' ? 'Custom Brief' : `Keranjang (${o.items_count || 1} Item)` }} · {{ shortDate(o.created_at) }}</span>
              <span class="font-bold text-primary">Detail →</span>
            </div>
          </RouterLink>
        </li>
      </ul>

      <div class="hidden overflow-x-auto sm:block">
        <table class="w-full min-w-[680px] border-separate border-spacing-y-2 text-left">
          <thead>
            <tr class="eyebrow text-muted">
              <th scope="col" class="px-4 py-1.5">Kode &amp; Pemesan</th>
              <th scope="col" class="px-3 py-1.5">Tanggal · Deadline</th>
              <th scope="col" class="px-3 py-1.5">Tipe Order</th>
              <th scope="col" class="px-3 py-1.5">Status</th>
              <th scope="col" class="px-4 py-1.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in orders" :key="o.id" class="cursor-pointer rounded-xl bg-surface transition-colors hover:bg-ink/5" @click="router.push(`/admin/order/${o.id}`)">
              <td class="rounded-l-xl px-4 py-3.5">
                <p class="font-mono text-xs font-bold text-primary">{{ o.order_code }}</p>
                <p class="font-display text-base font-bold text-ink">{{ o.customer_name }}</p>
              </td>
              <td class="px-3 py-3.5 text-sm text-muted tabular">
                {{ shortDate(o.created_at) }} · {{ o.deadline_date ? `DL ${o.deadline_date}` : 'Fleksibel' }}
              </td>
              <td class="px-3 py-3.5 text-sm font-semibold text-ink">
                {{ o.order_type === 'custom' ? 'Custom Brief' : `Keranjang (${o.items_count || 1} Item)` }}
              </td>
              <td class="px-3 py-3.5">
                <span class="inline-block rounded-full px-3 py-1 text-xs font-bold" :class="badgeClass(o)">{{ statusLabel(o) }}</span>
              </td>
              <td class="rounded-r-xl px-4 py-3.5 text-right">
                <RouterLink :to="`/admin/order/${o.id}`" class="text-sm font-bold text-primary hover:underline" @click.stop>Detail →</RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal + Order Manual -->
    <dialog ref="dlg" aria-labelledby="manual-order-title" class="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden rounded-3xl border border-ink/10 bg-card p-0 text-ink" @cancel.prevent="closeManual" @close="modalOpen = false" @click.self="closeManual">
      <div class="flex max-h-[90dvh] flex-col">
        <div class="flex shrink-0 items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 id="manual-order-title" class="text-xl font-extrabold">Tambah Order Manual</h2>
          <button type="button" class="grid size-10 place-items-center rounded-full bg-surface" aria-label="Tutup" @click="closeManual">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
          </button>
        </div>
        <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="submitManual">
          <div class="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label for="m-name" class="block text-xs font-semibold text-muted">Nama Pemesan *</label>
                <input id="m-name" v-model="manual.customer_name" type="text" required class="input mt-1" />
              </div>
              <div>
                <label for="m-wa" class="block text-xs font-semibold text-muted">No. WhatsApp *</label>
                <input id="m-wa" v-model="manual.customer_whatsapp" type="tel" required class="input mt-1" placeholder="0812..." />
              </div>
            </div>

            <!-- Daftar Barang -->
            <div class="space-y-2.5 rounded-2xl border border-ink/10 bg-surface/60 p-3.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wide text-muted">Daftar Barang ({{ manual.items.length }} · {{ manualTotalQty }} pcs)</span>
                <button type="button" class="btn btn-outline !min-h-8 !rounded-lg !px-3 !text-xs" @click="addManualItem">+ Tambah Barang</button>
              </div>
              <div v-for="(it, idx) in manual.items" :key="idx" class="space-y-2 rounded-xl border border-ink/10 bg-card p-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-[11px] font-bold text-primary">Item #{{ idx + 1 }}</span>
                  <button v-if="manual.items.length > 1" type="button" class="min-h-9 rounded-lg bg-red-50 px-2.5 text-xs font-bold text-danger hover:bg-red-100" @click="removeManualItem(idx)">Hapus</button>
                </div>
                <div class="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label :for="`m-prod-${idx}`" class="block text-[11px] font-semibold text-muted">Pilih dari Katalog</label>
                    <select :id="`m-prod-${idx}`" v-model="it.product_id" class="input mt-1 !min-h-9 text-base md:text-xs" @change="onPickProduct(it)">
                      <option value="">Custom / Tulis Sendiri</option>
                      <option v-for="p in catalogProducts" :key="p.id" :value="p.id">{{ p.name }} ({{ formatRupiah(p.price_min) }})</option>
                    </select>
                  </div>
                  <div>
                    <label :for="`m-iname-${idx}`" class="block text-[11px] font-semibold text-muted">Nama Barang *</label>
                    <input :id="`m-iname-${idx}`" v-model="it.product_name" type="text" required class="input mt-1 !min-h-9 text-base md:text-xs" placeholder="Plakat Kayu / Ganci Akrilik" />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-[90px_140px_1fr]">
                  <div>
                    <label :for="`m-iqty-${idx}`" class="block text-[11px] font-semibold text-muted">Qty *</label>
                    <NumberInput :id="`m-iqty-${idx}`" v-model="it.quantity" min="1" class="input mt-1 !min-h-9 text-base tabular md:text-xs" />
                  </div>
                  <div>
                    <label :for="`m-iprice-${idx}`" class="block text-[11px] font-semibold text-muted">Harga Satuan (Rp)</label>
                    <NumberInput :id="`m-iprice-${idx}`" v-model="it.unit_price" min="0" class="input mt-1 !min-h-9 text-base tabular md:text-xs" placeholder="25.000" />
                  </div>
                  <div class="col-span-2 sm:col-span-1">
                    <label :for="`m-inote-${idx}`" class="block text-[11px] font-semibold text-muted">Catatan Item</label>
                    <input :id="`m-inote-${idx}`" v-model="it.notes" type="text" class="input mt-1 !min-h-9 text-base md:text-xs" placeholder="Ukuran / warna / finishing" />
                  </div>
                </div>
              </div>
              <div class="flex items-center justify-between pt-1 text-xs font-bold">
                <span class="text-muted">Subtotal Barang</span>
                <span class="font-display text-sm text-primary tabular">{{ formatRupiah(manualSubtotal) }}</span>
              </div>
            </div>

            <div>
              <label for="m-title" class="block text-xs font-semibold text-muted">Judul / Ringkasan Pesanan (opsional)</label>
              <input id="m-title" v-model="manual.title" type="text" class="input mt-1" placeholder="Otomatis dari daftar barang jika dikosongkan" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label for="m-tot" class="block text-xs font-semibold text-muted">Harga Final (Rp, opsional)</label>
                <NumberInput id="m-tot" v-model="manual.total_amount" min="0" class="input mt-1" :placeholder="manualSubtotal ? String(manualSubtotal) : 'Otomatis dari subtotal'" />
              </div>
              <div>
                <label for="m-dl" class="block text-xs font-semibold text-muted">Deadline</label>
                <input id="m-dl" v-model="manual.deadline_date" type="date" class="input mt-1" />
              </div>
            </div>
            <div>
              <label for="m-notes" class="block text-xs font-semibold text-muted">Catatan Order</label>
              <textarea id="m-notes" v-model="manual.notes" rows="2" class="input mt-1"></textarea>
            </div>
            <p v-if="manualErr" role="alert" class="text-xs font-semibold text-danger">{{ manualErr }}</p>
          </div>
          <div class="flex shrink-0 justify-end gap-2 border-t border-ink/10 bg-card px-5 py-3.5">
            <button type="button" class="btn btn-outline !min-h-10" @click="closeManual">Batal</button>
            <button type="submit" :disabled="savingManual" class="btn btn-primary !min-h-10">{{ savingManual ? 'Menyimpan…' : 'Simpan Order' }}</button>
          </div>
        </form>
      </div>
    </dialog>
  </div>
</template>
