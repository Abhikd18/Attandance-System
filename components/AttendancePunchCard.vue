<template>
  <div class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 lg:p-8 space-y-6">
    <!-- Header with Today's Date, Session Counts, and Current Status -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 dark:border-slate-700/60 gap-4">
      <div>
        <div class="flex items-center space-x-2 text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
          <CalendarIcon class="w-4 h-4" />
          <span>{{ todayFormatted }}</span>
        </div>
        <h2 class="text-xl font-bold text-slate-800 dark:text-white mt-1">Attendance Workstation</h2>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Sessions Worked Today Counter Badge -->
        <div class="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold">
          <HistoryIcon class="w-3.5 h-3.5 text-brand-500" />
          <span>Worked Today: <strong>{{ totalSessionsCount }} time{{ totalSessionsCount !== 1 ? 's' : '' }}</strong></span>
        </div>

        <div class="flex items-center space-x-2">
          <span class="text-xs text-slate-500 dark:text-slate-400">Status:</span>
          <StatusBadge :status="currentWorkStatus" :label="statusDisplayLabel" />
        </div>
      </div>
    </div>

    <!-- Active Timer Displays (3 KPI Cards) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- 1. Cumulative Total Work Time Timer (Adds all previous sessions + live current session) -->
      <div
        :class="[
          'rounded-2xl p-5 border flex flex-col justify-between transition-all duration-300',
          activeWorkSession
            ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/40 shadow-sm'
            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800'
        ]"
      >
        <div class="flex items-center justify-between text-xs font-medium">
          <span class="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
            <ClockIcon class="w-4 h-4 text-emerald-500" />
            <span>Cumulative Work Time</span>
          </span>
          <span
            v-if="activeWorkSession"
            class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 dark:bg-emerald-900/60 dark:text-emerald-300 px-2 py-0.5 rounded-full"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            Session #{{ activeWorkSession.sessionNumber }} Live
          </span>
          <span
            v-else-if="completedSessionsCount > 0"
            class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-full"
          >
            {{ completedSessionsCount }} Completed
          </span>
        </div>

        <!-- Big Bold Timer Counter -->
        <div class="my-4">
          <div class="font-mono text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {{ cumulativeTimerFormatted }}
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            <template v-if="activeWorkSession">
              Current Session: <strong>{{ currentSessionTimerFormatted }}</strong>
              <span v-if="completedSessionsCount > 0" class="text-slate-400"> (+ {{ formatMinutesToHours(completedWorkMinutes) }} prev)</span>
            </template>
            <template v-else-if="completedSessionsCount > 0">
              ✓ Logged {{ formatMinutesToHours(todayNetMinutes) }} across {{ completedSessionsCount }} session{{ completedSessionsCount > 1 ? 's' : '' }}
            </template>
            <template v-else>
              No active session yet. Click Check In to start.
            </template>
          </p>
        </div>

        <!-- Bottom details bar -->
        <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800">
          <span>Today Total Logged:</span>
          <span class="font-bold text-slate-700 dark:text-slate-200">{{ formatMinutesToHours(todayNetMinutes) }}</span>
        </div>
      </div>

      <!-- 2. Break Session Timer -->
      <div
        :class="[
          'rounded-2xl p-5 border flex flex-col justify-between transition-all duration-300',
          activeBreakSession
            ? (activeBreakSession.isPaused ? 'bg-amber-50/60 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40' : 'bg-brand-50/60 border-brand-200 dark:bg-brand-950/20 dark:border-brand-900/40')
            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800'
        ]"
      >
        <div class="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span class="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
            <CoffeeIcon class="w-4 h-4 text-amber-500" />
            <span>Break Duration ({{ activeBreakSession?.breakType || 'LUNCH' }})</span>
          </span>
          <span v-if="activeBreakSession?.isPaused" class="text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded">
            PAUSED
          </span>
          <span v-else-if="activeBreakSession" class="text-[10px] font-bold uppercase tracking-wider text-brand-600 bg-brand-100 dark:bg-brand-900/60 px-2 py-0.5 rounded">
            LIVE
          </span>
        </div>
        <div class="my-4">
          <div class="font-mono text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {{ breakTimerFormatted }}
          </div>
          <p class="text-xs text-slate-400 mt-1">
            Standard Lunch Allowance: {{ policy?.lunchDurationMinutes || 50 }} mins (Unpaid)
          </p>
        </div>
        <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800">
          <span>Total Break Taken Today:</span>
          <span class="font-semibold text-slate-700 dark:text-slate-200">{{ formatMinutesToHours(todayBreakMinutes) }}</span>
        </div>
      </div>

      <!-- 3. Target Work Schedule & Progress -->
      <div class="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-5 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
        <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
          <span class="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <TargetIcon class="w-4 h-4 text-brand-500" />
            <span>Daily Target</span>
          </span>
          <span class="text-[10px] font-bold text-slate-400">
            {{ Math.min(100, Math.round((todayNetMinutes / ((policy?.standardWorkingHours || 8) * 60)) * 100)) }}% Done
          </span>
        </div>
        <div class="my-4">
          <div class="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {{ policy?.standardWorkingHours || 8.0 }}h <span class="text-xs text-slate-400 font-normal">/ day</span>
          </div>
          <!-- Progress Bar -->
          <div class="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-2.5">
            <div
              class="bg-brand-600 h-full rounded-full transition-all duration-500"
              :style="{ width: `${Math.min(100, (todayNetMinutes / ((policy?.standardWorkingHours || 8) * 60)) * 100)}%` }"
            />
          </div>
        </div>
        <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800">
          <span>Remaining to {{ policy?.standardWorkingHours || 8.0 }}h:</span>
          <span class="font-semibold text-brand-600 dark:text-brand-400">{{ remainingHoursText }}</span>
        </div>
      </div>
    </div>

    <!-- Interactive Punch & Break Controls -->
    <div class="pt-4 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-4">
      <!-- Left side: Check-in / Check-out button -->
      <div class="flex flex-wrap items-center gap-3">
        <!-- If No Active Session: Check In (or Check In Again) -->
        <button
          v-if="!activeWorkSession"
          :disabled="actionLoading"
          @click="handleCheckIn"
          class="flex items-center space-x-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-sm hover:shadow shadow-emerald-500/20 disabled:opacity-50"
        >
          <LogInIcon class="w-4 h-4" />
          <span>{{ actionLoading ? 'Processing...' : (totalSessionsCount > 0 ? `Check In Again (Session #${totalSessionsCount + 1})` : 'Check In') }}</span>
        </button>

        <!-- If Active Session: Check Out -->
        <button
          v-else
          :disabled="actionLoading"
          @click="handleCheckOut"
          class="flex items-center space-x-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] transition-all shadow-sm hover:shadow shadow-rose-500/20 disabled:opacity-50"
        >
          <LogOutIcon class="w-4 h-4" />
          <span>{{ actionLoading ? 'Processing...' : `Check Out (End Session #${activeWorkSession.sessionNumber})` }}</span>
        </button>

        <!-- Subtext indicator next to buttons -->
        <span v-if="activeWorkSession" class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Session #{{ activeWorkSession.sessionNumber }} running ({{ currentSessionTimerFormatted }})</span>
        </span>
        <span v-else-if="totalSessionsCount > 0" class="text-xs text-slate-400">
          You have checked in {{ totalSessionsCount }} time{{ totalSessionsCount > 1 ? 's' : '' }} today. Click above to resume work.
        </span>
      </div>

      <!-- Right side: Break Controls -->
      <div v-if="activeWorkSession" class="flex flex-wrap items-center gap-2.5">
        <!-- If No Active Break: Start Break Button -->
        <button
          v-if="!activeBreakSession"
          :disabled="actionLoading"
          @click="showBreakModal = true"
          class="flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium text-xs text-slate-700 bg-white dark:bg-slate-700 dark:text-slate-100 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 active:scale-95 transition-all shadow-sm"
        >
          <CoffeeIcon class="w-4 h-4 text-amber-500" />
          <span>Start Break</span>
        </button>

        <!-- If Break Active: Pause / Resume & End Controls -->
        <template v-else>
          <button
            v-if="!activeBreakSession.isPaused"
            :disabled="actionLoading"
            @click="handlePauseBreak"
            class="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl font-medium text-xs text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 active:scale-95 transition-all"
          >
            <PauseIcon class="w-3.5 h-3.5" />
            <span>Pause Break</span>
          </button>

          <button
            v-else
            :disabled="actionLoading"
            @click="handleResumeBreak"
            class="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl font-medium text-xs text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 active:scale-95 transition-all"
          >
            <PlayIcon class="w-3.5 h-3.5" />
            <span>Resume Break</span>
          </button>

          <button
            :disabled="actionLoading"
            @click="handleEndBreak"
            class="flex items-center space-x-1.5 px-4 py-2 rounded-xl font-medium text-xs text-white bg-slate-800 dark:bg-slate-600 hover:bg-slate-900 dark:hover:bg-slate-500 active:scale-95 transition-all"
          >
            <CheckSquareIcon class="w-3.5 h-3.5" />
            <span>End Break</span>
          </button>
        </template>
      </div>
    </div>

    <!-- 4. Today's Work Sessions Breakdown (How Many Times Worked & Individual Session Durations) -->
    <div v-if="allWorkSessions.length > 0" class="pt-5 border-t border-slate-100 dark:border-slate-700/60">
      <div class="flex items-center justify-between mb-3">
        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <HistoryIcon class="w-3.5 h-3.5 text-brand-500" />
          <span>Today's Work Sessions Log ({{ allWorkSessions.length }} Session{{ allWorkSessions.length > 1 ? 's' : '' }})</span>
        </h4>
        <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          Accumulated: {{ formatMinutesToHours(todayNetMinutes) }}
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="ws in allWorkSessions"
          :key="ws.id"
          :class="[
            'p-3.5 rounded-2xl border transition-all text-xs flex flex-col justify-between',
            ws.status === 'ACTIVE'
              ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-950/30 dark:border-emerald-800'
              : 'bg-slate-50/80 border-slate-200/70 dark:bg-slate-900/40 dark:border-slate-700/70'
          ]"
        >
          <div class="flex items-center justify-between pb-2 border-b border-slate-200/40 dark:border-slate-700/40">
            <span class="font-bold text-slate-800 dark:text-white">Session #{{ ws.sessionNumber }}</span>
            <span
              v-if="ws.status === 'ACTIVE'"
              class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 flex items-center gap-1"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              In Progress
            </span>
            <span
              v-else
              class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200/60 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              Completed
            </span>
          </div>

          <div class="py-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <div>Check In: <strong class="text-slate-700 dark:text-slate-200">{{ formatTime(ws.checkInTime) }}</strong></div>
            <div>
              Check Out:
              <strong class="text-slate-700 dark:text-slate-200">
                {{ ws.checkOutTime ? formatTime(ws.checkOutTime) : 'Active Now' }}
              </strong>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-200/40 dark:border-slate-700/40 flex items-center justify-between">
            <span class="text-slate-400">Duration:</span>
            <span class="font-mono font-bold text-slate-800 dark:text-white">
              <template v-if="ws.status === 'ACTIVE'">
                {{ currentSessionTimerFormatted }}
              </template>
              <template v-else>
                {{ ws.durationMinutes || 0 }} min{{ ws.durationMinutes === 1 ? '' : 's' }}
              </template>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Start Break Modal -->
    <div v-if="showBreakModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700">
        <h3 class="text-lg font-bold text-slate-800 dark:text-white">Start a Break</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Select the type of break you wish to begin.</p>

        <div class="grid grid-cols-2 gap-3 my-5">
          <button
            v-for="b in breakTypes"
            :key="b.value"
            @click="selectedBreakType = b.value"
            :class="[
              'p-3.5 rounded-2xl border text-left transition-all',
              selectedBreakType === b.value
                ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
            ]"
          >
            <div class="font-semibold text-sm">{{ b.label }}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">{{ b.sub }}</div>
          </button>
        </div>

        <div class="flex items-center justify-end space-x-3 pt-2">
          <button
            @click="showBreakModal = false"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            :disabled="actionLoading"
            @click="handleStartBreak"
            class="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm"
          >
            {{ actionLoading ? 'Starting...' : 'Confirm Break' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import {
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Coffee as CoffeeIcon,
  Target as TargetIcon,
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  Pause as PauseIcon,
  Play as PlayIcon,
  CheckSquare as CheckSquareIcon,
  History as HistoryIcon
} from 'lucide-vue-next'

dayjs.extend(utc)

const props = defineProps<{
  todayState: any
}>()

const emit = defineEmits(['refresh'])

const actionLoading = ref(false)
const showBreakModal = ref(false)
const selectedBreakType = ref<'LUNCH' | 'TEA_COFFEE' | 'PERSONAL' | 'REST'>('LUNCH')

const breakTypes = [
  { value: 'LUNCH', label: 'Lunch Break', sub: 'Standard 50m allowance (Unpaid)' },
  { value: 'TEA_COFFEE', label: 'Tea / Coffee', sub: 'Short refreshment' },
  { value: 'PERSONAL', label: 'Personal Break', sub: 'Personal errand' },
  { value: 'REST', label: 'Rest Break', sub: 'Quick stretch & rest' }
]

// State extracted from props
const activeWorkSession = computed(() => props.todayState?.activeWorkSession || null)
const activeBreakSession = computed(() => props.todayState?.activeBreakSession || null)
const attendanceDay = computed(() => props.todayState?.attendanceDay || null)
const policy = computed(() => props.todayState?.policy || null)

// All sessions for today sorted by sessionNumber ascending
const allWorkSessions = computed(() => {
  const sessions = props.todayState?.attendanceDay?.workSessions || []
  return [...sessions].sort((a: any, b: any) => (a.sessionNumber || 0) - (b.sessionNumber || 0))
})

const totalSessionsCount = computed(() => allWorkSessions.value.length)

// Completed sessions (those that have a checkOutTime)
const completedSessions = computed(() => {
  return allWorkSessions.value.filter((s: any) => s.status === 'COMPLETED' && s.checkOutTime)
})

const completedSessionsCount = computed(() => completedSessions.value.length)

// Sum of elapsed seconds from all completed work sessions
const completedSessionsSeconds = computed(() => {
  let sec = 0
  for (const s of completedSessions.value) {
    if (s.checkInTime && s.checkOutTime) {
      const ms = Math.max(0, new Date(s.checkOutTime).getTime() - new Date(s.checkInTime).getTime())
      sec += Math.floor(ms / 1000)
    }
  }
  return sec
})

// Sum of minutes from completed sessions
const completedWorkMinutes = computed(() => {
  return completedSessions.value.reduce((acc: number, s: any) => acc + (s.durationMinutes || 0), 0)
})

const todayFormatted = computed(() => dayjs.utc().format('dddd, MMMM D, YYYY'))

// Real-time second counters
const currentSessionSeconds = ref(0)
const totalCumulativeSeconds = ref(0)
const breakSeconds = ref(0)
let ticker: any = null

const updateTimers = () => {
  const nowMs = Date.now()

  // 1. Current Active Work Session elapsed seconds
  if (activeWorkSession.value?.checkInTime) {
    const inMs = new Date(activeWorkSession.value.checkInTime).getTime()
    currentSessionSeconds.value = Math.max(0, Math.floor((nowMs - inMs) / 1000))
  } else {
    currentSessionSeconds.value = 0
  }

  // 2. Cumulative Total Work Time (completed sessions + active session)
  totalCumulativeSeconds.value = completedSessionsSeconds.value + currentSessionSeconds.value

  // 3. Break elapsed seconds
  if (activeBreakSession.value) {
    if (activeBreakSession.value.isPaused) {
      breakSeconds.value = (activeBreakSession.value.totalCountedMinutes || 0) * 60
    } else {
      const startMs = new Date(activeBreakSession.value.startTime).getTime()
      breakSeconds.value = Math.max(0, Math.floor((nowMs - startMs) / 1000))
    }
  } else {
    breakSeconds.value = 0
  }
}

onMounted(() => {
  updateTimers()
  ticker = setInterval(updateTimers, 1000)
})

onUnmounted(() => {
  if (ticker) clearInterval(ticker)
})

const formatSeconds = (sec: number) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Cumulative timer: shows all completed sessions time + running session time
const cumulativeTimerFormatted = computed(() => formatSeconds(totalCumulativeSeconds.value))

// Current active session timer
const currentSessionTimerFormatted = computed(() => formatSeconds(currentSessionSeconds.value))

// Break timer
const breakTimerFormatted = computed(() => formatSeconds(breakSeconds.value))

const formatTime = (iso: string) => {
  if (!iso) return '-'
  return dayjs.utc(iso).format('HH:mm')
}

const formatMinutesToHours = (mins: number) => {
  if (!mins) return '0h 00m'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

const todayNetMinutes = computed(() => {
  // If active session is running, show recorded completed minutes + active elapsed minutes
  const activeMinutes = Math.floor(currentSessionSeconds.value / 60)
  const recorded = attendanceDay.value?.netWorkMinutes || completedWorkMinutes.value
  return Math.max(recorded, completedWorkMinutes.value + activeMinutes)
})

const todayBreakMinutes = computed(() => attendanceDay.value?.totalBreakMinutes || 0)

const remainingHoursText = computed(() => {
  const targetMins = (policy.value?.standardWorkingHours || 8) * 60
  const doneMins = todayNetMinutes.value
  const diff = targetMins - doneMins
  if (diff <= 0) return 'Target Achieved! 🎉'
  return `${Math.floor(diff / 60)}h ${diff % 60}m remaining`
})

const currentWorkStatus = computed(() => {
  if (activeBreakSession.value) {
    return activeBreakSession.value.isPaused ? 'PAUSED' : 'ACTIVE'
  }
  if (activeWorkSession.value) {
    return 'PRESENT'
  }
  if (totalSessionsCount.value > 0) {
    return 'COMPLETED'
  }
  return 'DEFAULT'
})

const statusDisplayLabel = computed(() => {
  if (activeBreakSession.value) {
    return activeBreakSession.value.isPaused
      ? `On ${activeBreakSession.value.breakType} (Paused)`
      : `On ${activeBreakSession.value.breakType}`
  }
  if (activeWorkSession.value) {
    return `Working (Session #${activeWorkSession.value.sessionNumber})`
  }
  if (totalSessionsCount.value > 0) {
    return `Checked Out (${totalSessionsCount.value} session${totalSessionsCount.value > 1 ? 's' : ''} done)`
  }
  return 'Not Checked In'
})

const { confirm, alert, prompt } = useDialog()
const toast = useToast()

// Actions
const handleCheckIn = async () => {
  actionLoading.value = true
  try {
    await $fetch('/api/attendance/check-in', { method: 'POST' })
    toast.success('Successfully checked in! Work session is now running.')
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}

const handleCheckOut = async () => {
  const sessionNum = activeWorkSession.value?.sessionNumber || 1
  const confirmed = await confirm({
    title: `Check Out Session #${sessionNum}`,
    message: `Are you sure you want to check out of Session #${sessionNum}? Your worked time will be accurately saved to today's cumulative total.`,
    confirmText: 'Check Out Now',
    cancelText: 'Keep Working',
    type: 'danger'
  })
  if (!confirmed) return

  actionLoading.value = true
  try {
    const res: any = await $fetch('/api/attendance/check-out', { method: 'POST' })
    const mins = res?.closedSession?.durationMinutes || 0
    toast.success(`Session #${sessionNum} completed (${mins}m recorded). Great job!`)
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}

const handleStartBreak = async () => {
  actionLoading.value = true
  try {
    await $fetch('/api/attendance/break/start', {
      method: 'POST',
      body: { breakType: selectedBreakType.value }
    })
    showBreakModal.value = false
    toast.info(`Break started (${selectedBreakType.value}).`)
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}

const handlePauseBreak = async () => {
  if (!activeBreakSession.value) return
  actionLoading.value = true
  try {
    await $fetch('/api/attendance/break/pause', {
      method: 'POST',
      body: { breakSessionId: activeBreakSession.value.id }
    })
    toast.info('Break paused.')
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}

const handleResumeBreak = async () => {
  if (!activeBreakSession.value) return
  actionLoading.value = true
  try {
    await $fetch('/api/attendance/break/resume', {
      method: 'POST',
      body: { breakSessionId: activeBreakSession.value.id }
    })
    toast.info('Break resumed.')
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}

const handleEndBreak = async () => {
  if (!activeBreakSession.value) return
  actionLoading.value = true
  try {
    await $fetch('/api/attendance/break/end', {
      method: 'POST',
      body: { breakSessionId: activeBreakSession.value.id }
    })
    toast.success('Break ended. Resuming work.')
    emit('refresh')
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  } finally {
    actionLoading.value = false
  }
}
</script>
