<template>
  <div class="space-y-8">
    <!-- Page Header -->
    <div class="flex items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">My Attendance Workstation</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Clock in, manage breaks, and track your daily scheduled work hours.</p>
      </div>

      <button
        @click="showCorrectionModal = true"
        class="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 transition-colors"
      >
        <EditIcon class="w-3.5 h-3.5" />
        <span>Request Correction</span>
      </button>
    </div>

    <!-- 1. The Interactive Attendance Punch Card -->
    <AttendancePunchCard
      v-if="todayState"
      :today-state="todayState"
      @refresh="fetchTodayState"
    />

    <!-- 2. Today's Event History & Work Sessions -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Work Sessions Timeline -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-1">
            <h3 class="text-sm font-bold text-slate-800 dark:text-white">Today's Work Sessions</h3>
            <span v-if="todayState?.attendanceDay?.workSessions?.length" class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {{ todayState.attendanceDay.workSessions.length }} session{{ todayState.attendanceDay.workSessions.length > 1 ? 's' : '' }}
            </span>
          </div>
          <p class="text-xs text-slate-400 mb-4">Official sessions and accumulated work intervals for today</p>

          <div v-if="!todayState?.attendanceDay?.workSessions?.length" class="py-8 text-center text-xs text-slate-400 italic">
            No work session recorded yet today. Click "Check In" above to begin.
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="ws in todayState.attendanceDay.workSessions"
              :key="ws.id"
              :class="[
                'p-4 rounded-2xl border transition-all flex items-center justify-between',
                ws.status === 'ACTIVE'
                  ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900/50'
                  : 'border-slate-200/60 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30'
              ]"
            >
              <div>
                <div class="font-bold text-xs text-slate-800 dark:text-white flex items-center gap-1.5">
                  <span>Session #{{ ws.sessionNumber }}</span>
                  <span v-if="ws.status === 'ACTIVE'" class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                    Active
                  </span>
                </div>
                <div class="text-[11px] text-slate-400 mt-0.5">
                  Check-in: {{ formatTime(ws.checkInTime) }} • Check-out: {{ ws.checkOutTime ? formatTime(ws.checkOutTime) : 'Active now' }}
                </div>
              </div>
              <div class="text-right">
                <span class="font-mono font-bold text-xs text-slate-700 dark:text-slate-200">
                  <template v-if="ws.status === 'ACTIVE'">
                    In Progress
                  </template>
                  <template v-else>
                    {{ ws.durationMinutes || 0 }} mins
                  </template>
                </span>
                <div :class="['text-[10px] font-semibold', ws.status === 'ACTIVE' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500']">
                  {{ ws.status }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Summary Footer Bar -->
        <div v-if="todayState?.attendanceDay?.workSessions?.length" class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Total Work Recorded:</span>
          <span class="font-bold text-slate-800 dark:text-slate-200">
            {{ formatMinutesToHours(todayState.attendanceDay.netWorkMinutes || todayState.attendanceDay.totalWorkMinutes || 0) }}
          </span>
        </div>
      </div>

      <!-- Break Sessions Timeline -->
      <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6">
        <h3 class="text-sm font-bold text-slate-800 dark:text-white mb-1">Today's Breaks & Events</h3>
        <p class="text-xs text-slate-400 mb-4">Lunch, refreshment, and pause/resume intervals</p>

        <div v-if="!todayState?.attendanceDay?.breakSessions?.length" class="py-8 text-center text-xs text-slate-400 italic">
          No breaks taken yet today.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="bs in todayState.attendanceDay.breakSessions"
            :key="bs.id"
            class="p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30"
          >
            <div class="flex items-center justify-between">
              <div>
                <span class="font-bold text-xs text-slate-800 dark:text-white">{{ bs.breakType }}</span>
                <span class="text-[10px] text-slate-400 ml-1.5">({{ bs.isPaid ? 'Paid' : 'Unpaid' }})</span>
              </div>
              <StatusBadge :status="bs.status" />
            </div>

            <div class="mt-2 text-xs flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Counted: <strong class="text-slate-800 dark:text-slate-200 font-mono">{{ bs.totalCountedMinutes }}m</strong></span>
              <span v-if="bs.totalPausedMinutes > 0">Paused: {{ bs.totalPausedMinutes }}m</span>
              <span v-if="bs.overrunMinutes > 0" class="text-rose-500 font-semibold">Overrun: +{{ bs.overrunMinutes }}m</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Correction Request Modal -->
    <CorrectionRequestModal
      v-if="showCorrectionModal"
      @close="showCorrectionModal = false"
      @success="fetchTodayState"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { Edit as EditIcon } from 'lucide-vue-next'

dayjs.extend(utc)

const todayState = ref<any>(null)
const showCorrectionModal = ref(false)

const formatTime = (iso?: string | null) => {
  if (!iso) return 'In Progress'
  return dayjs.utc(iso).format('HH:mm')
}

const formatMinutesToHours = (mins: number) => {
  if (!mins) return '0h 00m'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

const fetchTodayState = async () => {
  try {
    const data = await $fetch('/api/attendance/today')
    todayState.value = data
  } catch (err) {
    console.error(err)
  }
}

onMounted(() => {
  fetchTodayState()
})
</script>
