<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useCatalog } from '@/composables/useCatalog'
import { useCart } from '@/composables/useCart'
import { useOnline } from '@/composables/useOnline'
import { trackContact, trackShopeeClick } from '@/lib/metaPixel'
import CartDrawer from '@/components/public/cart/CartDrawer.vue'
import StatusNoticeModal from '@/components/public/StatusNoticeModal.vue'

const route = useRoute()
const { settings, categories } = useCatalog()
const cart = useCart()
const online = useOnline()
const menu = ref(false)
const wa = () => `https://wa.me/${settings.value.whatsapp}`
const ig = () => `https://instagram.com/${settings.value.instagram}`
const shopeeUrl = computed(() => {
  const raw = settings.value.shopee_url?.trim() || ''
  return /^https?:\/\//i.test(raw) ? raw : ''
})
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <Transition name="ui-fade">
      <div v-if="!online" role="status" class="bg-ink px-4 py-2 text-center text-sm text-white">
        Kamu sedang offline — menampilkan katalog tersimpan.
      </div>
    </Transition>

    <header class="safe-top sticky top-0 z-40 border-b border-ink/10 bg-surface/95 backdrop-blur">
      <div class="mx-auto grid max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-2.5 md:px-8 md:py-3">
        <nav class="hidden items-center gap-6 text-[0.95rem] md:flex" aria-label="Utama">
          <RouterLink to="/katalog" class="py-3 hover:text-primary" active-class="font-bold text-primary">Katalog</RouterLink>
          <RouterLink to="/custom" class="py-3 hover:text-primary" active-class="font-bold text-primary">Custom Order</RouterLink>
        </nav>

        <button
          type="button"
          class="grid h-11 w-11 justify-self-start place-items-center rounded-xl text-ink md:hidden"
          :aria-expanded="menu"
          aria-label="Buka menu"
          @click="menu = true"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <RouterLink to="/" aria-label="Cynest Creative Studio — beranda" class="justify-self-center">
          <img src="/brand/cynest-logo-pine.svg" alt="Cynest Creative Studio" width="56" height="56" class="h-12 w-auto md:h-14" />
        </RouterLink>

        <nav class="flex items-center justify-end gap-5 text-[0.95rem]" aria-label="Sekunder">
          <RouterLink to="/tentang" class="hidden py-3 text-muted hover:text-primary md:block" active-class="font-bold !text-primary">Tentang Studio</RouterLink>
          <a :href="wa()" target="_blank" rel="noopener noreferrer" class="py-2 font-bold text-primary" @click="trackContact('header_wa')">
            <span class="md:hidden">WA ↗</span>
            <span class="hidden md:inline">WhatsApp ↗</span>
          </a>
        </nav>
      </div>
    </header>

    <!-- Mobile Nav Drawer (PUB-M-NAV) -->
    <Transition name="ui-drawer" :duration="260">
      <div v-if="menu" class="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
        <div class="drawer-backdrop absolute inset-0 bg-ink/50 backdrop-blur-[2px]" @click="menu = false"></div>
        <aside class="drawer-panel safe-top safe-bottom relative flex h-dvh w-[300px] max-w-[85vw] flex-col bg-surface p-5 shadow-2xl">
        <div class="flex items-center justify-between border-b border-ink/10 pb-4">
          <img src="/brand/cynest-logo-pine.svg" alt="Cynest" class="h-14 w-auto" />
          <button
            type="button"
            class="grid size-11 place-items-center rounded-full bg-ink/5 text-xl text-ink"
            aria-label="Tutup menu"
            @click="menu = false"
          >
            ✕
          </button>
        </div>

        <nav class="mt-5 flex flex-col gap-3" aria-label="Menu mobile">
          <RouterLink
            to="/"
            class="flex min-h-12 items-center rounded-2xl px-4 font-semibold transition-colors"
            :class="route.name === 'home' ? 'bg-primary text-highlight' : 'border border-ink/10 bg-card text-ink'"
            @click="menu = false"
          >
            Beranda Studio
          </RouterLink>
          <RouterLink
            to="/katalog"
            class="flex min-h-12 items-center rounded-2xl px-4 font-semibold transition-colors"
            :class="route.name === 'catalog' ? 'bg-primary text-highlight' : 'border border-ink/10 bg-card text-ink'"
            @click="menu = false"
          >
            Katalog Kategori ({{ (categories.length || 5) + 1 }})
          </RouterLink>
          <RouterLink
            to="/custom"
            class="flex min-h-12 items-center rounded-2xl px-4 font-semibold transition-colors"
            :class="route.name === 'custom' ? 'bg-primary text-highlight' : 'border border-ink/10 bg-card text-ink'"
            @click="menu = false"
          >
            Custom Order
          </RouterLink>
          <RouterLink
            to="/tentang"
            class="flex min-h-12 items-center rounded-2xl px-4 font-semibold transition-colors"
            :class="route.name === 'about' ? 'bg-primary text-highlight' : 'border border-ink/10 bg-card text-ink'"
            @click="menu = false"
          >
            Tentang Studio
          </RouterLink>
          <button
            type="button"
            class="flex min-h-12 items-center justify-between rounded-2xl bg-accent px-4 text-left font-bold text-ink"
            @click="menu = false; cart.open.value = true"
          >
            <span>Keranjang Pesanan ({{ cart.count.value }})</span>
            <span>→</span>
          </button>
        </nav>

        <div class="mt-auto border-t border-ink/10 pt-4">
          <div class="flex flex-col gap-2">
            <a :href="wa()" target="_blank" rel="noopener noreferrer" class="btn btn-lime w-full" @click="trackContact('drawer_wa')">WhatsApp ↗</a>
            <a v-if="shopeeUrl" :href="shopeeUrl" target="_blank" rel="noopener noreferrer" class="btn btn-outline w-full" @click="trackShopeeClick('drawer_shopee')">Order via Shopee ↗</a>
          </div>
          <p class="mt-3 text-center text-xs text-muted">{{ settings.address }} · @{{ settings.instagram }}</p>
        </div>
      </aside>
      </div>
    </Transition>

    <main class="flex-1"><RouterView /></main>

    <footer class="safe-bottom bg-primary text-white">
      <div class="mx-auto max-w-[1200px] px-5 py-10 md:px-8 md:py-12">
        <div class="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div class="flex items-center gap-4 md:gap-5">
            <img src="/brand/cynest-logo-lime-white.svg" alt="" width="72" height="104" class="h-16 w-auto shrink-0 md:h-24" />
            <div class="min-w-0">
              <p class="font-display text-xl font-bold md:text-2xl">{{ settings.studio_name }}</p>
              <p class="mt-0.5 text-sm font-semibold text-highlight md:text-base">{{ settings.address }}</p>
              <p class="eyebrow mt-1 text-white/75">{{ settings.tagline }}</p>
            </div>
          </div>

          <div class="w-full md:w-auto">
            <p class="eyebrow mb-3 text-highlight md:text-right">[ Hubungi &amp; ikuti studio ]</p>
            <div class="grid grid-cols-2 gap-3 md:flex">
              <a :href="wa()" target="_blank" rel="noopener noreferrer" class="btn btn-lime w-full md:w-auto" @click="trackContact('footer_wa')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                WhatsApp ↗
              </a>
              <a v-if="shopeeUrl" :href="shopeeUrl" target="_blank" rel="noopener noreferrer" class="btn w-full border-white bg-white text-ink hover:bg-surface md:w-auto" @click="trackShopeeClick('footer_shopee')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                <span class="sm:hidden">Shopee ↗</span>
                <span class="hidden sm:inline">Order via Shopee ↗</span>
              </a>
              <a :href="ig()" target="_blank" rel="noopener noreferrer" class="btn w-full border-white/30 bg-primary-deep text-white md:w-auto" :class="shopeeUrl ? 'col-span-2 md:col-span-1' : ''">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                Instagram ↗
              </a>
            </div>
          </div>
        </div>

        <div class="mt-8 flex flex-col items-center gap-1.5 border-t border-white/15 pt-5 text-center text-xs text-white/75 md:mt-10 md:flex-row md:justify-between md:text-left md:text-sm">
          <span>© {{ new Date().getFullYear() }} {{ settings.studio_name }}. All rights reserved.</span>
          <span>Crafted with <span aria-label="cinta" class="text-red-400">♥</span> by <a href="https://awanbeo.my.id" target="_blank" rel="noopener noreferrer" class="font-bold text-highlight underline underline-offset-2">awanbeo ↗</a></span>
        </div>
      </div>
    </footer>
    <CartDrawer />
    <StatusNoticeModal />
  </div>
</template>
