<template>
  <div class="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all duration-200">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{{ title }}</span>
      <div :class="['p-2.5 rounded-xl', iconBgClass || 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400']">
        <component :is="icon" class="w-5 h-5" />
      </div>
    </div>
    <div class="mt-4 flex items-baseline justify-between">
      <div class="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">
        {{ value }}
      </div>
      <div v-if="subtext" class="text-xs text-slate-500 dark:text-slate-400 flex items-center">
        {{ subtext }}
      </div>
    </div>
    <div v-if="progress !== undefined" class="mt-3 w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
      <div class="bg-brand-500 h-full rounded-full transition-all duration-500" :style="{ width: `${Math.min(100, Math.max(0, progress))}%` }"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  value: string | number
  icon: any
  iconBgClass?: string
  subtext?: string
  progress?: number
}>()
</script>
