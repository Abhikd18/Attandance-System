<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between pb-6 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight">Dynamic Roles & Permissions</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure role-based access control (RBAC) and assign permissions.</p>
      </div>

      <button
        @click="showCreateModal = true"
        class="flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs text-white bg-brand-600 hover:bg-brand-500 shadow-sm transition-all"
      >
        <PlusIcon class="w-4 h-4" />
        <span>Create Custom Role</span>
      </button>
    </div>

    <!-- Roles Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="role in roles"
        :key="role.id"
        class="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm p-6 flex flex-col justify-between"
      >
        <div>
          <div class="flex items-center justify-between">
            <span
              :class="[
                'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider',
                role.isSystem ? 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
              ]"
            >
              {{ role.isSystem ? 'System Role' : 'Custom Role' }}
            </span>
            <span class="text-xs text-slate-400 font-mono">{{ role.employeeCount }} users</span>
          </div>

          <h3 class="text-base font-bold text-slate-800 dark:text-white mt-3">{{ role.displayName }}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[36px]">{{ role.description || 'No description provided' }}</p>

          <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
            <div class="text-[10px] uppercase font-bold text-slate-400 mb-2">
              Permissions ({{ role.permissions.length }})
            </div>
            <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              <span
                v-for="p in role.permissions"
                :key="p.id"
                class="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-mono"
              >
                {{ p.name }}
              </span>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
          <button
            @click="editRole(role)"
            class="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300"
          >
            Configure Permissions
          </button>
        </div>
      </div>
    </div>

    <!-- Create Custom Role Modal -->
    <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Create Custom System Role</h3>
          <button @click="showCreateModal = false" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
            <XIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleCreateRole" class="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Role Name *</label>
            <input v-model="newRole.displayName" required placeholder="e.g. Payroll Auditor" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <input v-model="newRole.description" placeholder="Short description of role responsibility" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Permissions</label>
            <div class="space-y-3">
              <div v-for="(perms, category) in permissionsGrouped" :key="category" class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-700/60">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">{{ category }}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label v-for="p in perms" :key="p.id" class="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" :value="p.id" v-model="newRole.permissionIds" class="rounded text-brand-600" />
                    <span>{{ p.name }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-2 flex justify-end space-x-3">
            <button type="button" @click="showCreateModal = false" class="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl">Cancel</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm">Create Role</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Role Modal -->
    <div v-if="editingRole" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div class="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-800 dark:text-white">Configure: {{ editingRole.displayName }}</h3>
          <button @click="editingRole = null" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl">
            <XIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleUpdateRole" class="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Assigned Permissions</label>
            <div class="space-y-3">
              <div v-for="(perms, category) in permissionsGrouped" :key="category" class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-700/60">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">{{ category }}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label v-for="p in perms" :key="p.id" class="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" :value="p.id" v-model="editPermissionIds" class="rounded text-brand-600" />
                    <span>{{ p.name }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-2 flex justify-end space-x-3">
            <button type="button" @click="editingRole = null" class="px-4 py-2 text-xs font-semibold text-slate-600 rounded-xl">Cancel</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm">Save Permissions</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus as PlusIcon, X as XIcon } from 'lucide-vue-next'

const roles = ref<any[]>([])
const permissionsGrouped = ref<Record<string, any[]>>({})
const showCreateModal = ref(false)
const editingRole = ref<any>(null)
const editPermissionIds = ref<string[]>([])

const newRole = ref({
  displayName: '',
  description: '',
  permissionIds: [] as string[]
})

const fetchRoles = async () => {
  try {
    const [rolesRes, permsRes] = await Promise.all([
      $fetch<{ roles: any[] }>('/api/roles'),
      $fetch<{ grouped: Record<string, any[]> }>('/api/roles/permissions')
    ])
    roles.value = rolesRes.roles || []
    permissionsGrouped.value = permsRes.grouped || {}
  } catch (err) {
    console.error(err)
  }
}

const editRole = (r: any) => {
  editingRole.value = r
  editPermissionIds.value = r.permissions.map((p: any) => p.id)
}

const toast = useToast()

const handleCreateRole = async () => {
  try {
    await $fetch('/api/roles', {
      method: 'POST',
      body: newRole.value
    })
    toast.success('Custom role created successfully.')
    showCreateModal.value = false
    newRole.value = { displayName: '', description: '', permissionIds: [] }
    fetchRoles()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

const handleUpdateRole = async () => {
  if (!editingRole.value) return
  try {
    await $fetch(`/api/roles/${editingRole.value.id}`, {
      method: 'PUT',
      body: { permissionIds: editPermissionIds.value }
    })
    toast.success('Role permissions updated successfully.')
    editingRole.value = null
    fetchRoles()
  } catch (err: any) {
    toast.error(err.data?.statusMessage || err.message)
  }
}

onMounted(() => {
  fetchRoles()
})
</script>
