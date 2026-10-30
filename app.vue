<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <AppDialogModal />
    <AppToast />
    <MobileInstallPrompt />
  </div>
</template>

<script setup lang="ts">
useHead({
  title: 'ApexHR - Company HR & Employee Attendance Workstation',
  meta: [
    { name: 'description', content: 'Enterprise HR Management and Attendance System with live break tracking, monthly sheets, and RBAC governance.' },
    { name: 'theme-color', content: '#4f46e5' },
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
    { name: 'apple-mobile-web-app-title', content: 'ApexHR' }
  ],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    { rel: 'manifest', href: '/manifest.webmanifest' }
  ]
})
</script>
