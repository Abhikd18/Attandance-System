<template>
  <header class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 h-16 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
    <!-- Left: Hamburger on Mobile + Page Title / Breadcrumb -->
    <div class="flex items-center space-x-3">
      <button
        @click="mobileSidebarOpen = !mobileSidebarOpen"
        class="md:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        title="Open Navigation Menu"
      >
        <MenuIcon class="w-5 h-5" />
      </button>

      <h2 class="text-base font-bold text-slate-800 dark:text-white tracking-tight">
        <slot name="title">Workspace</slot>
      </h2>
    </div>

    <!-- Right Controls: Live Clock, Add Shortcut, Notifications, Profile -->
    <div class="flex items-center space-x-3 sm:space-x-4">
      <!-- Add Mobile Shortcut / Install Button -->
      <button
        v-if="!isStandalone"
        @click="promptInstall"
        class="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-brand-500/10 hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 border border-brand-500/30 transition-all shadow-sm active:scale-95"
        title="Add to Home Screen / Mobile Shortcut"
      >
        <SmartphoneIcon class="w-4 h-4 text-brand-500" />
        <span class="hidden sm:inline font-medium">Add Shortcut</span>
      </button>

      <!-- Live Server Time -->
      <LiveClock class="hidden sm:flex" />

      <!-- Notification Center Dropdown -->
      <div class="relative">
        <button
          @click="showNotifications = !showNotifications"
          class="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          title="Notifications"
        >
          <BellIcon class="w-5 h-5" />
          <span
            v-if="unreadCount > 0"
            class="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse"
          >
            {{ unreadCount }}
          </span>
        </button>

        <!-- Dropdown menu -->
        <div
          v-if="showNotifications"
          class="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-4 z-50 animate-fade-in"
        >
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
            <h4 class="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">Notifications</h4>
            <span class="text-[10px] text-slate-400">{{ unreadCount }} unread</span>
          </div>

          <div class="my-2 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60">
            <div v-if="notifications.length === 0" class="py-6 text-center text-xs text-slate-400">
              No notifications yet
            </div>
            <div
              v-for="n in notifications"
              :key="n.id"
              @click="markAsRead(n.id)"
              :class="[
                'py-2.5 px-2 rounded-xl transition-colors cursor-pointer',
                n.isRead ? 'opacity-60' : 'bg-brand-50/50 dark:bg-brand-950/20 font-medium'
              ]"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-800 dark:text-slate-200">{{ n.title }}</span>
                <span class="text-[9px] text-slate-400">{{ formatRelativeTime(n.createdAt) }}</span>
              </div>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{{ n.message }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- User Avatar / Profile Menu -->
      <!-- User Avatar / Profile Menu Link -->
      <NuxtLink
        to="/profile"
        class="flex items-center space-x-3 pl-2 border-l border-slate-200 dark:border-slate-700 hover:opacity-85 transition-all group"
        title="View & Edit My Profile"
      >
        <div class="text-right hidden sm:block">
          <div class="text-xs font-bold text-slate-800 dark:text-white leading-tight group-hover:text-brand-500 transition-colors">
            {{ user?.employee?.fullName || user?.email }}
          </div>
          <div class="text-[10px] font-medium text-slate-400">
            {{ user?.role?.displayName || 'User' }}
          </div>
        </div>

        <div class="w-9 h-9 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs ring-2 ring-brand-500/20 group-hover:ring-brand-500/50 overflow-hidden transition-all shadow-sm">
          <img v-if="user?.employee?.avatarUrl" :src="user.employee.avatarUrl" class="w-full h-full object-cover" />
          <span v-else>{{ user?.employee?.firstName?.[0] || 'U' }}</span>
        </div>
      </NuxtLink>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime.js'
import { Bell as BellIcon, Menu as MenuIcon, Smartphone as SmartphoneIcon } from 'lucide-vue-next'

dayjs.extend(relativeTime)

const { user } = useAuth()
const { isStandalone, promptInstall } = usePwaInstall()
const mobileSidebarOpen = useState('mobileSidebarOpen', () => false)
const showNotifications = ref(false)
const notifications = ref<any[]>([])
const unreadCount = ref(0)

const fetchNotifications = async () => {
  try {
    const data = await $fetch<{ notifications: any[]; unreadCount: number }>('/api/notifications')
    notifications.value = data.notifications || []
    unreadCount.value = data.unreadCount || 0
  } catch (err) {
    // ignore
  }
}

const markAsRead = async (id: string) => {
  try {
    await $fetch(`/api/notifications/${id}/read`, { method: 'PUT' })
    const item = notifications.value.find(n => n.id === id)
    if (item && !item.isRead) {
      item.isRead = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
  } catch (e) {
    // ignore
  }
}

const formatRelativeTime = (iso: string) => {
  return dayjs(iso).fromNow()
}

onMounted(() => {
  fetchNotifications()
})
</script>
