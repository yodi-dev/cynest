<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useCatalog } from '@/composables/useCatalog'

useHead({ title: 'Custom Order — Cynest Creative Studio', meta: [{ name: 'description', content: 'Ajukan ide custom: gantungan kunci, plakat, medali, dan souvenir. Konsultasi langsung via WhatsApp.' }] })
const { settings } = useCatalog()
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-14 md:py-20">
    <span class="tag-label">[ Custom lab · ide bebas ]</span>
    <h1 class="mt-4 text-4xl font-extrabold md:text-5xl">Request Custom Order</h1>
    <p class="mt-4 text-lg text-muted">Punya sketsa, foto referensi, atau ide liar? Ceritakan ke kami. Form pemesanan lengkap (dengan lampiran referensi) sedang disiapkan — sementara itu kamu bisa langsung konsultasi lewat WhatsApp.</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <a :href="`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent('Halo Cynest, saya mau request custom order: ')}`" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Konsultasi via WhatsApp ↗</a>
      <RouterLink to="/katalog" class="btn btn-outline">Lihat Katalog</RouterLink>
    </div>
  </section>
</template>
