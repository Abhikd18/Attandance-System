<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <AppDialogModal />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
useHead({
  title: 'ApexHR - Company HR & Employee Attendance Workstation',
  meta: [
    { name: 'description', content: 'Enterprise HR Management and Attendance System with live break tracking, monthly sheets, and RBAC governance.' }
  ],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
  ]
})
</script>
