<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
    <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
      <!-- Modal Header -->
      <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-full bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
            {{ employee.firstName[0] }}{{ employee.lastName[0] }}
          </div>
          <div>
            <h3 class="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <span>{{ employee.fullName }}</span>
              <span class="text-xs font-mono font-normal text-slate-400">({{ employee.employeeId }})</span>
            </h3>
            <p class="text-xs text-slate-400">{{ employee.departmentName }} • {{ day.date }}</p>
          </div>
        </div>

        <button
          @click="$emit('close')"
          class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Modal Body -->
      <div class="p-6 overflow-y-auto space-y-6">
        <!-- Status & High-level Metrics -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <span class="text-[10px] uppercase font-bold text-slate-400">Status</span>
            <div class="mt-1">
              <StatusBadge :status="day.status" />
            </div>
          </div>
          <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <span class="text-[10px] uppercase font-bold text-slate-400">Net Working Time</span>
            <div class="mt-1 font-mono font-bold text-sm text-slate-800 dark:text-slate-100">
              {{ day.displayHours }}
            </div>
          </div>
          <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <span class="text-[10px] uppercase font-bold text-slate-400">Unpaid Break</span>
            <div class="mt-1 font-mono font-bold text-sm text-amber-600 dark:text-amber-400">
              {{ day.unpaidBreakMinutes || 0 }}m
            </div>
          </div>
          <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
            <span class="text-[10px] uppercase font-bold text-slate-400">Overtime</span>
            <div class="mt-1 font-mono font-bold text-sm text-purple-600 dark:text-purple-400">
              {{ day.overtimeMinutes || 0 }}m
            </div>
          </div>
        </div>

        <!-- Detailed timeline from server -->
        <div v-if="loadingDetails" class="py-8 text-center text-xs text-slate-400">
          Loading detailed session records...
        </div>

        <template v-else-if="details">
          <!-- Work Sessions -->
          <div>
            <h4 class="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2.5">Work Sessions</h4>
            <div v-if="!details.attendanceDay?.workSessions?.length" class="text-xs text-slate-400 italic">
              No check-in recorded for this day.
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="ws in details.attendanceDay.workSessions"
                :key="ws.id"
                class="p-3 rounded-xl border border-slate-200/70 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs"
              >
                <div>
                  <div class="font-semibold text-slate-700 dark:text-slate-200">
                    Session #{{ ws.sessionNumber }} ({{ ws.status }})
                  </div>
                  <div class="text-[11px] text-slate-400 mt-0.5">
                    In: {{ formatTime(ws.checkInTime) }} • Out: {{ formatTime(ws.checkOutTime) }}
                  </div>
                </div>
                <div class="font-mono font-bold text-slate-700 dark:text-slate-200">
                  {{ ws.durationMinutes || 0 }} mins
                </div>
              </div>
            </div>
          </div>

          <!-- Break Sessions & Pause/Resume Events -->
          <div>
            <h4 class="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2.5">Break Sessions & Events</h4>
            <div v-if="!details.attendanceDay?.breakSessions?.length" class="text-xs text-slate-400 italic">
              No breaks taken during this day.
            </div>
            <div v-else class="space-y-2.5">
              <div
                v-for="bs in details.attendanceDay.breakSessions"
                :key="bs.id"
                class="p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30"
              >
                <div class="flex items-center justify-between text-xs font-semibold">
                  <span class="text-slate-800 dark:text-slate-200">
                    {{ bs.breakType }} Break ({{ bs.isPaid ? 'Paid' : 'Unpaid' }})
                  </span>
                  <span class="font-mono text-amber-600 dark:text-amber-400">
                    Counted: {{ bs.totalCountedMinutes }}m (Paused: {{ bs.totalPausedMinutes }}m)
                  </span>
                </div>

                <!-- Event sequence (Start, Pause, Resume, End) -->
                <div v-if="bs.events?.length" class="mt-2.5 pt-2 border-t border-slate-200/40 dark:border-slate-700/60 space-y-1">
                  <div
                    v-for="ev in bs.events"
                    :key="ev.id"
                    class="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between"
                  >
                    <span>Event: <strong class="uppercase text-slate-700 dark:text-slate-300">{{ ev.eventType }}</strong></span>
                    <span class="font-mono">{{ formatTime(ev.timestamp) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Audit Log History -->
          <div v-if="details.auditHistory?.length">
            <h4 class="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">Audit Trail</h4>
            <div class="space-y-1.5 max-h-36 overflow-y-auto">
              <div
                v-for="al in details.auditHistory"
                :key="al.id"
                class="text-[10px] text-slate-400 flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800"
              >
                <span>{{ al.action }}</span>
                <span>{{ formatDateTime(al.timestamp) }}</span>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- Modal Footer -->
      <div class="p-4 border-t border-slate-100 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-900/40 flex justify-end">
        <button
          @click="$emit('close')"
          class="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors shadow-sm"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { X as XIcon } from 'lucide-vue-next'

dayjs.extend(utc)

const props = defineProps<{
  employee: any
  day: any
}>()

defineEmits(['close'])

const loadingDetails = ref(false)
const details = ref<any>(null)

const formatTime = (iso?: string | null) => {
  if (!iso) return '-'
  return dayjs.utc(iso).format('HH:mm')
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-'
  return dayjs.utc(iso).format('MMM DD, HH:mm:ss')
}

onMounted(async () => {
  if (props.day.attendanceDayId) {
    loadingDetails.value = true
    try {
      const data = await $fetch<any>(`/api/attendance/day/${props.day.attendanceDayId}`)
      details.value = data
    } catch (e) {
      console.error(e)
    } finally {
      loadingDetails.value = false
    }
  }
})
</script>
