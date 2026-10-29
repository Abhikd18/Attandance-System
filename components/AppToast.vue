<template>
  <Teleport to="body">
    <div class="fixed top-5 right-5 z-[1000] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="pointer-events-auto flex items-start space-x-3 p-4 rounded-2xl shadow-xl border backdrop-blur-md transition-all text-xs"
          :class="[
            t.type === 'success'
              ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-100'
              : t.type === 'error'
              ? 'bg-rose-50/95 border-rose-200 text-rose-900 dark:bg-rose-950/90 dark:border-rose-800 dark:text-rose-100'
              : t.type === 'warning'
              ? 'bg-amber-50/95 border-amber-200 text-amber-900 dark:bg-amber-950/90 dark:border-amber-800 dark:text-amber-100'
              : 'bg-slate-50/95 border-slate-200 text-slate-900 dark:bg-slate-800/90 dark:border-slate-700 dark:text-slate-100'
          ]"
        >
          <div class="flex-shrink-0 mt-0.5">
            <CheckCircleIcon v-if="t.type === 'success'" class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <AlertCircleIcon v-else-if="t.type === 'error'" class="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <AlertTriangleIcon v-else-if="t.type === 'warning'" class="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <InfoIcon v-else class="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>

          <div class="flex-1 min-w-0">
            <div v-if="t.title" class="font-bold mb-0.5">{{ t.title }}</div>
            <div class="leading-relaxed">{{ t.message }}</div>
          </div>

          <button
            @click="remove(t.id)"
            class="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <XIcon class="w-3.5 h-3.5" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  CheckCircle as CheckCircleIcon,
  AlertCircle as AlertCircleIcon,
  AlertTriangle as AlertTriangleIcon,
  Info as InfoIcon,
  X as XIcon
} from 'lucide-vue-next'
import { useToast } from '~/composables/useToast'

const { toasts, remove } = useToast()
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(30px) scale(0.95);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(30px) scale(0.95);
}
</style>
