<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { confirmDialog } from '@/composables/useConfirm'
import { usePaymentMethods } from '@/composables/usePaymentMethods'
import type { FinanceSummary, Transaction } from '@shared/types'
import { formatRupiah as formatRp } from '@/lib/format'
import { closeDialog, openDialog } from '@/lib/motion'
import { transactionRepository } from '@/repositories/transactionRepository'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'

const month = ref(new Date().toISOString().slice(0, 7))
const typeFilter = ref<'' | 'income' | 'expense'>('')
const summary = ref<FinanceSummary>({
  month: month.value,
  total_income: 0,
  total_expense: 0,
  net_profit: 0,
  margin_percent: 0,
  income_count: 0,
})
const rows = ref<Transaction[]>([])
const loading = ref(true)
const err = ref('')

const txDlg = ref<HTMLDialogElement>()
const txType = ref<'income' | 'expense'>('expense')
const txAmount = ref<number | ''>('')
const txCategory = ref('Belanja Bahan')
const txMethod = ref('')
const { active: activeMethods } = usePaymentMethods()
watch(activeMethods, (list) => { if (!list.some((m) => m.name === txMethod.value)) txMethod.value = list[0]?.name ?? '' }, { immediate: true })
const txDate = ref(new Date().toISOString().slice(0, 10))
const txDesc = ref('')
const txErr = ref('')
const savingTx = ref(false)
const exporting = ref<'csv' | 'json' | null>(null)

const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const monthLabel = computed(() => {
  const [y, m] = month.value.split('-').map(Number)
  if (!y || !m) return month.value
  return `${MONTHS_ID[m - 1] ?? ''} ${y}`
})

function shiftMonth(delta: number) {
  const [y, m] = month.value.split('-').map(Number)
  if (!y || !m) return
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  month.value = d.toISOString().slice(0, 7)
  load()
}

async function exportFile(format: 'csv' | 'json') {
  if (exporting.value) return
  exporting.value = format
  err.value = ''
  try {
    const res = await fetch(transactionRepository.exportUrl(month.value, format), { credentials: 'same-origin' })
    if (!res.ok) throw new Error(`Gagal export (${res.status})`)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cynest-keuangan-${month.value}.${format}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal mengekspor data'
  } finally {
    exporting.value = null
  }
}

async function load() {
  loading.value = true
  err.value = ''
  try {
    const res = await transactionRepository.list(month.value, typeFilter.value || undefined)
    summary.value = res.summary
    rows.value = res.transactions
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal memuat buku kas'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function openModal(kind: 'income' | 'expense' = 'expense') {
  txType.value = kind
  txCategory.value = kind === 'income' ? 'Pemasukan Lain' : 'Belanja Bahan'
  txAmount.value = ''
  txDesc.value = ''
  txErr.value = ''
  openDialog(txDlg.value)
}

function closeTxModal() {
  void closeDialog(txDlg.value)
}

async function submitTx() {
  txErr.value = ''
  if (!txAmount.value || Number(txAmount.value) < 1) {
    txErr.value = 'Nominal wajib diisi lebih dari 0.'
    return
  }
  savingTx.value = true
  try {
    await transactionRepository.create({
      type: txType.value,
      amount: Number(txAmount.value),
      category: txCategory.value.trim() || 'Operasional',
      payment_method: txMethod.value,
      transaction_date: txDate.value,
      description: txDesc.value.trim(),
    })
    await closeDialog(txDlg.value)
    await load()
  } catch (e) {
    txErr.value = e instanceof Error ? e.message : 'Gagal menyimpan transaksi'
  } finally {
    savingTx.value = false
  }
}

async function removeTx(t: Transaction) {
  if (
    !(await confirmDialog({
      title: 'Hapus transaksi ini?',
      message: `${t.description || t.category} (${formatRp(t.amount)}) akan dihapus dari buku kas.`,
      confirmText: 'Hapus',
      danger: true,
    }))
  ) {
    return
  }
  try {
    await transactionRepository.remove(t.id)
    await load()
  } catch (e) {
    err.value = e instanceof Error ? e.message : 'Gagal menghapus transaksi'
  }
}
</script>

<template>
  <div class="space-y-5">
    <header class="space-y-3 border-b border-ink/10 pb-4 md:flex md:items-center md:justify-between md:gap-4 md:space-y-0">
      <div>
        <h1 class="text-2xl font-extrabold md:text-3xl">Keuangan Studio</h1>
        <p class="mt-0.5 text-xs text-muted sm:text-sm">Arus kas, omzet &amp; estimasi laba bersih studio</p>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button type="button" class="btn btn-primary w-full !min-h-10 !rounded-xl !px-4 !text-xs sm:order-last sm:w-auto" @click="openModal('expense')">+ Catat Transaksi</button>
        <div class="grid grid-cols-2 gap-2 sm:flex">
          <button type="button" :disabled="exporting !== null" class="btn btn-outline w-full !min-h-10 !rounded-xl !px-4 !text-xs sm:w-auto" @click="exportFile('csv')">
            {{ exporting === 'csv' ? 'Mengunduh…' : 'Export CSV' }}
          </button>
          <button type="button" :disabled="exporting !== null" class="btn btn-outline w-full !min-h-10 !rounded-xl !px-4 !text-xs sm:w-auto" @click="exportFile('json')">
            {{ exporting === 'json' ? 'Mengunduh…' : 'Export JSON' }}
          </button>
        </div>
      </div>
    </header>

    <!-- Kontrol Periode (di bawah header, rata kanan) -->
    <div class="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
      <span class="text-xs font-semibold text-muted">Periode laporan:</span>
      <div class="flex w-full items-center justify-between rounded-xl border border-ink/10 bg-card p-0.5 sm:inline-flex sm:w-auto">
        <button type="button" class="grid min-h-10 min-w-10 place-items-center rounded-lg text-base font-bold text-ink hover:bg-surface sm:min-h-9 sm:min-w-9" aria-label="Bulan sebelumnya" @click="shiftMonth(-1)">‹</button>
        <span class="min-w-[132px] px-2 text-center text-xs font-bold text-ink">{{ monthLabel }}</span>
        <button type="button" class="grid min-h-10 min-w-10 place-items-center rounded-lg text-base font-bold text-ink hover:bg-surface sm:min-h-9 sm:min-w-9" aria-label="Bulan berikutnya" @click="shiftMonth(1)">›</button>
      </div>
    </div>

    <!-- 3 KPI Cards -->
    <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      <div class="rounded-2xl border border-ink/10 bg-card p-4 md:p-5">
        <p class="text-xs font-semibold text-muted">Pemasukan (DP &amp; Lunas)</p>
        <p class="mt-2 font-display text-lg font-extrabold text-primary tabular break-words sm:text-2xl md:text-3xl">{{ formatRp(summary.total_income) }}</p>
        <p class="mt-1 text-[11px] text-muted sm:text-xs">{{ summary.income_count }} transaksi masuk</p>
      </div>
      <div class="rounded-2xl border border-ink/10 bg-card p-4 md:p-5">
        <p class="text-xs font-semibold text-muted">Pengeluaran Bahan &amp; Ops</p>
        <p class="mt-2 font-display text-lg font-extrabold text-danger tabular break-words sm:text-2xl md:text-3xl">{{ formatRp(summary.total_expense) }}</p>
        <p class="mt-1 text-[11px] text-muted sm:text-xs">Akrilik, MDF, ring &amp; kemasan</p>
      </div>
      <div class="col-span-2 order-first rounded-2xl bg-primary p-4 text-white md:col-span-1 md:order-last md:p-5">
        <p class="text-xs font-semibold text-white/80">Laba Bersih</p>
        <p class="mt-1.5 font-display text-2xl font-extrabold tabular break-words md:mt-2 md:text-3xl">{{ formatRp(summary.net_profit) }}</p>
        <p class="mt-1 text-xs font-bold text-highlight">Margin bersih {{ summary.margin_percent }}%</p>
      </div>
    </div>

    <!-- Buku Kas -->
    <section class="rounded-2xl border border-ink/10 bg-card p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-lg font-extrabold">Buku Kas &amp; Riwayat Transaksi</h2>
        <div class="flex max-w-full flex-nowrap gap-2 overflow-x-auto scrollbar-none pb-0.5" role="group" aria-label="Filter transaksi">
          <button type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="typeFilter === ''" @click="typeFilter = ''; load()">Semua</button>
          <button type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="typeFilter === 'income'" @click="typeFilter = 'income'; load()">Pemasukan</button>
          <button type="button" class="chip shrink-0 !min-h-10 !text-xs" :aria-pressed="typeFilter === 'expense'" @click="typeFilter = 'expense'; load()">Pengeluaran</button>
        </div>
      </div>

      <div v-if="loading" class="mt-4 space-y-2.5"><Skeleton v-for="n in 4" :key="n" class="h-14" /></div>
      <EmptyState v-else-if="err" title="Gagal memuat transaksi" :text="err"><button type="button" class="btn btn-primary" @click="load">Coba lagi</button></EmptyState>
      <EmptyState v-else-if="!rows.length" title="Belum ada transaksi di bulan ini" text="Catat pembayaran order atau belanja bahan studio." />

      <ul v-else class="mt-4 space-y-2.5">
        <li v-for="t in rows" :key="t.id" class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
          <div class="min-w-0">
            <p class="eyebrow" :class="t.type === 'income' ? 'text-primary' : 'text-danger'">
              {{ t.type === 'income' ? 'Pemasukan' : 'Pengeluaran' }} · {{ t.transaction_date }} · {{ t.category }}
            </p>
            <p class="mt-0.5 text-sm font-bold text-ink">
              {{ t.description || t.category }} <span class="font-normal text-muted">· {{ t.payment_method }}</span>
              <RouterLink v-if="t.order_id" :to="`/admin/order/${t.order_id}`" class="ml-2 whitespace-nowrap text-xs font-bold text-primary hover:underline">Lihat Order →</RouterLink>
            </p>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-display text-base font-extrabold tabular" :class="t.type === 'income' ? 'text-primary' : 'text-danger'">
              {{ t.type === 'income' ? '+' : '-' }} {{ formatRp(t.amount) }}
            </span>
            <button type="button" class="min-h-10 rounded-xl bg-red-100 px-3.5 text-xs font-bold text-red-700 hover:bg-red-200 sm:min-h-9" @click="removeTx(t)">Hapus</button>
          </div>
        </li>
      </ul>
    </section>

    <!-- Modal Catat Transaksi (ADM-05B) -->
    <dialog ref="txDlg" aria-labelledby="tx-modal-title" class="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-ink/10 bg-card p-0 text-ink" @cancel.prevent="closeTxModal" @click.self="closeTxModal">
      <div class="p-6">
        <div class="flex items-center justify-between border-b border-ink/10 pb-3">
        <h2 id="tx-modal-title" class="text-xl font-extrabold">Catat Transaksi Studio</h2>
        <button type="button" class="grid size-10 place-items-center rounded-full bg-surface" aria-label="Tutup" @click="closeTxModal">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
        </button>
      </div>
      <form class="mt-4 space-y-3" @submit.prevent="submitTx">
        <div class="grid grid-cols-2 gap-2 rounded-xl bg-surface p-1">
          <button
            type="button"
            class="min-h-10 rounded-lg text-xs font-bold"
            :class="txType === 'income' ? 'bg-primary text-highlight' : 'text-ink'"
            @click="txType = 'income'; txCategory = 'Pemasukan Lain'"
          >
            Pemasukan
          </button>
          <button
            type="button"
            class="min-h-10 rounded-lg text-xs font-bold"
            :class="txType === 'expense' ? 'bg-primary text-highlight' : 'text-ink'"
            @click="txType = 'expense'; txCategory = 'Belanja Bahan'"
          >
            Pengeluaran
          </button>
        </div>
        <div>
          <label for="tx-amt" class="block text-xs font-semibold text-muted">Nominal (Rp) *</label>
          <NumberInput id="tx-amt" v-model="txAmount" min="1" required class="input mt-1 font-bold tabular" placeholder="150000" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="tx-cat" class="block text-xs font-semibold text-muted">Kategori *</label>
            <input id="tx-cat" v-model="txCategory" type="text" required class="input mt-1" />
          </div>
          <div>
            <label for="tx-method" class="block text-xs font-semibold text-muted">Metode</label>
            <select id="tx-method" v-model="txMethod" class="input mt-1">
              <option v-for="m in activeMethods" :key="m.id">{{ m.name }}</option>
            </select>
          </div>
        </div>
        <div>
          <label for="tx-date" class="block text-xs font-semibold text-muted">Tanggal</label>
          <input id="tx-date" v-model="txDate" type="date" required class="input mt-1" />
        </div>
        <div>
          <label for="tx-desc" class="block text-xs font-semibold text-muted">Catatan Transaksi</label>
          <input id="tx-desc" v-model="txDesc" type="text" class="input mt-1" placeholder="Belanja lembaran akrilik 3mm" />
        </div>
        <p v-if="txErr" role="alert" class="text-xs font-semibold text-danger">{{ txErr }}</p>
        <button type="submit" :disabled="savingTx" class="btn btn-primary w-full !min-h-11 !rounded-xl">
          {{ savingTx ? 'Menyimpan…' : 'Simpan ke Buku Kas →' }}
        </button>
      </form>
      </div>
    </dialog>
  </div>
</template>
