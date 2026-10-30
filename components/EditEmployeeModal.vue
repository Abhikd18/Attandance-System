<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" @click.self="$emit('close')">
    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden p-6 animate-scale-up max-h-[90vh] flex flex-col">
      <!-- Header -->
      <div class="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
            <UserCogIcon class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-slate-800 dark:text-white">Edit Employee Details</h3>
            <p class="text-[11px] text-slate-400">Update profile, organizational hierarchy, and credentials</p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
        >
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Scrollable Form Body -->
      <form @submit.prevent="handleSubmit" class="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        <!-- Names -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">First Name</label>
            <input
              v-model="form.firstName"
              type="text"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Last Name</label>
            <input
              v-model="form.lastName"
              type="text"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <!-- Email & Phone -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
            <input
              v-model="form.email"
              type="email"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
            <input
              v-model="form.phone"
              type="text"
              placeholder="+1 (555) 000-0000"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        <!-- Department & Designation -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
            <select
              v-model="form.departmentId"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Unassigned</option>
              <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Designation</label>
            <select
              v-model="form.designationId"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Unassigned</option>
              <option v-for="dg in designations" :key="dg.id" :value="dg.id">{{ dg.title }} (Level {{ dg.level }})</option>
            </select>
          </div>
        </div>

        <!-- System Role & Employment Status -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
            <select
              v-model="form.systemRoleId"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.displayName || r.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Employment Status</label>
            <select
              v-model="form.employmentStatus"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="RESIGNED">RESIGNED</option>
            </select>
          </div>
        </div>

        <!-- Work Location -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Location</label>
          <input
            v-model="form.workLocation"
            type="text"
            placeholder="HQ Office / Remote"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <!-- Optional: Set New Password Directly -->
        <div class="pt-3 border-t border-slate-100 dark:border-slate-800">
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Update Password (leave blank to keep unchanged)
            </label>
          </div>
          <input
            v-model="form.password"
            type="text"
            placeholder="Enter new password (optional)"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
          />
        </div>

        <!-- Footer Buttons -->
        <div class="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800 flex-shrink-0">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 active:scale-[0.98] transition-all shadow-md shadow-brand-600/20 disabled:opacity-50"
          >
            <SaveIcon class="w-4 h-4" />
            <span>{{ loading ? 'Saving...' : 'Save Changes' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import {
  UserCog as UserCogIcon,
  X as XIcon,
  Save as SaveIcon
} from 'lucide-vue-next'

const props = defineProps<{
  employee: any
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'success'): void
}>()

const toast = useToast()
const loading = ref(false)
const departments = ref<any[]>([])
const designations = ref<any[]>([])
const roles = ref<any[]>([])

const form = reactive({
  firstName: props.employee.firstName || '',
  lastName: props.employee.lastName || '',
  email: props.employee.email || '',
  phone: props.employee.phone || '',
  departmentId: props.employee.departmentId || props.employee.department?.id || '',
  designationId: props.employee.designationId || props.employee.designation?.id || '',
  systemRoleId: props.employee.systemRoleId || props.employee.systemRole?.id || '',
  employmentStatus: props.employee.employmentStatus || 'ACTIVE',
  workLocation: props.employee.workLocation || 'HQ Office',
  password: ''
})

const fetchOptions = async () => {
  try {
    const [deptRes, desigRes, rolesRes] = await Promise.all([
      $fetch<{ departments: any[] }>('/api/departments'),
      $fetch<{ designations: any[] }>('/api/designations'),
      $fetch<{ roles: any[] }>('/api/roles')
    ])
    departments.value = deptRes.departments || []
    designations.value = desigRes.designations || []
    roles.value = rolesRes.roles || []
  } catch (err) {
    // fallback
  }
}

const handleSubmit = async () => {
  loading.value = true
  try {
    const payload: any = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone || null,
      departmentId: form.departmentId || null,
      designationId: form.designationId || null,
      systemRoleId: form.systemRoleId || null,
      employmentStatus: form.employmentStatus,
      workLocation: form.workLocation
    }
    if (form.password && form.password.trim().length >= 6) {
      payload.password = form.password.trim()
    }

    await $fetch(`/api/employees/${props.employee.id}`, {
      method: 'PUT',
      body: payload
    })

    toast.show({
      type: 'success',
      title: 'Employee Updated',
      message: `${form.firstName} ${form.lastName}'s profile has been updated.`
    })
    emit('success')
    emit('close')
  } catch (err: any) {
    toast.show({
      type: 'error',
      title: 'Update Failed',
      message: err.data?.statusMessage || err.message || 'Failed to update employee.'
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchOptions()
})
</script>
