<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import { orderRepository } from '@/repositories/orderRepository'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useOnline } from '@/composables/useOnline'
import { startSyncEngine } from '@/services/syncEngine'

const route = useRoute()
const online = useOnline()
const orderBadge = ref(0)
const catalogBadge = ref(0)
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
    void refreshBadges(false)
  },
)

onMounted(async () => {
  startSyncEngine()
  await refreshBadges(true)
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
      <header class="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-primary px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 text-white lg:hidden">
        <RouterLink to="/admin" class="flex items-center gap-2.5">
          <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest" class="h-8 w-auto" />
          <span class="font-display text-base font-bold leading-tight">Cynest Admin</span>
        </RouterLink>
        <div class="ml-auto flex items-center gap-2">
          <span v-if="!online" class="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">Offline</span>
          <RouterLink
            to="/admin/pengaturan"
            aria-label="Pengaturan"
            class="grid min-h-11 min-w-11 place-items-center rounded-xl transition-colors"
            :class="route.path.startsWith('/admin/pengaturan') ? 'bg-highlight text-ink' : 'bg-white/10 text-white hover:bg-white/20'"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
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
      <RouterLink
        to="/admin/konten"
        class="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors"
        :class="route.path.startsWith('/admin/konten') ? 'text-primary' : 'text-muted'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 20V9" />
        </svg>
        <span>Konten</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.nav-on { background: var(--brand-highlight); color: var(--ink); }
.nav-on:hover { background: var(--brand-highlight); }
.nav-on .badge-n { background: var(--brand-primary-deep); color: var(--brand-highlight); }
</style>
