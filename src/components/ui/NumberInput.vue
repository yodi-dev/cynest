<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

/**
 * Input angka bulat dengan pemisah ribuan otomatis (1.500.000).
 * v-model: number (kosong -> ''). Pakai `string-model` bila ref bertipe string.
 */
const props = defineProps<{ stringModel?: boolean }>()
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const model = defineModel<any>()
const el = ref<HTMLInputElement | null>(null)
const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

function display(v: unknown): string {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  return Number.isFinite(n) ? idr.format(n) : ''
}
const text = ref(display(model.value))

watch(model, (v) => {
  // sinkronkan hanya bila perubahan datang dari luar
  if (Number(v || 0) !== Number(text.value.replace(/\./g, '') || 0)) text.value = display(v)
})

async function onInput(e: Event) {
  const input = e.target as HTMLInputElement
  const caret = input.selectionStart ?? input.value.length
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length
  const digits = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  text.value = digits ? idr.format(Number(digits)) : ''
  input.value = text.value
  model.value = props.stringModel ? digits : digits ? Number(digits) : ''

  // kembalikan posisi kursor setelah titik ditambahkan/dihapus
  await nextTick()
  let pos = 0
  let seen = 0
  while (pos < text.value.length && seen < digitsBeforeCaret) {
    if (/\d/.test(text.value[pos]!)) seen++
    pos++
  }
  input.setSelectionRange(pos, pos)
}
</script>

<template>
  <input ref="el" type="text" inputmode="numeric" autocomplete="off" :value="text" @input="onInput" />
</template>
