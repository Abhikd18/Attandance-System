import fs from 'node:fs'
import path from 'node:path'

const projectRoot = process.cwd()
const schemaPath = path.join(projectRoot, 'prisma', 'schema.prisma')
const sqliteSchemaPath = path.join(projectRoot, 'prisma', 'schema.sqlite.prisma')

if (fs.existsSync(schemaPath)) {
  let content = fs.readFileSync(schemaPath, 'utf-8')
  let dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL || ''
  
  if (!dbUrl) {
    const envPath = path.join(projectRoot, '.env')
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8')
      const match = envContent.match(/^DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?/m)
      if (match) dbUrl = match[1]
    }
  }

  const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')

  if (isPostgres) {
    if (content.includes('provider = "sqlite"')) {
      content = content.replace(/provider\s*=\s*"sqlite"/g, 'provider = "postgresql"')
      fs.writeFileSync(schemaPath, content)
      console.log('✓ Adjusted Prisma schema provider to PostgreSQL based on DATABASE_URL')
    }
  } else if (dbUrl.startsWith('file:') || (dbUrl === '' && process.env.NODE_ENV === 'test')) {
    if (content.includes('provider = "postgresql"')) {
      if (fs.existsSync(sqliteSchemaPath)) {
        content = fs.readFileSync(sqliteSchemaPath, 'utf-8')
      } else {
        content = content.replace(/provider\s*=\s*"postgresql"/g, 'provider = "sqlite"')
      }
      fs.writeFileSync(schemaPath, content)
      console.log('✓ Adjusted Prisma schema provider to SQLite for local development')
    }
  }
}
