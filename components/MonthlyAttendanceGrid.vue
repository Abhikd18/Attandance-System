<template>
  <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm overflow-hidden flex flex-col">
    <!-- Header Controls: Month/Year, Department Filter, Search -->
    <div class="p-6 border-b border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center space-x-4">
        <div>
          <label class="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Select Period</label>
          <div class="flex items-center space-x-2">
            <select
              v-model="selectedMonth"
              @change="fetchData"
              class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option v-for="(name, idx) in months" :key="idx + 1" :value="idx + 1">{{ name }}</option>
            </select>
            <select
              v-model="selectedYear"
              @change="fetchData"
              class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option v-for="y in [2025, 2026, 2027]" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Department</label>
          <select
            v-model="selectedDepartment"
            @change="fetchData"
            class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Departments</option>
            <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </div>
      </div>

      <div class="flex items-center space-x-3">
        <!-- Search -->
        <div class="relative">
          <input
            v-model="searchQuery"
            @input="debounceSearch"
            type="text"
            placeholder="Search employee or ID..."
            class="pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 w-48 sm:w-64"
          />
          <SearchIcon class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <!-- Export Shortcuts -->
        <NuxtLink
          :to="`/reports/exports?month=${selectedMonth}&year=${selectedYear}`"
          class="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
        >
          <DownloadIcon class="w-3.5 h-3.5" />
          <span>Export</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="py-20 flex flex-col items-center justify-center space-y-3">
      <div class="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      <p class="text-xs text-slate-500 font-medium">Calculating monthly attendance metrics...</p>
    </div>

    <!-- Empty State -->
    <div v-else-if="!reportData || reportData.records.length === 0" class="py-20 text-center">
      <UsersIcon class="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
      <h3 class="text-sm font-bold text-slate-700 dark:text-slate-300">No employees found</h3>
      <p class="text-xs text-slate-400 mt-1">Try adjusting your department filter or search criteria.</p>
    </div>

    <!-- Matrix Spreadsheet Grid Table -->
    <div v-else class="relative overflow-x-auto max-h-[700px] border-b border-slate-200/80 dark:border-slate-700/80">
      <table class="w-full text-left border-collapse text-xs">
        <!-- Sticky Table Header -->
        <thead class="bg-slate-100/90 dark:bg-slate-900/90 backdrop-blur sticky top-0 z-30 shadow-sm border-b border-slate-200 dark:border-slate-700">
          <tr>
            <!-- Sticky Employee Column Header -->
            <th class="sticky left-0 z-40 bg-slate-100 dark:bg-slate-900 px-4 py-3 min-w-[220px] max-w-[260px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[11px] border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
              Employee
            </th>

            <!-- Day Columns (1..31) -->
            <th
              v-for="d in reportData.daysHeader"
              :key="d.dayNumber"
              :class="[
                'px-2 py-2 text-center min-w-[64px] font-medium border-r border-slate-200/60 dark:border-slate-800 select-none',
                d.isWeekend ? 'bg-slate-200/50 dark:bg-slate-800/80 text-slate-400' : 'text-slate-700 dark:text-slate-200'
              ]"
            >
              <div class="font-bold text-xs">{{ d.dayNumber }}</div>
              <div class="text-[9px] uppercase font-semibold text-slate-400">{{ d.dayOfWeek }}</div>
            </th>

            <!-- Summary Statistic Headers -->
            <th class="px-3 py-3 text-center min-w-[70px] bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 font-bold border-r border-slate-200 dark:border-slate-800">
              Present
            </th>
            <th class="px-3 py-3 text-center min-w-[70px] bg-rose-50/60 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 font-bold border-r border-slate-200 dark:border-slate-800">
              Absent
            </th>
            <th class="px-3 py-3 text-center min-w-[70px] bg-indigo-50/60 dark:bg-indigo-950/20 text-indigo-800 dark:text-indigo-300 font-bold border-r border-slate-200 dark:border-slate-800">
              Leave
            </th>
            <th class="px-3 py-3 text-center min-w-[70px] bg-amber-50/60 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 font-bold border-r border-slate-200 dark:border-slate-800">
              Late
            </th>
            <th class="px-3 py-3 text-center min-w-[90px] font-bold text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800">
              Actual Hours
            </th>
            <th class="px-3 py-3 text-center min-w-[80px] font-bold text-purple-700 dark:text-purple-300">
              Overtime
            </th>
          </tr>
        </thead>

        <!-- Employee Rows -->
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-800">
          <tr
            v-for="row in reportData.records"
            :key="row.employee.id"
            class="hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors group"
          >
            <!-- Sticky Employee Column -->
            <td class="sticky left-0 z-20 bg-white group-hover:bg-slate-50 dark:bg-slate-800 dark:group-hover:bg-slate-700/60 px-4 py-3 border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
              <div class="flex items-center space-x-3">
                <div class="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex-shrink-0 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300 overflow-hidden">
                  <img v-if="row.employee.avatarUrl" :src="row.employee.avatarUrl" class="w-full h-full object-cover" />
                  <span v-else>{{ row.employee.firstName[0] }}{{ row.employee.lastName[0] }}</span>
                </div>
                <div class="truncate">
                  <div class="font-bold text-slate-800 dark:text-white truncate">
                    {{ row.employee.fullName }}
                  </div>
                  <div class="text-[10px] text-slate-400 font-mono">
                    {{ row.employee.employeeId }} • {{ row.employee.departmentName }}
                  </div>
                </div>
              </div>
            </td>

            <!-- Daily Cells -->
            <td
              v-for="d in row.days"
              :key="d.date"
              @click="handleCellClick(row.employee, d)"
              :class="[
                'px-1.5 py-2 text-center border-r border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all select-none',
                d.isWeekend ? 'bg-slate-50/50 dark:bg-slate-900/40 text-slate-400' : 'hover:bg-brand-50/60 dark:hover:bg-brand-950/40'
              ]"
              :title="`Click to view details for ${d.date}`"
            >
              <div
                :class="[
                  'py-1 rounded text-[11px] font-mono font-medium transition-all',
                  getCellClass(d)
                ]"
              >
                {{ d.displayHours }}
              </div>
            </td>

            <!-- Summary Cells -->
            <td class="px-2 py-2 text-center font-bold text-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/10 border-r border-slate-100 dark:border-slate-800">
              {{ row.summary.presentDays }}
            </td>
            <td class="px-2 py-2 text-center font-bold text-rose-700 bg-rose-50/30 dark:bg-rose-950/10 border-r border-slate-100 dark:border-slate-800">
              {{ row.summary.absentDays }}
            </td>
            <td class="px-2 py-2 text-center font-bold text-indigo-700 bg-indigo-50/30 dark:bg-indigo-950/10 border-r border-slate-100 dark:border-slate-800">
              {{ row.summary.leaveDays }}
            </td>
            <td class="px-2 py-2 text-center font-bold text-amber-700 bg-amber-50/30 dark:bg-amber-950/10 border-r border-slate-100 dark:border-slate-800">
              {{ row.summary.lateArrivals }}
            </td>
            <td class="px-2 py-2 text-center font-bold font-mono text-slate-800 dark:text-white border-r border-slate-100 dark:border-slate-800">
              {{ row.summary.totalActualHours }}
            </td>
            <td class="px-2 py-2 text-center font-bold font-mono text-purple-700 dark:text-purple-300">
              {{ row.summary.totalOvertimeHours }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Drill-down Inspection Modal -->
    <AttendanceDrilldownModal
      v-if="selectedCell"
      :employee="selectedCell.employee"
      :day="selectedCell.day"
      @close="selectedCell = null"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  Search as SearchIcon,
  Download as DownloadIcon,
  Users as UsersIcon
} from 'lucide-vue-next'

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const selectedMonth = ref(10) // October default
const selectedYear = ref(2026)
const selectedDepartment = ref('')
const searchQuery = ref('')
const loading = ref(false)
const reportData = ref<any>(null)
const departments = ref<any[]>([])
const selectedCell = ref<{ employee: any; day: any } | null>(null)

let searchTimeout: any = null
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(fetchData, 300)
}

const getCellClass = (d: any) => {
  if (d.status === 'PRESENT') {
    return 'text-emerald-700 font-semibold'
  }
  if (d.status === 'LATE') {
    return 'bg-amber-100/80 text-amber-800 font-semibold dark:bg-amber-950/60 dark:text-amber-300'
  }
  if (d.status === 'ABSENT') {
    return 'bg-rose-50 text-rose-600 font-medium dark:bg-rose-950/60 dark:text-rose-300'
  }
  if (d.status === 'ON_LEAVE') {
    return 'bg-indigo-50 text-indigo-700 font-medium dark:bg-indigo-950/60 dark:text-indigo-300'
  }
  if (d.status === 'WEEKLY_OFF') {
    return 'text-slate-400 dark:text-slate-500'
  }
  if (d.status === 'HOLIDAY') {
    return 'bg-teal-50 text-teal-700 font-medium dark:bg-teal-950/60 dark:text-teal-300'
  }
  if (d.status === 'HALF_DAY') {
    return 'bg-purple-50 text-purple-700 font-semibold dark:bg-purple-950/60 dark:text-purple-300'
  }
  return 'text-slate-400'
}

const handleCellClick = (employee: any, day: any) => {
  selectedCell.value = { employee, day }
}

const fetchData = async () => {
  loading.value = true
  try {
    const data = await $fetch<any>('/api/reports/monthly', {
      params: {
        month: selectedMonth.value,
        year: selectedYear.value,
        departmentId: selectedDepartment.value || undefined,
        search: searchQuery.value || undefined
      }
    })
    reportData.value = data
  } catch (err: any) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const deptRes = await $fetch<{ departments: any[] }>('/api/departments')
    departments.value = deptRes.departments || []
  } catch (e) {
    console.error(e)
  }
  fetchData()
})
</script>
