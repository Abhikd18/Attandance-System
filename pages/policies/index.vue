<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Attendance & Break Policies</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure office hours, late grace periods, and 50-minute lunch rules with immutable version snapshots.
        </p>
      </div>
    </div>

    <!-- Policy Cards -->
    <div class="space-y-6">
      <div
        v-for="policy in policies"
        :key="policy.id"
        class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 lg:p-8 space-y-6"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700">
          <div>
            <div class="flex items-center space-x-2">
              <h3 class="text-lg font-bold text-slate-800 dark:text-white">{{ policy.name }}</h3>
              <span class="px-2.5 py-0.5 rounded text-[10px] font-bold bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                Active Snapshot: v{{ policy.currentVersion }}
              </span>
              <span v-if="policy.isDefault" class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                Default Policy
              </span>
            </div>
            <p class="text-xs text-slate-400 mt-1">{{ policy.description || 'Corporate wide policy' }}</p>
          </div>

          <button
            @click="openEditModal(policy)"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
          >
            Update Policy (New Snapshot)
          </button>
        </div>

        <!-- Current Rules Grid -->
        <div v-if="policy.latestVersion" class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50">
            <span class="text-[10px] uppercase font-bold text-slate-400">Standard Daily Hours</span>
            <div class="font-bold text-slate-800 dark:text-white mt-0.5">{{ policy.latestVersion.standardWorkingHours }}h / day</div>
            <div class="text-[10px] text-slate-400 mt-1">Expected: {{ policy.latestVersion.expectedCheckIn }} - {{ policy.latestVersion.expectedCheckOut }}</div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50">
            <span class="text-[10px] uppercase font-bold text-slate-400">Late Grace Period</span>
            <div class="font-bold text-amber-600 dark:text-amber-400 mt-0.5">{{ policy.latestVersion.lateArrivalGraceMinutes }} minutes</div>
            <div class="text-[10px] text-slate-400 mt-1">Late counted past cutoff</div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50">
            <span class="text-[10px] uppercase font-bold text-slate-400">Lunch Break Allowance</span>
            <div class="font-bold text-slate-800 dark:text-white mt-0.5">{{ policy.latestVersion.lunchDurationMinutes }} mins ({{ policy.latestVersion.isLunchPaid ? 'Paid' : 'Unpaid' }})</div>
            <div class="text-[10px] text-slate-400 mt-1">Pause timer: {{ policy.latestVersion.allowBreakPause ? 'Allowed' : 'Disabled' }}</div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50">
            <span class="text-[10px] uppercase font-bold text-slate-400">Overtime Threshold</span>
            <div class="font-bold text-purple-600 dark:text-purple-400 mt-0.5">{{ Math.round(policy.latestVersion.overtimeThresholdMinutes / 60) }}h ({{ policy.latestVersion.overtimeThresholdMinutes }}m)</div>
            <div class="text-[10px] text-slate-400 mt-1">Half-day threshold: {{ policy.latestVersion.halfDayThresholdMinutes }}m</div>
          </div>
        </div>

        <!-- Snapshot History Section -->
        <div>
          <h4 class="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Policy Version Audit Trail</h4>
          <div class="space-y-2">
            <div
              v-for="v in policy.history"
              :key="v.id"
              class="p-3 rounded-xl border border-slate-200/60 dark:border-slate-700 text-xs flex items-center justify-between"
            >
              <div>
                <span class="font-bold text-slate-800 dark:text-white">v{{ v.version }}</span>
                <span class="text-slate-400 ml-2">Effective From: {{ formatDate(v.effectiveFrom) }}</span>
                <span class="text-slate-500 ml-3 italic">"{{ v.changeReason || 'Initial version' }}"</span>
              </div>
              <span class="text-[11px] font-mono text-slate-400">Lunch: {{ v.lunchDurationMinutes }}m • Grace: {{ v.lateArrivalGraceMinutes }}m</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Policy Modal -->
    <div v-if="editingPolicy" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Update: {{ editingPolicy.name }}</h3>
          <button @click="editingPolicy = null" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
            <XIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSavePolicy" class="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Policy Name</label>
            <input v-model="form.name" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Expected Check-In</label>
              <input v-model="form.expectedCheckIn" required placeholder="09:30" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Expected Check-Out</label>
              <input v-model="form.expectedCheckOut" required placeholder="18:30" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Late Grace Period (Minutes)</label>
              <input v-model.number="form.lateArrivalGraceMinutes" type="number" min="0" max="60" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Lunch Break Allowance (Minutes)</label>
              <input v-model.number="form.lunchDurationMinutes" type="number" min="10" max="120" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Overtime Threshold (Minutes)</label>
              <input v-model.number="form.overtimeThresholdMinutes" type="number" min="60" max="720" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Half-Day Threshold (Minutes)</label>
              <input v-model.number="form.halfDayThresholdMinutes" type="number" min="60" max="480" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
            </div>
          </div>

          <div class="flex items-center space-x-4 pt-2">
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.isLunchPaid" class="rounded text-brand-600" />
              <span class="font-semibold text-slate-700 dark:text-slate-300">Paid Lunch Break</span>
            </label>
            <label class="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" v-model="form.allowBreakPause" class="rounded text-brand-600" />
              <span class="font-semibold text-slate-700 dark:text-slate-300">Allow Pause / Resume</span>
            </label>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason for New Snapshot Version</label>
            <textarea v-model="form.changeReason" rows="2" placeholder="e.g. Adjusted lunch break duration per executive HR committee..." class="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"></textarea>
          </div>

          <div class="pt-2 flex justify-end space-x-3">
            <button type="button" @click="editingPolicy = null" class="px-4 py-2 font-semibold text-slate-600 rounded-xl">Cancel</button>
            <button type="submit" class="px-5 py-2.5 font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm">Save as New Version</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const toast = useToast()
import dayjs from 'dayjs'
import { X as XIcon } from 'lucide-vue-next'

const policies = ref<any[]>([])
const editingPolicy = ref<any>(null)

const form = ref({
  name: '',
  description: '',
  standardWorkingHours: 8.0,
  workdays: 'MON,TUE,WED,THU,FRI',
  expectedCheckIn: '09:30',
  expectedCheckOut: '18:30',
  lateArrivalGraceMinutes: 10,
  earlyDepartureThresholdMinutes: 15,
  requiredDailyWorkMinutes: 480,
  lunchDurationMinutes: 50,
  isLunchPaid: false,
  allowBreakPause: true,
  maxTotalBreakMinutes: 90,
  overtimeThresholdMinutes: 480,
  halfDayThresholdMinutes: 240,
  allowMultipleSessions: true,
  allowSelfCorrection: true,
  requireApprovalForCorrection: true,
  changeReason: ''
})

const formatDate = (iso: string) => {
  if (!iso) return '-'
  return dayjs(iso).format('MMM DD, YYYY')
}

const fetchPolicies = async () => {
  try {
    const data = await $fetch<{ policies: any[] }>('/api/policies')
    policies.value = data.policies || []
  } catch (e) {
    console.error(e)
  }
}

const openEditModal = (p: any) => {
  editingPolicy.value = p
  const v = p.latestVersion || {}
  form.value = {
    name: p.name,
    description: p.description || '',
    standardWorkingHours: v.standardWorkingHours || 8.0,
    workdays: v.workdays || 'MON,TUE,WED,THU,FRI',
    expectedCheckIn: v.expectedCheckIn || '09:30',
    expectedCheckOut: v.expectedCheckOut || '18:30',
    lateArrivalGraceMinutes: v.lateArrivalGraceMinutes || 10,
    earlyDepartureThresholdMinutes: v.earlyDepartureThresholdMinutes || 15,
    requiredDailyWorkMinutes: v.requiredDailyWorkMinutes || 480,
    lunchDurationMinutes: v.lunchDurationMinutes || 50,
    isLunchPaid: v.isLunchPaid || false,
    allowBreakPause: v.allowBreakPause ?? true,
    maxTotalBreakMinutes: v.maxTotalBreakMinutes || 90,
    overtimeThresholdMinutes: v.overtimeThresholdMinutes || 480,
    halfDayThresholdMinutes: v.halfDayThresholdMinutes || 240,
    allowMultipleSessions: v.allowMultipleSessions ?? true,
    allowSelfCorrection: v.allowSelfCorrection ?? true,
    requireApprovalForCorrection: v.requireApprovalForCorrection ?? true,
    changeReason: ''
  }
}

const handleSavePolicy = async () => {
  if (!editingPolicy.value) return
  try {
    await $fetch(`/api/policies/${editingPolicy.value.id}`, {
      method: 'PUT',
      body: form.value
    })
    editingPolicy.value = null
    toast.success('Attendance policy updated successfully')
    fetchPolicies()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message || 'Failed to update policy')
  }
}

onMounted(() => {
  fetchPolicies()
})
</script>
