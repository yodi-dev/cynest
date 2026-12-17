<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { answerConfirm, confirmState } from '@/composables/useConfirm'
import { closeDialog, openDialog } from '@/lib/motion'

const dlg = ref<HTMLDialogElement>()
const cancelBtn = ref<HTMLButtonElement>()

watch(
  () => confirmState.open,
  async (open) => {
    if (open) {
      openDialog(dlg.value)
      await nextTick()
      cancelBtn.value?.focus()
    } else if (dlg.value?.open) {
      await closeDialog(dlg.value)
    }
  },
)
</script>

<template>
  <dialog
    ref="dlg"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-ink/10 bg-card p-0 text-ink shadow-2xl"
    aria-labelledby="cfm-title"
    @cancel.prevent="answerConfirm(false)"
    @click.self="answerConfirm(false)"
  >
    <div class="p-6">
      <div class="flex size-11 items-center justify-center rounded-full text-xl" :class="confirmState.opts.danger ? 'bg-red-100 text-danger' : 'bg-surface text-primary'" aria-hidden="true">
        {{ confirmState.opts.danger ? '🗑' : '?' }}
      </div>
      <h2 id="cfm-title" class="mt-4 text-lg font-extrabold">{{ confirmState.opts.title }}</h2>
      <p v-if="confirmState.opts.message" class="mt-1.5 text-sm leading-relaxed text-muted">{{ confirmState.opts.message }}</p>
      <div class="mt-6 grid grid-cols-2 gap-2.5">
        <button ref="cancelBtn" type="button" class="btn btn-ghost !min-h-11 !rounded-xl !text-sm" @click="answerConfirm(false)">{{ confirmState.opts.cancelText }}</button>
        <button type="button" class="btn !min-h-11 !rounded-xl !text-sm" :class="confirmState.opts.danger ? '!bg-danger !text-white hover:!opacity-90' : 'btn-primary'" @click="answerConfirm(true)">{{ confirmState.opts.confirmText }}</button>
      </div>
    </div>
  </dialog>
</template>
