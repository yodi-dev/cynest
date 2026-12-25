<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import { orderRepository } from '@/repositories/orderRepository'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useCatalog } from '@/composables/useCatalog'
import { useOnline } from '@/composables/useOnline'
import { startSyncEngine } from '@/services/syncEngine'

const route = useRoute()
const online = useOnline()
const { settings } = useCatalog()

const opBadgeClass = computed(() => {
  if (settings.value.operational_status === 'FULL SLOT') return 'bg-amber-100 text-amber-900'
  if (settings.value.operational_status === 'TUTUP') return 'bg-red-100 text-red-800'
  return 'bg-highlight text-ink'
})
const opDotClass = computed(() => {
  if (settings.value.operational_status === 'FULL SLOT') return 'bg-amber-500'
  if (settings.value.operational_status === 'TUTUP') return 'bg-red-500'
  return 'bg-emerald-600'
})
const orderBadge = ref(0)
const catalogBadge = ref(0)
const moreOpen = ref(false)
let lastBadgeRefresh = 0
const nav = computed(() => [
  { to: '/admin', label: 'Ringkasan', exact: true, badge: 0, dividerBefore: false },
  { to: '/admin/order', label: 'Order', badge: orderBadge.value, dividerBefore: false },
  { to: '/admin/katalog', label: 'Katalog', badge: catalogBadge.value, dividerBefore: false },
  { to: '/admin/keuangan', label: 'Keuangan', badge: 0, dividerBefore: false },
  { to: '/admin/konten', label: 'Konten Web', badge: 0, dividerBefore: false },
  { to: '/admin/kalkulator', label: 'Kalkulator', badge: 0, dividerBefore: true },
  { to: '/admin/pengaturan', label: 'Pengaturan', badge: 0, dividerBefore: false },
])

const isMoreActive = computed(
  () =>
    moreOpen.value ||
    route.path.startsWith('/admin/konten') ||
    route.path.startsWith('/admin/kalkulator') ||
    route.path.startsWith('/admin/pengaturan'),
)

const moreItems = [
  {
    to: '/admin/konten',
    label: 'Konten Web',
    desc: 'Status buka, headline & foto workshop',
  },
  {
    to: '/admin/kalkulator',
    label: 'Kalkulator Harga',
    desc: 'HPP, margin, pembulatan & master bahan',
  },
  {
    to: '/admin/pengaturan',
    label: 'Pengaturan Studio',
    desc: 'Profil, WA, rekening, tema & sandi',
  },
] as const

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && moreOpen.value) moreOpen.value = false
}

async function refreshBadges(force = false) {
  const now = Date.now()
  if (!force && now - lastBadgeRefresh < 5000) return
  lastBadgeRefresh = now
  try {
    const [orders, cat] = await Promise.all([orderRepository.list({ sort: 'newest' }).catch(() => []), loadAdminCatalog()])
    orderBadge.value = orders.filter((o) => o.production_status !== 'selesai' && o.production_status !== 'batal').length
    catalogBadge.value = cat.products.filter((p) => p.is_active).length
  } catch {
    /* badge opsional */
  }
}

watch(
  () => route.fullPath,
  () => {
    moreOpen.value = false
    void refreshBadges(false)
  },
)

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  startSyncEngine()
  await refreshBadges(true)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="flex min-h-dvh bg-surface">
    <ConfirmDialog />
    <aside class="hidden w-[220px] shrink-0 flex-col bg-primary px-4 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
      <div class="flex items-center gap-2.5">
        <img src="/brand/cynest-logo-lime-white.svg" alt="" class="h-11 w-auto" />
        <div><p class="font-display text-base font-bold leading-tight">CYNEST</p><p class="text-xs text-white/70">Studio Admin</p></div>
      </div>
      <nav class="mt-6 flex flex-col gap-1.5" aria-label="Dashboard">
        <template v-for="i in nav" :key="i.to">
          <div v-if="i.dividerBefore" class="my-2 border-t border-white/15" aria-hidden="true"></div>
          <RouterLink :to="i.to" :exact-active-class="i.exact ? 'nav-on' : ''" :active-class="i.exact ? '' : 'nav-on'" class="flex min-h-11 items-center justify-between rounded-xl px-3.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10">
            {{ i.label }}
            <span v-if="i.badge" class="badge-n rounded-full bg-primary-deep px-2 py-0.5 text-[11px] font-bold text-highlight">{{ i.badge }}</span>
          </RouterLink>
        </template>
      </nav>
    </aside>

    <div class="min-w-0 flex-1">
      <header class="sticky top-0 z-20 flex min-h-[56px] items-center gap-3 border-b border-white/10 bg-primary px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 text-white lg:hidden">
        <RouterLink to="/admin" class="flex items-center gap-2.5">
          <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest" class="h-8 w-auto" />
          <span class="font-display text-base font-bold leading-tight">Cynest Admin</span>
        </RouterLink>
        <div class="ml-auto flex shrink-0 items-center gap-2">
          <span v-if="!online" class="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold text-amber-900">Offline</span>
          <RouterLink
            to="/admin/konten"
            :aria-label="`Status studio: ${settings.operational_status}. Ketuk untuk ubah.`"
            class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wide transition-opacity hover:opacity-90"
            :class="opBadgeClass"
          >
            <span class="size-1.5 rounded-full" :class="opDotClass" aria-hidden="true"></span>
            {{ settings.operational_status }}
          </RouterLink>
        </div>
      </header>
      <Transition name="ui-fade">
        <div v-if="!online" role="status" class="hidden bg-amber-100 px-6 py-2 text-sm font-semibold text-amber-900 lg:block">Offline — data dari cache. Perubahan produk disimpan lokal dan dikirim saat online.</div>
      </Transition>
      <main class="mx-auto max-w-[1280px] pt-5 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:px-7 md:pt-6 lg:pb-6"><RouterView /></main>
    </div>

    <nav aria-label="Navigasi bawah" class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink/10 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur select-none lg:hidden">
      <RouterLink
        to="/admin"
        class="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="route.path === '/admin' ? 'text-primary' : 'text-muted'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
        <span>Ringkasan</span>
      </RouterLink>
      <RouterLink
        to="/admin/order"
        class="relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="route.path.startsWith('/admin/order') ? 'text-primary' : 'text-muted'"
      >
        <span class="relative inline-flex">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 12h6M9 16h4" />
          </svg>
          <span v-if="orderBadge > 0" class="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-bold leading-4 text-highlight tabular">
            {{ orderBadge > 99 ? '99+' : orderBadge }}
          </span>
        </span>
        <span>Order</span>
      </RouterLink>
      <RouterLink
        to="/admin/katalog"
        class="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="route.path.startsWith('/admin/katalog') ? 'text-primary' : 'text-muted'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
        </svg>
        <span>Katalog</span>
      </RouterLink>
      <RouterLink
        to="/admin/keuangan"
        class="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="route.path.startsWith('/admin/keuangan') ? 'text-primary' : 'text-muted'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" />
        </svg>
        <span>Keuangan</span>
      </RouterLink>
      <button
        type="button"
        class="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="isMoreActive ? 'text-primary' : 'text-muted'"
        :aria-expanded="moreOpen"
        aria-controls="mobile-more-menu"
        @click="moreOpen = !moreOpen"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
        <span>Lainnya</span>
      </button>
    </nav>

    <!-- Bottom Sheet Menu Lainnya (mobile & tablet portrait) -->
    <Transition name="ui-fade">
      <div
        v-if="moreOpen"
        class="fixed inset-0 z-40 bg-ink/45 backdrop-blur-[1px] lg:hidden"
        aria-hidden="true"
        @click="moreOpen = false"
      ></div>
    </Transition>
    <Transition name="ui-slide-up">
      <div
        v-if="moreOpen"
        id="mobile-more-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu lainnya"
        class="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-ink/10 bg-card px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl lg:hidden"
      >
        <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" aria-hidden="true"></div>
        <div class="flex items-center justify-between px-1 pb-2.5">
          <p class="font-display text-base font-extrabold text-ink">Menu Lainnya</p>
          <button
            type="button"
            class="grid size-9 place-items-center rounded-full bg-surface text-ink"
            aria-label="Tutup menu"
            @click="moreOpen = false"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2L12 12M12 2L2 12"/></svg>
          </button>
        </div>
        <ul class="space-y-2">
          <li v-for="item in moreItems" :key="item.to">
            <RouterLink
              :to="item.to"
              class="flex min-h-[60px] items-center gap-3.5 rounded-2xl border px-3.5 py-2.5 transition-colors"
              :class="route.path.startsWith(item.to) ? 'border-primary bg-primary/10 text-primary' : 'border-ink/10 bg-surface text-ink hover:bg-ink/5'"
              @click="moreOpen = false"
            >
              <span
                class="grid size-10 shrink-0 place-items-center rounded-xl"
                :class="route.path.startsWith(item.to) ? 'bg-primary text-highlight' : 'bg-card text-primary'"
              >
                <svg v-if="item.to === '/admin/konten'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 20V9" />
                </svg>
                <svg v-else-if="item.to === '/admin/kalkulator'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="2" width="16" height="20" rx="2" /><line x1="8" y1="6" x2="16" y2="6" />
                  <line x1="8" y1="11" x2="8.01" y2="11" /><line x1="12" y1="11" x2="12.01" y2="11" /><line x1="16" y1="11" x2="16.01" y2="11" />
                  <line x1="8" y1="15" x2="8.01" y2="15" /><line x1="12" y1="15" x2="12.01" y2="15" /><line x1="16" y1="15" x2="16.01" y2="15" />
                  <line x1="8" y1="19" x2="12" y2="19" /><line x1="16" y1="19" x2="16.01" y2="19" />
                </svg>
                <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-extrabold leading-tight">{{ item.label }}</span>
                <span class="block truncate text-xs text-muted">{{ item.desc }}</span>
              </span>
              <span class="shrink-0 text-sm font-bold text-muted" aria-hidden="true">›</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.nav-on { background: var(--brand-highlight); color: var(--ink); }
.nav-on:hover { background: var(--brand-highlight); }
.nav-on .badge-n { background: var(--brand-primary-deep); color: var(--brand-highlight); }
</style>
