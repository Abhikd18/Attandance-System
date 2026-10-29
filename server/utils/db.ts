import path from 'node:path'
import { PrismaClient } from '@prisma/client'

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

function getDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL
  if (envUrl && !envUrl.startsWith('file:.')) {
    return envUrl
  }
  // For SQLite dev mode, resolve the absolute path to prisma/dev.db
  const dbPath = path.resolve(process.cwd(), 'prisma/dev.db').replace(/\\/g, '/')
  return `file:${dbPath}`
}

export const prisma = globalThis.__prisma || new PrismaClient({
  datasources: {
    db: {
      url: getDatabaseUrl()
    }
  },
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
})

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma
}

export default prisma
