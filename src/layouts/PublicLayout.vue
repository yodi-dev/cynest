<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useCatalog } from '@/composables/useCatalog'
import { useOnline } from '@/composables/useOnline'
import CartDrawer from '@/components/public/cart/CartDrawer.vue'

const { settings } = useCatalog()
const online = useOnline()
const menu = ref(false)
const wa = () => `https://wa.me/${settings.value.whatsapp}`
const ig = () => `https://instagram.com/${settings.value.instagram}`
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <div v-if="!online" role="status" class="bg-ink px-4 py-2 text-center text-sm text-white">
      Kamu sedang offline — menampilkan katalog tersimpan.
    </div>
    <header class="safe-top sticky top-0 z-40 border-b border-ink/10 bg-surface/90 backdrop-blur">
      <div class="mx-auto grid max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-3 md:px-8">
        <nav class="hidden items-center gap-6 text-[0.95rem] md:flex" aria-label="Utama">
          <RouterLink to="/katalog" class="py-3 hover:text-primary" active-class="font-bold text-primary">Katalog</RouterLink>
          <RouterLink to="/custom" class="py-3 hover:text-primary" active-class="font-bold text-primary">Custom Order</RouterLink>
        </nav>
        <button class="btn btn-ghost !h-11 !w-11 !min-h-11 !min-w-11 justify-self-start !p-0 md:hidden" :aria-expanded="menu" aria-label="Menu" @click="menu = !menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <RouterLink to="/" aria-label="Cynest Creative Studio — beranda" class="justify-self-center">
          <img src="/brand/cynest-logo-pine.svg" alt="Cynest Creative Studio" width="56" height="56" class="h-12 w-auto md:h-14" />
        </RouterLink>
        <nav class="flex items-center justify-end gap-5 text-[0.95rem]" aria-label="Sekunder">
          <RouterLink to="/#tentang" class="hidden py-3 text-muted hover:text-primary md:block">Tentang Studio</RouterLink>
          <a :href="wa()" target="_blank" rel="noopener noreferrer" class="py-3 font-bold text-primary">WhatsApp ↗</a>
        </nav>
      </div>
      <div v-if="menu" class="border-t border-ink/10 bg-surface px-5 pb-4 md:hidden">
        <RouterLink to="/katalog" class="block py-3 font-semibold" @click="menu = false">Katalog</RouterLink>
        <RouterLink to="/custom" class="block py-3 font-semibold" @click="menu = false">Custom Order</RouterLink>
        <RouterLink to="/#tentang" class="block py-3 font-semibold" @click="menu = false">Tentang Studio</RouterLink>
      </div>
    </header>

    <main class="flex-1"><RouterView /></main>

    <footer class="safe-bottom bg-primary text-white">
      <div class="mx-auto max-w-[1200px] px-5 py-10 md:px-8 md:py-12">
        <div class="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div class="flex items-center gap-4 md:gap-5">
            <img src="/brand/cynest-logo-lime-white.svg" alt="" width="72" height="104" class="h-16 w-auto shrink-0 md:h-24" />
            <div class="min-w-0">
              <p class="font-display text-xl font-bold md:text-2xl">{{ settings.studio_name }}</p>
              <p class="mt-0.5 text-sm font-semibold text-highlight md:text-base">{{ settings.address }}</p>
              <p class="eyebrow mt-1 text-white/70">{{ settings.tagline }}</p>
            </div>
          </div>
          <div class="w-full md:w-auto">
            <p class="eyebrow mb-3 text-highlight md:text-right">[ Hubungi &amp; ikuti studio ]</p>
            <div class="grid grid-cols-2 gap-3 md:flex">
              <a :href="wa()" target="_blank" rel="noopener noreferrer" class="btn btn-lime w-full md:w-auto">WhatsApp ↗</a>
              <a :href="ig()" target="_blank" rel="noopener noreferrer" class="btn w-full border-white/30 bg-primary-deep text-white md:w-auto">Instagram ↗</a>
            </div>
          </div>
        </div>
        <div class="mt-8 flex flex-col items-center gap-2 border-t border-white/15 pt-5 text-center text-sm text-white/70 md:mt-10 md:flex-row md:justify-between md:text-left">
          <span>© {{ new Date().getFullYear() }} {{ settings.studio_name }}. All rights reserved.</span>
          <span>Crafted with <span aria-label="cinta" class="text-red-400">♥</span> by <a href="https://awanbeo.com" target="_blank" rel="noopener noreferrer" class="font-bold text-highlight">awanbeo ↗</a></span>
        </div>
      </div>
    </footer>
    <CartDrawer />
  </div>
</template>

