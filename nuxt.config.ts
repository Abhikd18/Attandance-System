export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  modules: [
    '@nuxtjs/tailwindcss'
  ],
  css: [
    '~/assets/css/main.css'
  ],
  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET || 'super-secret-jwt-key-for-hr-attendance-sys-2026',
    databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/hr_attendance?schema=public',
    public: {
      appName: 'ApexHR Attendance & Workstation',
      companyName: 'Apex Innovations Global',
      defaultTimezone: 'UTC'
    }
  },
  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.js'
  },
  typescript: {
    strict: true,
    shim: false
  }
})
