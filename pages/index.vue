<template>
  <div class="space-y-8">
    <!-- Top Welcome Banner -->
    <div class="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800 gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">
          Welcome back, {{ user?.employee?.firstName || user?.email }}
        </h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Here is your company overview and attendance health for today.
        </p>
      </div>

      <div class="flex items-center space-x-3">
        <NuxtLink
          to="/attendance"
          class="flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
        >
          <ClockIcon class="w-4 h-4" />
          <span>Go to Attendance Station</span>
        </NuxtLink>
      </div>
    </div>

    <!-- 1. Primary KPI Row (Admin & HR) -->
    <div v-if="stats?.overview" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      <MetricCard
        title="Checked In Today"
        :value="stats.overview.checkedInToday"
        :subtext="`Out of ${stats.overview.activeEmployees} active staff`"
        :icon="CheckCircleIcon"
        iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
        :progress="(stats.overview.checkedInToday / (stats.overview.activeEmployees || 1)) * 100"
      />

      <MetricCard
        title="Currently on Break"
        :value="stats.overview.currentlyOnBreak"
        subtext="Active / Paused break timers"
        :icon="CoffeeIcon"
        iconBgClass="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
      />

      <MetricCard
        title="Late Arrivals Today"
        :value="stats.overview.lateArrivalsToday"
        subtext="Past 10-minute grace window"
        :icon="AlertTriangleIcon"
        iconBgClass="bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
      />

      <MetricCard
        title="Pending Corrections"
        :value="stats.overview.pendingCorrectionsCount"
        subtext="Requires manager / HR approval"
        :icon="ClockIcon"
        iconBgClass="bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400"
      />
    </div>

    <!-- 2. Manager Team Summary (if manager has reports) -->
    <div v-if="stats?.teamStats" class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-base font-bold text-slate-800 dark:text-white">My Direct Reports ({{ stats.teamStats.totalReports }})</h3>
          <p class="text-xs text-slate-400">Live attendance for your assigned team members today</p>
        </div>
        <div class="flex items-center space-x-2 text-xs">
          <span class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
            {{ stats.teamStats.teamPresent }} Present
          </span>
          <span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold">
            {{ stats.teamStats.teamOnBreak }} on Break
          </span>
          <span class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">
            {{ stats.teamStats.teamAbsent }} Absent
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
        <div
          v-for="rep in stats.teamStats.reports"
          :key="rep.id"
          class="p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between"
        >
          <div class="flex items-center space-x-3">
            <div class="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 overflow-hidden">
              <img v-if="rep.avatarUrl" :src="rep.avatarUrl" class="w-full h-full object-cover" />
              <span v-else>{{ rep.fullName[0] }}</span>
            </div>
            <div>
              <div class="font-bold text-xs text-slate-800 dark:text-white">{{ rep.fullName }}</div>
              <div class="text-[10px] text-slate-400">{{ rep.employeeId }}</div>
            </div>
          </div>
          <StatusBadge :status="rep.onBreak ? 'PAUSED' : rep.status" :label="rep.onBreak ? 'On Break' : rep.status" />
        </div>
      </div>
    </div>

    <!-- 3. Department Distribution & Monthly Trends -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Department Attendance Chart Card -->
      <div class="lg:col-span-2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="text-base font-bold text-slate-800 dark:text-white">Department Attendance Today</h3>
            <p class="text-xs text-slate-400">Headcount present across organizational units</p>
          </div>
        </div>

        <div class="space-y-4 pt-2">
          <div
            v-for="dept in stats?.departmentStats"
            :key="dept.id"
            class="space-y-1.5"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-slate-700 dark:text-slate-200">{{ dept.name }}</span>
              <span class="text-slate-400 font-mono">{{ dept.presentToday }} / {{ dept.totalEmployees }} present</span>
            </div>
            <div class="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                class="bg-brand-500 h-full rounded-full transition-all duration-500"
                :style="{ width: `${dept.totalEmployees ? (dept.presentToday / dept.totalEmployees) * 100 : 0}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions & Highlights -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 flex flex-col justify-between">
        <div>
          <h3 class="text-base font-bold text-slate-800 dark:text-white mb-1">Monthly Health</h3>
          <p class="text-xs text-slate-400 mb-6">Aggregated working hours this month</p>

          <div class="space-y-3 font-mono">
            <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-sans">Total Net Hours:</span>
              <span class="font-bold text-slate-800 dark:text-white">{{ stats?.monthlyTrends?.totalWorkingHours || 0 }} hrs</span>
            </div>
            <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-sans">Total Overtime:</span>
              <span class="font-bold text-purple-600 dark:text-purple-400">{{ stats?.monthlyTrends?.totalOvertimeHours || 0 }} hrs</span>
            </div>
            <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-sans">Approved Leaves:</span>
              <span class="font-bold text-indigo-600 dark:text-indigo-400">{{ stats?.monthlyTrends?.leaveCount || 0 }} days</span>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700/60">
          <NuxtLink
            to="/reports/monthly"
            class="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
          >
            <TableIcon class="w-4 h-4" />
            <span>Open Monthly Spreadsheet Sheet</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- 4. Recent Governance & Audit Log -->
    <div v-if="stats?.recentAuditLogs?.length" class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Recent System & Audit Activity</h3>
          <p class="text-xs text-slate-400">Chronological security and attendance event trail</p>
        </div>
        <NuxtLink to="/audit" class="text-xs font-semibold text-brand-600 hover:underline">
          View All Logs →
        </NuxtLink>
      </div>

      <div class="divide-y divide-slate-100 dark:divide-slate-700/60">
        <div
          v-for="log in stats.recentAuditLogs"
          :key="log.id"
          class="py-3 flex items-center justify-between text-xs"
        >
          <div class="flex items-center space-x-3">
            <span class="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {{ log.entityType }}
            </span>
            <span class="font-semibold text-slate-800 dark:text-white">{{ log.action }}</span>
            <span class="text-slate-400">by {{ log.userName }}</span>
          </div>
          <span class="text-slate-400 font-mono text-[11px]">{{ formatTimeAgo(log.timestamp) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime.js'
import {
  Clock as ClockIcon,
  CheckCircle as CheckCircleIcon,
  Coffee as CoffeeIcon,
  AlertTriangle as AlertTriangleIcon,
  Table as TableIcon
} from 'lucide-vue-next'

dayjs.extend(relativeTime)

const { user } = useAuth()
const stats = ref<any>(null)
const loading = ref(false)

const formatTimeAgo = (iso: string) => {
  return dayjs(iso).fromNow()
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await $fetch('/api/dashboard/stats')
    stats.value = data
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
})
</script>
