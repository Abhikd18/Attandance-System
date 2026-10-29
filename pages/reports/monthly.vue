<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Monthly Attendance Matrix</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          High-performance spreadsheet matrix with sticky columns, day breakdowns, overtime metrics, and audit drilldown.
        </p>
      </div>

      <div class="flex items-center space-x-3">
        <button
          @click="windowPrint"
          class="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <PrinterIcon class="w-4 h-4" />
          <span>Print Sheet</span>
        </button>

        <NuxtLink
          to="/reports/exports"
          class="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white shadow-sm transition-all"
        >
          <DownloadIcon class="w-4 h-4" />
          <span>Export Excel / CSV</span>
        </NuxtLink>
      </div>
    </div>

    <!-- The Spreadsheet Grid Component -->
    <MonthlyAttendanceGrid />
  </div>
</template>

<script setup lang="ts">
import { Printer as PrinterIcon, Download as DownloadIcon } from 'lucide-vue-next'

const windowPrint = () => {
  if (process.client) {
    window.print()
  }
}
</script>
