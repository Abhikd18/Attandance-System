<template>
  <aside class="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between h-screen sticky top-0 select-none z-40">
    <!-- Brand & Top -->
    <div>
      <div class="p-6 flex items-center justify-between border-b border-slate-800/80">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-400 flex items-center justify-center text-white shadow-lg shadow-brand-500/20 font-extrabold text-lg">
            A
          </div>
          <div>
            <h1 class="font-extrabold text-white text-base tracking-tight">ApexHR</h1>
            <p class="text-[10px] text-brand-400 font-medium uppercase tracking-wider">Enterprise Suite</p>
          </div>
        </div>
        <button
          v-if="isMobileDrawer"
          @click="$emit('close')"
          class="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title="Close Navigation"
        >
          <XIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- User Role Pill -->
      <NuxtLink
        to="/profile"
        class="block px-5 py-4 border-b border-slate-800/60 bg-slate-900/50 hover:bg-slate-800/70 transition-all group cursor-pointer"
        title="View & Edit My Profile"
      >
        <div class="flex items-center space-x-3">
          <div class="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 group-hover:border-brand-500/50 flex items-center justify-center font-bold text-xs text-brand-400 overflow-hidden transition-colors shadow-sm">
            <img v-if="user?.employee?.avatarUrl" :src="user.employee.avatarUrl" class="w-full h-full object-cover" />
            <span v-else>{{ user?.employee?.firstName?.[0] || 'U' }}</span>
          </div>
          <div class="truncate">
            <div class="text-xs font-bold text-white group-hover:text-brand-400 transition-colors truncate">
              {{ user?.employee?.fullName || user?.email }}
            </div>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span class="text-[10px] font-medium text-slate-400 truncate">
                {{ user?.role?.displayName || 'Employee' }}
              </span>
            </div>
          </div>
        </div>
      </NuxtLink>

      <!-- Navigation Links -->
      <nav class="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-230px)]">
        <!-- 1. Workstation & Dashboard -->
        <div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">Workspace</div>
          <div class="space-y-1">
            <NuxtLink
              to="/"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <LayoutDashboardIcon class="w-4 h-4 text-slate-400 group-hover:text-white" />
              <span>Dashboard</span>
            </NuxtLink>

            <NuxtLink
              to="/profile"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <UserCircleIcon class="w-4 h-4 text-slate-400 group-hover:text-white" />
              <span>My Profile</span>
            </NuxtLink>

            <NuxtLink
              to="/attendance"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <ClockIcon class="w-4 h-4 text-slate-400" />
              <span>My Attendance</span>
            </NuxtLink>

            <NuxtLink
              to="/attendance/corrections"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <CheckSquareIcon class="w-4 h-4 text-slate-400" />
              <span>Correction Requests</span>
            </NuxtLink>

            <NuxtLink
              to="/leaves"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <CalendarDaysIcon class="w-4 h-4 text-slate-400" />
              <span>Leaves & Holidays</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 2. HR & Reports -->
        <div v-if="hasPermission('VIEW_MONTHLY_REPORTS') || hasPermission('EXPORT_REPORTS') || isHR">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">HR & Reports</div>
          <div class="space-y-1">
            <NuxtLink
              to="/reports/monthly"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <TableIcon class="w-4 h-4 text-emerald-400" />
              <span>Monthly Attendance Sheet</span>
            </NuxtLink>

            <NuxtLink
              to="/reports/exports"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <FileSpreadsheetIcon class="w-4 h-4 text-slate-400" />
              <span>Exports & Downloads</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 3. Organization & Management -->
        <div v-if="hasPermission('MANAGE_EMPLOYEES') || hasPermission('MANAGE_ROLES') || isSuperAdmin">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">Management</div>
          <div class="space-y-1">
            <NuxtLink
              to="/employees"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <UsersIcon class="w-4 h-4 text-slate-400" />
              <span>Employee Directory</span>
            </NuxtLink>

            <NuxtLink
              v-if="isSuperAdmin"
              to="/superadmin/hierarchy"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-purple-300 hover:text-white hover:bg-purple-950/40 transition-colors border border-purple-500/20"
              active-class="bg-purple-600/20 text-purple-300 border-purple-500 font-semibold"
            >
              <ShieldCheckIcon class="w-4 h-4 text-purple-400" />
              <span>Super Admin Controls</span>
            </NuxtLink>

            <NuxtLink
              v-if="hasPermission('MANAGE_ROLES')"
              to="/roles"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <ShieldAlertIcon class="w-4 h-4 text-slate-400" />
              <span>Roles & Permissions</span>
            </NuxtLink>

            <NuxtLink
              v-if="hasPermission('CONFIGURE_POLICIES')"
              to="/policies"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <SlidersIcon class="w-4 h-4 text-slate-400" />
              <span>Attendance Policies</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 4. Governance & Security -->
        <div v-if="hasPermission('VIEW_AUDIT_LOGS') || isSuperAdmin">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">Governance</div>
          <div class="space-y-1">
            <NuxtLink
              to="/audit"
              class="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              active-class="bg-brand-600/20 text-brand-400 border border-brand-500/30 font-semibold"
            >
              <ScrollTextIcon class="w-4 h-4 text-slate-400" />
              <span>Audit Trail</span>
            </NuxtLink>
          </div>
        </div>
      </nav>
    </div>

    <!-- Bottom Actions: Install Shortcut & Logout -->
    <div class="p-4 border-t border-slate-800/80 space-y-2">
      <button
        v-if="!isStandalone"
        @click="promptInstall"
        class="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-brand-500/15 hover:bg-brand-500/25 text-brand-400 hover:text-white border border-brand-500/30 transition-all active:scale-[0.98]"
      >
        <SmartphoneIcon class="w-4 h-4 text-brand-400" />
        <span>Add Phone Shortcut</span>
      </button>

      <button
        @click="logout"
        class="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:text-white hover:bg-rose-950/40 border border-rose-900/40 transition-all"
      >
        <LogOutIcon class="w-4 h-4" />
        <span>Log Out</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import {
  LayoutDashboard as LayoutDashboardIcon,
  Clock as ClockIcon,
  CheckSquare as CheckSquareIcon,
  CalendarDays as CalendarDaysIcon,
  Table as TableIcon,
  FileSpreadsheet as FileSpreadsheetIcon,
  Users as UsersIcon,
  ShieldCheck as ShieldCheckIcon,
  ShieldAlert as ShieldAlertIcon,
  Sliders as SlidersIcon,
  ScrollText as ScrollTextIcon,
  LogOut as LogOutIcon,
  Smartphone as SmartphoneIcon,
  UserCircle as UserCircleIcon,
  X as XIcon
} from 'lucide-vue-next'

const props = defineProps<{
  isMobileDrawer?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const route = useRoute()
watch(() => route.fullPath, () => {
  if (props.isMobileDrawer) {
    emit('close')
  }
})

const { user, hasPermission, isSuperAdmin, isHR, logout } = useAuth()
const { isStandalone, promptInstall } = usePwaInstall()
</script>
