# ApexHR - Enterprise Attendance & Workstation System

A full-stack enterprise employee attendance tracking, policy calculation, leave management, and organizational hierarchy suite built with **Nuxt 3**, **Prisma ORM**, **Tailwind CSS**, and **PostgreSQL / SQLite**.

---

## 🚀 Features

- **Live Workstation & Punch Clock**:
  - Check-in, break pause/resume, paid/unpaid break tracking, and checkout.
  - Multi-session daily tracking with automatic minute-by-minute calculations.
- **Attendance Policy Versioning**:
  - Overtime thresholds, required daily minutes, lunch break durations, and historical version snapshots.
- **Leave Management & Reviews**:
  - Employee leave applications, manager/HR approval workflows, and status tracking.
- **Attendance Corrections & Auditing**:
  - Missed punch adjustments with approval/rejection workflows and audit logging.
- **Employee Directory & 360 Profiles**:
  - Employee directory with status toggles (`ACTIVE` / `INACTIVE`), reporting hierarchy, and 360-degree profile views.
- **Super Admin Governance**:
  - Role management, permissions matrix, and promotion/demotion organizational history.
- **Reports & Data Export**:
  - Monthly attendance summaries, export to Excel/CSV, and metric dashboards.
- **Custom In-App Dialogs & Toast Notifications**:
  - Complete elimination of native browser popups (`window.alert`, `window.confirm`, `window.prompt`) in favor of styled, accessible modals and toasts.

---

## 🛠️ Tech Stack

- **Framework**: [Nuxt 3](https://nuxt.com/) (Vue 3, SSR, Nitro Server Engine)
- **Database ORM**: [Prisma](https://www.prisma.io/)
- **Database Engine**: SQLite (for instant local dev) / PostgreSQL (for production/Vercel)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide Icons](https://lucide.dev/)
- **Security & Session**: JWT session cookies with role-based route middleware

---

## 💻 Getting Started Locally

### 1. Clone the repository
```bash
git clone https://github.com/Abhikd18/Attandance-System.git
cd Attandance-System
```

### 2. Install dependencies
```bash
npm install
```

### 3. Initialize Database
For local development with SQLite:
```bash
npm run prisma:push
npm run prisma:seed
```

### 4. Start the Development Server
```bash
npm run dev
```
Visit `http://localhost:3000` in your browser.

---

## ☁️ Deploying to Vercel

1. Push your repository to GitHub.
2. In [Vercel](https://vercel.com/new), import your GitHub repository.
3. Add the following **Environment Variables**:
   - `DATABASE_URL`: Hosted PostgreSQL connection string (from Neon, Supabase, or Vercel Postgres).
   - `JWT_SECRET`: Random secure secret key.
   - `NUXT_PUBLIC_APP_NAME`: `ApexHR Attendance & Workstation`
   - `NUXT_PUBLIC_DEFAULT_TIMEZONE`: `UTC`
4. Deploy! Nuxt 3 and Prisma will automatically build and deploy the serverless application.
