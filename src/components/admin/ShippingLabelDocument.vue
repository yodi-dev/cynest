<script setup lang="ts">
import type { StudioSettings } from '@shared/types'

defineProps<{
  originId: string
  orderCode: string
  itemSummary: string
  shipDate: string
  customerName: string
  customerAddress: string
  customerPhone: string
  settings: StudioSettings
}>()
</script>

<template>
  <article class="resi-sheet mx-auto w-full max-w-[105mm] border-2 border-ink bg-white p-6 text-ink shadow-xl print:shadow-none">
    <!-- Header -->
    <div class="flex items-center gap-4">
      <div class="grid size-16 shrink-0 place-items-center bg-primary p-2">
        <img src="/brand/cynest-logo-lime-white.svg" alt="Cynest" class="h-12 w-auto" />
      </div>
      <dl class="space-y-1 text-xs">
        <div class="flex gap-2">
          <dt class="w-20 font-extrabold uppercase text-primary">Origin ID :</dt>
          <dd class="font-mono font-semibold">{{ originId }}</dd>
        </div>
        <div class="flex gap-2">
          <dt class="w-20 font-extrabold uppercase text-primary">From :</dt>
          <dd class="font-bold uppercase">{{ settings.studio_name }}</dd>
        </div>
      </dl>
    </div>

    <div class="my-4 h-0.5 bg-ink"></div>

    <!-- Recipient & Ref -->
    <dl class="space-y-2.5 text-sm">
      <div class="flex gap-3">
        <dt class="w-16 shrink-0 font-extrabold uppercase text-primary">To :</dt>
        <dd class="min-w-0">
          <p class="font-bold text-ink">{{ customerName }}</p>
          <p class="text-xs text-muted">{{ customerAddress || 'Ambil di Studio / Alamat menyusul' }}</p>
        </dd>
      </div>
      <div class="flex gap-3">
        <dt class="w-16 shrink-0 font-extrabold uppercase text-primary">Ref :</dt>
        <dd class="font-mono text-xs font-bold">{{ orderCode }}</dd>
      </div>
    </dl>

    <div class="my-4 h-0.5 bg-ink"></div>

    <!-- Order Details -->
    <dl class="space-y-1 text-xs">
      <div class="flex gap-2">
        <dt class="w-24 font-extrabold uppercase text-primary">Order No. :</dt>
        <dd class="font-mono font-bold">{{ orderCode }}</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-24 font-extrabold uppercase text-primary">Item No. :</dt>
        <dd class="font-semibold">{{ itemSummary }}</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-24 font-extrabold uppercase text-primary">Ship Date :</dt>
        <dd class="font-semibold uppercase tabular">{{ shipDate }}</dd>
      </div>
    </dl>

    <!-- Full Address + Phone -->
    <div class="mt-5 border-t border-ink/20 pt-3">
      <p class="text-xs font-bold lowercase text-primary">address :</p>
      <p class="mt-1 whitespace-pre-line text-xs leading-relaxed text-ink">
        {{ customerAddress || settings.address }}
      </p>
      <p class="mt-3 font-mono text-xs font-bold text-ink">{{ customerPhone }}</p>
    </div>
  </article>
</template>
