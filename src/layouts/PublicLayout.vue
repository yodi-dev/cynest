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
      Kamu sedang offline â€” menampilkan katalog tersimpan.
    </div>
    <header class="safe-top sticky top-0 z-40 border-b border-ink/10 bg-surface/90 backdrop-blur">
      <div class="mx-auto grid max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-3 md:px-8">
        <nav class="hidden items-center gap-6 text-[0.95rem] md:flex" aria-label="Utama">
          <RouterLink to="/katalog" class="py-3 hover:text-primary" active-class="font-bold text-primary">Katalog</RouterLink>
          <RouterLink to="/custom" class="py-3 hover:text-primary" active-class="font-bold text-primary">Custom Order</RouterLink>
        </nav>
        <button class="btn btn-ghost !min-h-11 !min-w-11 !p-0 md:hidden" :aria-expanded="menu" aria-label="Menu" @click="menu = !menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <RouterLink to="/" aria-label="Cynest Creative Studio â€” beranda" class="justify-self-center">
          <img src="/brand/cynest-logo-pine.svg" alt="Cynest Creative Studio" width="56" height="56" class="h-12 w-auto md:h-14" />
        </RouterLink>
        <nav class="flex items-center justify-end gap-5 text-[0.95rem]" aria-label="Sekunder">
          <RouterLink to="/#tentang" class="hidden py-3 text-muted hover:text-primary md:block">Tentang Studio</RouterLink>
          <a :href="wa()" target="_blank" rel="noopener noreferrer" class="py-3 font-bold text-primary">WhatsApp â†—</a>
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
      <div class="mx-auto max-w-[1200px] px-5 py-12 md:px-8">
        <div class="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div class="flex items-center gap-5">
            <img src="/brand/cynest-logo-lime-white.svg" alt="" width="72" height="104" class="h-24 w-auto" />
            <div>
              <p class="font-display text-2xl font-bold">{{ settings.studio_name }}</p>
              <p class="font-semibold text-highlight">{{ settings.address }}</p>
              <p class="eyebrow mt-1 text-white/70">{{ settings.tagline }}</p>
            </div>
          </div>
          <div>
            <p class="eyebrow mb-3 text-highlight md:text-right">[ Hubungi &amp; ikuti studio ]</p>
            <div class="flex flex-wrap gap-3">
              <a :href="wa()" target="_blank" rel="noopener noreferrer" class="btn btn-lime">WhatsApp â†—</a>
              <a :href="ig()" target="_blank" rel="noopener noreferrer" class="btn border-white/30 bg-primary-deep text-white">Instagram â†—</a>
            </div>
          </div>
        </div>
        <div class="mt-10 flex flex-col gap-2 border-t border-white/15 pt-5 text-sm text-white/70 md:flex-row md:justify-between">
          <span>Â© {{ new Date().getFullYear() }} {{ settings.studio_name }}. All rights reserved.</span>
          <span>Crafted with <span aria-label="cinta" class="text-red-400">â™¥</span> by <a href="https://awanbeo.com" target="_blank" rel="noopener noreferrer" class="font-bold text-highlight">awanbeo â†—</a></span>
        </div>
      </div>
    </footer>
    <CartDrawer />
  </div>
</template>

