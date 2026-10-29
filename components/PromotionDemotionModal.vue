<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
    <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
      <!-- Modal Header -->
      <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            Super Admin Governance
          </span>
          <h3 class="text-base font-bold text-slate-800 dark:text-white mt-0.5">
            Promote / Demote / Reassign Employee
          </h3>
          <p class="text-xs text-slate-400 mt-0.5">
            Target: <strong class="text-slate-700 dark:text-slate-200">{{ employee.fullName }}</strong> ({{ employee.employeeId }})
          </p>
        </div>
        <button @click="$emit('close')" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Modal Body -->
      <form @submit.prevent="handleSubmit" class="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
        <!-- Change Type -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Action Type</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="t in changeTypes"
              :key="t.value"
              type="button"
              @click="form.changeType = t.value"
              :class="[
                'py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all text-center',
                form.changeType === t.value
                  ? 'bg-purple-50 border-purple-500 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 ring-2 ring-purple-500/20'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
              ]"
            >
              {{ t.label }}
            </button>
          </div>
        </div>

        <!-- New Designation & Level -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Designation (Current: {{ employee.designation }})
            </label>
            <select
              v-model="form.newDesignationId"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            >
              <option :value="null">Keep Current</option>
              <option v-for="d in designations" :key="d.id" :value="d.id">
                {{ d.title }} (Level {{ d.level }})
              </option>
            </select>
          </div>

          <!-- New Department -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Department (Current: {{ employee.department }})
            </label>
            <select
              v-model="form.newDepartmentId"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            >
              <option :value="null">Keep Current</option>
              <option v-for="dept in departments" :key="dept.id" :value="dept.id">
                {{ dept.name }}
              </option>
            </select>
          </div>
        </div>

        <!-- New System Role & Reporting Manager -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              System Role (Current: {{ employee.role }})
            </label>
            <select
              v-model="form.newSystemRoleId"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            >
              <option :value="null">Keep Current ({{ employee.role }})</option>
              <option v-for="r in roles" :key="r.id" :value="r.id">
                {{ r.displayName }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reporting Manager
            </label>
            <select
              v-model="form.newManagerId"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
            >
              <option :value="null">None / Keep Current</option>
              <option v-for="m in managers" :key="m.id" :value="m.id">
                {{ m.fullName }} ({{ m.employeeId }})
              </option>
            </select>
          </div>
        </div>

        <!-- Account Status Toggle -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Employment Status</label>
          <select
            v-model="form.newStatus"
            class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="ACTIVE">ACTIVE (Normal Access)</option>
            <option value="SUSPENDED">SUSPENDED (Revoke Session & Block Login)</option>
            <option value="INACTIVE">INACTIVE (Deactivated)</option>
            <option value="ON_LEAVE">ON LEAVE</option>
            <option value="RESIGNED">RESIGNED</option>
          </select>
        </div>

        <!-- Mandatory Reason -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Reason / Justification <span class="text-rose-500">*</span>
          </label>
          <textarea
            v-model="form.reason"
            rows="3"
            required
            placeholder="Explain the performance rationale or business justification for this promotion/demotion/transfer..."
            class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
          ></textarea>
        </div>

        <!-- Error feedback -->
        <div v-if="errorMessage" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {{ errorMessage }}
        </div>

        <!-- Submit Buttons -->
        <div class="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end space-x-3">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 shadow-sm disabled:opacity-50"
          >
            {{ loading ? 'Executing Change...' : 'Confirm Organizational Change' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { X as XIcon } from 'lucide-vue-next'

const props = defineProps<{
  employee: any
}>()

const emit = defineEmits(['close', 'success'])

const { confirm, alert, prompt } = useDialog()
const toast = useToast()

const loading = ref(false)
const errorMessage = ref('')
const designations = ref<any[]>([])
const departments = ref<any[]>([])
const roles = ref<any[]>([])
const managers = ref<any[]>([])

const changeTypes = [
  { value: 'PROMOTION', label: 'Promotion ⬆️' },
  { value: 'DEMOTION', label: 'Demotion ⬇️' },
  { value: 'LATERAL_TRANSFER', label: 'Transfer 🔄' },
  { value: 'ROLE_CHANGE', label: 'Role Change 🛡️' },
  { value: 'STATUS_CHANGE', label: 'Status Update ⚠️' }
]

const form = ref({
  changeType: 'PROMOTION',
  newDesignationId: null,
  newDepartmentId: null,
  newManagerId: null,
  newSystemRoleId: null,
  newStatus: props.employee.employmentStatus || 'ACTIVE',
  reason: '',
  effectiveDate: new Date().toISOString()
})

onMounted(async () => {
  try {
    const [desigRes, deptRes, rolesRes, empRes] = await Promise.all([
      $fetch<{ designations: any[] }>('/api/designations'),
      $fetch<{ departments: any[] }>('/api/departments'),
      $fetch<{ roles: any[] }>('/api/roles'),
      $fetch<{ employees: any[] }>('/api/employees')
    ])
    designations.value = desigRes.designations || []
    departments.value = deptRes.departments || []
    roles.value = rolesRes.roles || []
    managers.value = empRes.employees.filter((e: any) => e.id !== props.employee.id) || []
  } catch (err: any) {
    console.error(err)
  }
})

const handleSubmit = async () => {
  if (!form.value.reason || form.value.reason.length < 5) {
    errorMessage.value = 'Please provide a clear reason of at least 5 characters.'
    return
  }

  const confirmed = await confirm({
    title: `Confirm Hierarchy Adjustment: ${props.employee.fullName}`,
    message: `Are you sure you want to execute a ${form.value.changeType} for ${props.employee.fullName}? This will be permanently recorded in the organizational audit history.`,
    confirmText: `Execute ${form.value.changeType}`,
    cancelText: 'Cancel',
    type: 'warning'
  })
  if (!confirmed) return

  loading.value = true
  errorMessage.value = ''

  try {
    await $fetch('/api/superadmin/promote-demote', {
      method: 'POST',
      body: {
        employeeId: props.employee.id,
        changeType: form.value.changeType,
        newDesignationId: form.value.newDesignationId,
        newDepartmentId: form.value.newDepartmentId,
        newManagerId: form.value.newManagerId,
        newSystemRoleId: form.value.newSystemRoleId,
        newStatus: form.value.newStatus,
        reason: form.value.reason,
        effectiveDate: form.value.effectiveDate
      }
    })

    emit('success')
    emit('close')
  } catch (err: any) {
    errorMessage.value = err.data?.statusMessage || err.message || 'Operation failed'
  } finally {
    loading.value = false
  }
}
</script>
