<template>
  <div class="flex items-center space-x-3 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs shadow-sm">
    <div class="flex items-center space-x-1.5">
      <span class="relative flex h-2 w-2">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
      </span>
      <span class="font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">Live Server Time</span>
    </div>
    <div class="h-3 w-[1px] bg-slate-200 dark:bg-slate-700"></div>
    <div class="font-mono font-semibold text-slate-700 dark:text-slate-200">
      {{ currentTimeStr }} <span class="text-[10px] text-slate-400 font-normal">UTC</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'

dayjs.extend(utc)

const currentTimeStr = ref('')
let timer: any = null

const updateClock = () => {
  currentTimeStr.value = dayjs.utc().format('HH:mm:ss')
}

onMounted(() => {
  updateClock()
  timer = setInterval(updateClock, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
