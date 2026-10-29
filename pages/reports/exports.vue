<template>
  <div class="space-y-8 max-w-4xl">
    <div class="pb-6 border-b border-slate-200/80 dark:border-slate-800">
      <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Export Attendance Reports</h1>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
        Generate and download official server-calculated attendance reports in XLSX (Excel) and CSV formats.
      </p>
    </div>

    <!-- Export Configuration Card -->
    <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 lg:p-8 space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Select Month</label>
          <select
            v-model="month"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option v-for="(m, idx) in months" :key="idx + 1" :value="idx + 1">{{ m }}</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Select Year</label>
          <select
            v-model="year"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option v-for="y in [2025, 2026, 2027]" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Department Filter</label>
          <select
            v-model="departmentId"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="">All Departments</option>
            <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </div>
      </div>

      <!-- Export Options -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-700">
        <!-- Excel (.XLSX) -->
        <div class="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col justify-between">
          <div>
            <div class="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
              <FileSpreadsheetIcon class="w-5 h-5 text-emerald-600" />
              <span>Microsoft Excel Workbook (.XLSX)</span>
            </div>
            <p class="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1.5 leading-relaxed">
              Contains multi-sheet layout with Summary Statistics (present, absent, overtime, unpaid breaks) and Daily Grid hours.
            </p>
          </div>
          <button
            @click="downloadReport('xlsx')"
            class="mt-4 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-sm"
          >
            Download XLSX
          </button>
        </div>

        <!-- CSV -->
        <div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 flex flex-col justify-between">
          <div>
            <div class="flex items-center space-x-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
              <FileTextIcon class="w-5 h-5 text-slate-600 dark:text-slate-400" />
              <span>Comma-Separated Values (.CSV)</span>
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Plain tabular attendance format optimized for import into payroll engines, ERPs, and external spreadsheets.
            </p>
          </div>
          <button
            @click="downloadReport('csv')"
            class="mt-4 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold text-xs transition-colors shadow-sm"
          >
            Download CSV
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { FileSpreadsheet as FileSpreadsheetIcon, FileText as FileTextIcon } from 'lucide-vue-next'

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const month = ref(10)
const year = ref(2026)
const departmentId = ref('')
const departments = ref<any[]>([])

const downloadReport = (format: 'xlsx' | 'csv') => {
  const params = new URLSearchParams({
    format,
    month: String(month.value),
    year: String(year.value),
    ...(departmentId.value ? { departmentId: departmentId.value } : {})
  })
  window.open(`/api/reports/export?${params.toString()}`, '_blank')
}

onMounted(async () => {
  try {
    const res = await $fetch<{ departments: any[] }>('/api/departments')
    departments.value = res.departments || []
  } catch (e) {
    console.error(e)
  }
})
</script>
