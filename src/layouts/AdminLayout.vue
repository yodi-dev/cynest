<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { loadAdminCatalog } from '@/repositories/adminCatalogRepository'
import { orderRepository } from '@/repositories/orderRepository'
import { RouterLink, RouterView } from 'vue-router'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useOnline } from '@/composables/useOnline'
import { startSyncEngine } from '@/services/syncEngine'

const online = useOnline()
const drawer = ref(false)
const orderBadge = ref(0)
const catalogBadge = ref(0)
const nav = computed(() => [
  { to: '/admin', label: 'Ringkasan', exact: true, badge: 0 },
  { to: '/admin/order', label: 'Order', badge: orderBadge.value },
  { to: '/admin/katalog', label: 'Katalog', badge: catalogBadge.value },
  { to: '/admin/keuangan', label: 'Keuangan', badge: 0 },
  { to: '/admin/konten', label: 'Konten Web', badge: 0 },
  { to: '/admin/pengaturan', label: 'Pengaturan', badge: 0 },
])
onMounted(async () => {
  startSyncEngine()
  try {
    const [orders, cat] = await Promise.all([orderRepository.list({ sort: 'newest' }).catch(() => []), loadAdminCatalog()])
    orderBadge.value = orders.filter((o) => o.production_status !== 'selesai' && o.production_status !== 'batal').length
    catalogBadge.value = cat.products.filter((p) => p.is_active).length
  } catch {
    /* badge opsional */
  }
})
</script>

<template>
  <div class="flex min-h-dvh bg-surface">
    <ConfirmDialog />
    <aside class="safe-top safe-bottom fixed inset-y-0 left-0 z-40 flex w-[220px] -translate-x-full flex-col bg-primary px-4 pb-5 pt-6 text-white transition-transform duration-[260ms] ease-[var(--ease-out)] lg:static lg:translate-x-0" :class="{ 'translate-x-0': drawer }">
      <div class="flex items-center gap-2.5">
        <img src="/brand/cynest-logo-lime-white.svg" alt="" class="h-11 w-auto" />
        <div><p class="font-display text-base font-bold leading-tight">CYNEST</p><p class="text-xs text-white/70">Studio Admin</p></div>
      </div>
      <nav class="mt-6 flex flex-col gap-1.5" aria-label="Dashboard">
        <RouterLink v-for="i in nav" :key="i.to" :to="i.to" :exact-active-class="i.exact ? 'nav-on' : ''" :active-class="i.exact ? '' : 'nav-on'" class="flex min-h-11 items-center justify-between rounded-xl px-3.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10" @click="drawer = false">
          {{ i.label }}
          <span v-if="i.badge" class="badge-n rounded-full bg-primary-deep px-2 py-0.5 text-[11px] font-bold text-highlight">{{ i.badge }}</span>
        </RouterLink>
      </nav>
    </aside>
    <Transition name="ui-fade">
      <div v-if="drawer" class="fixed inset-0 z-30 bg-black/50 lg:hidden" @click="drawer = false"></div>
    </Transition>

    <div class="min-w-0 flex-1">
      <header class="safe-top sticky top-0 z-20 flex items-center gap-3 border-b border-ink/10 bg-surface/95 px-4 py-2 backdrop-blur lg:hidden">
        <button class="btn btn-ghost !min-h-11 !min-w-11 !p-0" aria-label="Menu" @click="drawer = true">☰</button>
        <span class="font-display font-bold">Cynest Admin</span>
        <span v-if="!online" class="ml-auto rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Offline</span>
      </header>
      <Transition name="ui-fade">
        <div v-if="!online" role="status" class="hidden bg-amber-100 px-6 py-2 text-sm font-semibold text-amber-900 lg:block">Offline — data dari cache. Perubahan produk disimpan lokal dan dikirim saat online.</div>
      </Transition>
      <main class="safe-x safe-bottom mx-auto max-w-[1280px] p-5 md:px-7 md:py-6"><RouterView /></main>
    </div>
  </div>
</template>

<style scoped>
.nav-on { background: var(--brand-highlight); color: var(--ink); }
.nav-on:hover { background: var(--brand-highlight); }
.nav-on .badge-n { background: var(--brand-primary-deep); color: var(--brand-highlight); }
</style>
