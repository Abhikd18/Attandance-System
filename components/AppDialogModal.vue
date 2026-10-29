<template>
  <Teleport to="body">
    <div
      v-if="dialogState.isOpen"
      class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-fade-in"
      @keydown.esc="closeWithCancel"
    >
      <div
        class="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4 animate-scale-up"
        @click.stop
      >
        <!-- Modal Header / Icon -->
        <div class="flex items-start space-x-3.5">
          <div
            :class="[
              'w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0',
              dialogState.type === 'danger'
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                : dialogState.type === 'warning'
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                : dialogState.type === 'success'
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400'
            ]"
          >
            <AlertTriangleIcon v-if="dialogState.type === 'warning' || dialogState.type === 'danger'" class="w-5 h-5" />
            <CheckCircleIcon v-else-if="dialogState.type === 'success'" class="w-5 h-5" />
            <HelpCircleIcon v-else-if="dialogState.mode === 'confirm'" class="w-5 h-5" />
            <MessageSquareIcon v-else-if="dialogState.mode === 'prompt'" class="w-5 h-5" />
            <InfoIcon v-else class="w-5 h-5" />
          </div>

          <div class="flex-1 min-w-0 pt-0.5">
            <h3 class="text-base font-bold text-slate-800 dark:text-white leading-snug">
              {{ dialogState.title }}
            </h3>
            <p v-if="dialogState.message" class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {{ dialogState.message }}
            </p>
          </div>
        </div>

        <!-- Prompt Mode: Input Field -->
        <div v-if="dialogState.mode === 'prompt'" class="mt-1">
          <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            {{ dialogState.placeholder || 'Enter details:' }}
          </label>
          <textarea
            ref="inputRef"
            v-model="dialogState.inputValue"
            rows="3"
            :placeholder="dialogState.placeholder || 'Type here...'"
            @keydown.enter.exact.prevent="closeWithConfirm"
            class="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all resize-none"
          />
        </div>

        <!-- Modal Actions -->
        <div class="flex items-center justify-end space-x-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60">
          <button
            v-if="dialogState.mode !== 'alert'"
            @click="closeWithCancel"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            {{ dialogState.cancelText || 'Cancel' }}
          </button>

          <button
            @click="closeWithConfirm"
            :class="[
              'px-5 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-all',
              dialogState.type === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                : dialogState.type === 'warning'
                ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                : dialogState.type === 'success'
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                : 'bg-brand-600 hover:bg-brand-700 shadow-brand-500/20'
            ]"
          >
            {{ dialogState.confirmText || (dialogState.mode === 'alert' ? 'OK' : 'Confirm') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import {
  AlertTriangle as AlertTriangleIcon,
  CheckCircle as CheckCircleIcon,
  HelpCircle as HelpCircleIcon,
  MessageSquare as MessageSquareIcon,
  Info as InfoIcon
} from 'lucide-vue-next'
import { useDialog } from '~/composables/useDialog'

const { dialogState, closeWithConfirm, closeWithCancel } = useDialog()
const inputRef = ref<HTMLTextAreaElement | null>(null)

watch(() => dialogState.value.isOpen, async (isOpen) => {
  if (isOpen && dialogState.value.mode === 'prompt') {
    await nextTick()
    inputRef.value?.focus()
  }
})
</script>

<style scoped>
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes scaleUp {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
.animate-fade-in {
  animation: fadeIn 0.15s ease-out;
}
.animate-scale-up {
  animation: scaleUp 0.15s ease-out;
}
</style>
