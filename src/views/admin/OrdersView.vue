<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { Order } from '@shared/types'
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

const modalOpen = ref(false)
const dlg = ref<HTMLDialogElement>()
const savingManual = ref(false)
const manualErr = ref('')
const manual = ref({
  customer_name: '',
  customer_whatsapp: '',
  title: '',
  order_type: 'custom' as 'catalog' | 'custom',
  quantity: 1,
  total_amount: '' as string | number,
  deadline_date: '',
  notes: '',
})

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

onMounted(load)

function setQuickFilter(st: string, pay = '') {
  statusFilter.value = st
  paymentFilter.value = pay
  load()
}

function openManual() {
  manualErr.value = ''
  modalOpen.value = true
  dlg.value?.showModal()
}

function closeManual() {
  modalOpen.value = false
  dlg.value?.close()
}

async function submitManual() {
  manualErr.value = ''
  if (!manual.value.customer_name.trim() || !manual.value.customer_whatsapp.trim() || !manual.value.title.trim()) {
    manualErr.value = 'Nama pemesan, No. WA, dan judul pesanan wajib diisi.'
    return
  }
  savingManual.value = true
  try {
    const created = await orderRepository.create({
      customer_name: manual.value.customer_name.trim(),
      customer_whatsapp: manual.value.customer_whatsapp.trim(),
      title: manual.value.title.trim(),
      order_type: manual.value.order_type,
      quantity: Number(manual.value.quantity) || 1,
      total_amount: manual.value.total_amount !== '' ? Number(manual.value.total_amount) : null,
      deadline_date: manual.value.deadline_date || null,
      notes: manual.value.notes.trim(),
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
  if (o.production_status === 'baru') return 'bg-sky-100 text-sky-800'
  if (o.production_status === 'desain_acc') return 'bg-amber-100 text-amber-800'
  if (o.production_status === 'produksi') return 'bg-emerald-100 text-emerald-800'
  if (o.production_status === 'selesai') return 'bg-primary/10 text-primary'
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
  const pay = o.payment_status === 'paid' ? ' · Lunas' : o.payment_status === 'dp' ? ' · DP' : ''
  return `${map[o.production_status] ?? o.production_status}${pay}`
}

const shortDate = (iso: string | null) => (iso ? iso.slice(0, 10) : '—')
const activeQuick = computed(() => `${statusFilter.value}|${paymentFilter.value}`)
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Daftar Order</h1>
        <p class="mt-0.5 text-sm text-muted">{{ orders.length }} order tercatat · Ketuk baris order untuk melihat rincian &amp; kelola pembayaran</p>
      </div>
      <button type="button" class="btn btn-primary !rounded-xl" @click="openManual">+ Order Manual</button>
    </header>

    <!-- Toolbar Filter & Urutkan (Order By) -->
    <search class="rounded-2xl border border-ink/10 bg-card p-4">
      <form class="flex flex-wrap items-center justify-between gap-2.5" @submit.prevent="load">
        <div class="flex flex-1 flex-wrap items-center gap-2">
          <label class="sr-only" for="ord-search">Cari order</label>
          <input id="ord-search" v-model="q" type="search" class="input !min-h-10 w-full !rounded-xl !bg-surface sm:w-56" placeholder="Cari nama atau kode…" @input="load" />
          <label class="sr-only" for="ord-from">Dari tanggal</label>
          <input id="ord-from" v-model="dateFrom" type="date" aria-label="Dari tanggal" class="input !min-h-10 w-auto !rounded-xl !bg-surface !text-xs" @change="load" />
          <label class="sr-only" for="ord-to">Sampai tanggal</label>
          <input id="ord-to" v-model="dateTo" type="date" aria-label="Sampai tanggal" class="input !min-h-10 w-auto !rounded-xl !bg-surface !text-xs" @change="load" />
        </div>
        <div class="flex items-center gap-2">
          <label for="ord-sort" class="text-xs font-semibold text-muted">Urutkan:</label>
          <select id="ord-sort" v-model="sort" class="input !min-h-10 w-auto !rounded-xl !bg-surface !text-xs font-bold text-primary" @change="load">
            <option value="newest">Tanggal Terbaru</option>
            <option value="oldest">Tanggal Terlama</option>
            <option value="deadline">Deadline Terdekat</option>
          </select>
        </div>
      </form>

      <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter status order">
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === '|'" @click="setQuickFilter('', '')">Semua</button>
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === 'baru|'" @click="setQuickFilter('baru', '')">Baru</button>
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === 'desain_acc|'" @click="setQuickFilter('desain_acc', '')">ACC Desain</button>
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === 'produksi|'" @click="setQuickFilter('produksi', '')">Produksi</button>
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === 'selesai|'" @click="setQuickFilter('selesai', '')">Selesai</button>
        <button type="button" class="chip !min-h-9 !text-xs" :aria-pressed="activeQuick === '|unpaid_or_dp'" @click="setQuickFilter('', 'unpaid_or_dp')">Belum Lunas</button>
      </div>
    </search>

    <div v-if="loading" class="space-y-3"><Skeleton v-for="n in 4" :key="n" class="h-16" /></div>
    <EmptyState v-else-if="err" title="Gagal memuat order" :text="err"><button type="button" class="btn btn-primary" @click="load">Coba lagi</button></EmptyState>
    <EmptyState v-else-if="!orders.length" title="Belum ada order" text="Order dari web publik atau order manual akan tampil di sini." />

    <!-- Tabel Daftar Order Minimalis -->
    <div v-else class="overflow-x-auto rounded-2xl border border-ink/10 bg-card p-3 md:p-4">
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

    <!-- Modal + Order Manual -->
    <dialog ref="dlg" aria-labelledby="manual-order-title" class="m-auto w-full max-w-lg rounded-3xl border border-ink/10 bg-card p-6 text-ink" @close="closeManual">
      <div class="flex items-center justify-between border-b border-ink/10 pb-3">
        <h2 id="manual-order-title" class="text-xl font-extrabold">Tambah Order Manual</h2>
        <button type="button" class="grid size-10 place-items-center rounded-full bg-surface" aria-label="Tutup" @click="closeManual">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
        </button>
      </div>
      <form class="mt-4 space-y-3" @submit.prevent="submitManual">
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
        <div>
          <label for="m-title" class="block text-xs font-semibold text-muted">Judul / Ringkasan Pesanan *</label>
          <input id="m-title" v-model="manual.title" type="text" required class="input mt-1" placeholder="Plakat Wisuda 35 pcs" />
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label for="m-qty" class="block text-xs font-semibold text-muted">Qty</label>
            <input id="m-qty" v-model.number="manual.quantity" type="number" min="1" class="input mt-1" />
          </div>
          <div>
            <label for="m-tot" class="block text-xs font-semibold text-muted">Harga Final (Rp)</label>
            <input id="m-tot" v-model="manual.total_amount" type="number" min="0" class="input mt-1" placeholder="250000" />
          </div>
          <div>
            <label for="m-dl" class="block text-xs font-semibold text-muted">Deadline</label>
            <input id="m-dl" v-model="manual.deadline_date" type="date" class="input mt-1" />
          </div>
        </div>
        <div>
          <label for="m-notes" class="block text-xs font-semibold text-muted">Catatan</label>
          <textarea id="m-notes" v-model="manual.notes" rows="2" class="input mt-1"></textarea>
        </div>
        <p v-if="manualErr" role="alert" class="text-xs font-semibold text-danger">{{ manualErr }}</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn btn-outline !min-h-10" @click="closeManual">Batal</button>
          <button type="submit" :disabled="savingManual" class="btn btn-primary !min-h-10">{{ savingManual ? 'Menyimpan…' : 'Simpan Order' }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>
