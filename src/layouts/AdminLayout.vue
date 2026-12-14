<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { logout } from '@/composables/useAuth'
import { useOnline } from '@/composables/useOnline'
import { flushQueue, pendingCount, startSyncEngine, syncing } from '@/services/syncEngine'

const router = useRouter()
const online = useOnline()
const drawer = ref(false)
const nav = [
  { to: '/admin', label: 'Ringkasan', n: '01', exact: true },
  { to: '/admin/katalog', label: 'Katalog', n: '02' },
  { to: '/admin/order', label: 'Order', n: '03' },
  { to: '/admin/keuangan', label: 'Keuangan', n: '04' },
  { to: '/admin/pengaturan', label: 'Pengaturan', n: '05' },
]
onMounted(startSyncEngine)
async function out() {
  await logout()
  router.replace('/admin/login')
}
</script>

<template>
  <div class="flex min-h-dvh bg-surface">
    <aside class="safe-top safe-bottom fixed inset-y-0 left-0 z-40 flex w-72 -translate-x-full flex-col bg-primary p-5 text-white transition-transform lg:static lg:translate-x-0" :class="{ 'translate-x-0': drawer }">
      <div class="flex items-center gap-3">
        <img src="/brand/cynest-logo-lime-white.svg" alt="" class="h-14 w-auto" />
        <div><p class="font-display text-lg font-bold">CYNEST ADMIN</p><p class="text-sm text-highlight">iPad PWA Studio</p></div>
      </div>
      <nav class="mt-8 flex flex-col gap-2" aria-label="Dashboard">
        <RouterLink v-for="i in nav" :key="i.to" :to="i.to" :exact-active-class="i.exact ? 'nav-on' : ''" :active-class="i.exact ? '' : 'nav-on'" class="flex min-h-12 items-center gap-3 rounded-2xl px-4 text-lg font-semibold hover:bg-white/10" @click="drawer = false">
          <span class="font-mono text-sm opacity-70">{{ i.n }}</span>{{ i.label }}
        </RouterLink>
      </nav>
      <div class="mt-auto space-y-3">
        <div class="rounded-2xl bg-primary-deep p-4 text-sm">
          <p class="font-bold uppercase tracking-wide" :class="online ? 'text-accent' : 'text-amber-300'">● {{ online ? 'Online · D1 tersinkron' : 'Offline · mode cache' }}</p>
          <p class="mt-1 text-white/75">
            <template v-if="syncing">Menyinkronkan perubahan…</template>
            <template v-else-if="pendingCount">{{ pendingCount }} perubahan menunggu sinkron <button v-if="online" class="underline" @click="flushQueue()">Sinkronkan</button></template>
            <template v-else>Semua perubahan tersimpan</template>
          </p>
        </div>
        <button class="btn w-full border-white/25 bg-transparent text-white" @click="out">Keluar</button>
      </div>
    </aside>
    <div v-if="drawer" class="fixed inset-0 z-30 bg-black/50 lg:hidden" @click="drawer = false"></div>

    <div class="min-w-0 flex-1">
      <header class="safe-top sticky top-0 z-20 flex items-center gap-3 border-b border-ink/10 bg-surface/95 px-4 py-2 backdrop-blur lg:hidden">
        <button class="btn btn-ghost !min-h-11 !min-w-11 !p-0" aria-label="Menu" @click="drawer = true">☰</button>
        <span class="font-display font-bold">Cynest Admin</span>
        <span v-if="!online" class="ml-auto rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Offline</span>
      </header>
      <div v-if="!online" role="status" class="hidden bg-amber-100 px-6 py-2 text-sm font-semibold text-amber-900 lg:block">Offline — data dari cache. Perubahan produk disimpan lokal dan dikirim saat online.</div>
      <main class="safe-x safe-bottom mx-auto max-w-[1280px] p-5 md:p-8"><RouterView /></main>
    </div>
  </div>
</template>

<style scoped>
.nav-on { background: var(--brand-highlight); color: var(--ink); }
.nav-on:hover { background: var(--brand-highlight); }
</style>
