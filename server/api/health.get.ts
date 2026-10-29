import { defineEventHandler } from 'h3'
import prisma from '../utils/db'

export default defineEventHandler(async () => {
  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL || ''
  const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')
  const isSqlite = dbUrl.startsWith('file:') || !dbUrl

  // Mask credentials in connection string for security
  const maskedUrl = dbUrl
    ? dbUrl.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:****@')
    : 'NOT_CONFIGURED'

  let dbConnected = false
  let usersCount = 0
  let error: string | null = null

  try {
    usersCount = await prisma.user.count()
    dbConnected = true
  } catch (err: any) {
    error = err.message || String(err)
  }

  return {
    status: dbConnected ? 'ok' : 'database_error',
    environment: process.env.NODE_ENV || 'production',
    databaseConfigured: !!dbUrl,
    databaseType: isPostgres ? 'PostgreSQL' : (isSqlite ? 'SQLite' : 'Unknown'),
    databaseUrlMasked: maskedUrl,
    dbConnected,
    usersCount,
    error,
    guidance: !dbUrl
      ? 'DATABASE_URL is not set in Vercel environment variables. Please add a PostgreSQL connection string (e.g., from Neon.tech, Supabase, or Vercel Postgres).'
      : !dbConnected
      ? 'Database connection or table lookup failed. Run `npx prisma db push` to create tables.'
      : usersCount === 0
      ? 'Database connected, but no user accounts found. Run `node prisma/seed.mjs` to seed the Super Admin account.'
      : 'Database is healthy and ready.'
  }
})
