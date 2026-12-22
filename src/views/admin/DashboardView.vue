<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { FinanceSummary, Order, Product } from '@shared/types'
import { useCatalog } from '@/composables/useCatalog'
import { formatRupiah as formatRp } from '@/lib/format'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import { orderRepository } from '@/repositories/orderRepository'
import { transactionRepository } from '@/repositories/transactionRepository'
import Skeleton from '@/components/ui/Skeleton.vue'

const { settings, categories } = useCatalog()
const products = ref<Product[]>([])
const orders = ref<Order[]>([])
const month = new Date().toISOString().slice(0, 7)
const summary = ref<FinanceSummary>({
  month,
  total_income: 0,
  total_expense: 0,
  net_profit: 0,
  margin_percent: 0,
  income_count: 0,
})
const loading = ref(true)
const fromCache = ref(false)

onMounted(async () => {
  try {
    const [catRes, ordRes, finRes] = await Promise.all([
      loadAdminCatalog(),
      orderRepository.list({ sort: 'newest' }).catch(() => [] as Order[]),
      transactionRepository.list(month).catch(() => null),
    ])
    products.value = catRes.products
    fromCache.value = catRes.fromCache
    orders.value = ordRes
    if (finRes) summary.value = finRes.summary
  } finally {
    loading.value = false
  }
})

const activeOrders = computed(() => orders.value.filter((o) => o.production_status !== 'selesai' && o.production_status !== 'batal'))
const unpaidTotal = computed(() =>
  orders.value
    .filter((o) => o.payment_status !== 'paid' && o.production_status !== 'batal')
    .reduce((s, o) => s + Math.max(0, (o.total_amount ?? o.estimated_min ?? 0) - o.paid_amount), 0),
)
const unpaidCount = computed(() => orders.value.filter((o) => o.payment_status !== 'paid' && o.production_status !== 'batal').length)
const activeProducts = computed(() => products.value.filter((p) => p.is_active).length)
const featuredCount = computed(() => products.value.filter((p) => p.is_featured).length)
const recentOrders = computed(() => orders.value.slice(0, 4))

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const now = new Date()
const monthName = MONTHS[now.getMonth()]
const monthShort = monthName.slice(0, 3)
const monthLabel = `${monthShort} ${now.getFullYear()}`
const todayLabel = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
const activeBreakdown = computed(() => {
  const n = (s: string) => orders.value.filter((o) => o.production_status === s).length
  return [`${n('baru')} baru`, `${n('desain_acc')} ACC`, `${n('produksi')} produksi`].join(' · ')
})
const incomeRatio = computed(() => {
  const max = Math.max(summary.value.total_income, summary.value.total_expense, 1)
  return `${Math.round((summary.value.total_income / max) * 100)}%`
})
const expenseRatio = computed(() => {
  const max = Math.max(summary.value.total_income, summary.value.total_expense, 1)
  return `${Math.round((summary.value.total_expense / max) * 100)}%`
})

function statusBadge(o: Order) {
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
function statusText(o: Order) {
  const m: Record<string, string> = { baru: 'Baru', desain_acc: 'ACC', produksi: 'Produksi', selesai: 'Selesai', batal: 'Batal' }
  const pay = o.payment_status === 'paid' ? ' · Lunas' : o.payment_status === 'dp' ? ' · DP' : ' · Belum Bayar'
  return `${m[o.production_status] ?? o.production_status}${pay}`
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-extrabold md:text-[26px]">Ringkasan Studio</h1>
        <p class="mt-0.5 text-[13px] text-muted">{{ todayLabel }} · {{ settings.address }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <RouterLink to="/admin/konten" class="eyebrow rounded-full bg-emerald-100 px-3.5 py-2 text-emerald-800">
          Status: {{ settings.operational_status }}
        </RouterLink>
        <RouterLink to="/admin/keuangan" class="btn btn-outline !min-h-10 !rounded-[10px] !border !border-ink/10 !text-xs !font-semibold">+ Catat Transaksi</RouterLink>
        <RouterLink to="/admin/katalog" class="btn btn-primary !min-h-10 !rounded-[10px] !text-xs">+ Tambah Karya</RouterLink>
      </div>
    </header>

    <p v-if="fromCache" class="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">Menampilkan data dari cache offline.</p>

    <div v-if="loading" class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Skeleton v-for="n in 4" :key="n" class="h-28" />
    </div>
    <div v-else class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <RouterLink to="/admin/order" class="rounded-[14px] border border-ink/[0.08] bg-card p-3.5 transition-colors hover:border-primary/40 sm:px-4 sm:py-3.5">
        <p class="text-[12px] text-muted sm:text-[13px]">Order Aktif</p>
        <p class="mt-1.5 font-display text-lg font-extrabold text-ink tabular break-words sm:text-2xl">{{ activeOrders.length }} Order</p>
        <p class="mt-1 text-[11px] font-bold text-primary sm:text-xs">{{ activeBreakdown }}</p>
      </RouterLink>
      <RouterLink to="/admin/order" class="rounded-[14px] border border-ink/[0.08] bg-card p-3.5 transition-colors hover:border-primary/40 sm:px-4 sm:py-3.5">
        <p class="text-[12px] text-muted sm:text-[13px]">Tagihan Belum Lunas</p>
        <p class="mt-1.5 font-display text-lg font-extrabold text-amber-700 tabular break-words sm:text-2xl">{{ formatRp(unpaidTotal) }}</p>
        <p class="mt-1 text-[11px] text-muted sm:text-xs">{{ unpaidCount }} order belum lunas / DP</p>
      </RouterLink>
      <RouterLink to="/admin/keuangan" class="rounded-[14px] border border-ink/[0.08] bg-card p-3.5 transition-colors hover:border-primary/40 sm:px-4 sm:py-3.5">
        <p class="text-[12px] text-muted sm:text-[13px]">Omzet {{ monthLabel }}</p>
        <p class="mt-1.5 font-display text-lg font-extrabold text-primary tabular break-words sm:text-2xl">{{ formatRp(summary.total_income) }}</p>
        <p class="mt-1 text-[11px] font-bold text-primary sm:text-xs">{{ summary.income_count }} pembayaran masuk</p>
      </RouterLink>
      <RouterLink to="/admin/keuangan" class="rounded-[14px] bg-primary p-3.5 text-white sm:px-4 sm:py-3.5">
        <p class="text-[12px] text-white/80 sm:text-[13px]">Laba Bersih {{ monthShort }}</p>
        <p class="mt-1.5 font-display text-lg font-extrabold tabular break-words sm:text-2xl">{{ formatRp(summary.net_profit) }}</p>
        <p class="mt-1 text-[11px] font-bold text-highlight sm:text-xs">Margin bersih {{ summary.margin_percent }}%</p>
      </RouterLink>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1.25fr_0.95fr]">
      <!-- Order Perlu Tindakan -->
      <section class="rounded-2xl border border-ink/[0.08] bg-card p-5">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-extrabold">Order Perlu Tindakan</h2>
          <RouterLink to="/admin/order" class="text-xs font-bold text-primary hover:underline">Lihat Semua →</RouterLink>
        </div>
        <p v-if="!recentOrders.length" class="mt-4 rounded-xl bg-surface p-5 text-center text-sm text-muted">Belum ada order masuk.</p>
        <ul v-else class="mt-4 space-y-3">
          <li v-for="o in recentOrders" :key="o.id">
            <RouterLink :to="`/admin/order/${o.id}`" class="flex flex-col gap-2 rounded-xl bg-surface px-4 py-3.5 transition-colors hover:bg-ink/5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div class="min-w-0">
                <p class="truncate text-sm font-bold">{{ o.order_code }} · {{ o.customer_name }}</p>
                <p class="truncate text-xs text-muted">{{ o.title }}</p>
              </div>
              <span class="shrink-0 self-start rounded-full px-2.5 py-1 text-xs font-bold sm:self-auto" :class="statusBadge(o)">{{ statusText(o) }}</span>
            </RouterLink>
          </li>
        </ul>
      </section>

      <!-- Arus Kas & Status Web Publik -->
      <div class="space-y-5">
        <section class="rounded-2xl border border-ink/[0.08] bg-card p-5">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold">Arus Kas {{ monthName }}</h2>
            <RouterLink to="/admin/keuangan" class="text-xs font-bold text-primary hover:underline">Buka Buku Kas →</RouterLink>
          </div>
          <div class="mt-4 space-y-3">
            <div>
              <p class="text-xs text-muted">Pemasukan Order (DP &amp; Lunas)</p>
              <p class="font-display text-lg font-extrabold text-primary tabular">+ {{ formatRp(summary.total_income) }}</p>
              <div class="mt-1 h-2 overflow-hidden rounded-full bg-surface"><div class="h-full rounded-full bg-accent" :style="{ width: incomeRatio }"></div></div>
            </div>
            <div>
              <p class="text-xs text-muted">Pengeluaran Bahan &amp; Ops</p>
              <p class="font-display text-lg font-extrabold text-danger tabular">- {{ formatRp(summary.total_expense) }}</p>
              <div class="mt-1 h-2 overflow-hidden rounded-full bg-surface"><div class="h-full rounded-full bg-red-400" :style="{ width: expenseRatio }"></div></div>
            </div>
          </div>
        </section>

        <section class="rounded-2xl border border-ink/[0.08] bg-card p-5">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold">Status Web Publik</h2>
            <span class="eyebrow rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">{{ settings.operational_status }}</span>
          </div>
          <ul class="mt-3 space-y-1 text-xs text-muted">
            <li>• {{ categories.length }} Kategori Bento · {{ activeProducts }} Karya Tayang</li>
            <li>• {{ featuredCount }} Karya Unggulan di Beranda</li>
            <li>• Tema Aktif: {{ settings.active_palette === 'palette-1' ? 'Palet 01 (Deep Pine & Lime)' : 'Palet 02 (Mint Fresh)' }}</li>
          </ul>
          <RouterLink to="/admin/konten" class="btn mt-4 w-full !min-h-10 !rounded-xl bg-surface !text-xs text-primary">Kelola Konten Web →</RouterLink>
        </section>
      </div>
    </div>
  </div>
</template>
