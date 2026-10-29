import fs from 'node:fs'
import path from 'node:path'

const target = process.argv[2] // 'postgres' or 'sqlite'
const projectRoot = process.cwd()

const schemaPath = path.join(projectRoot, 'prisma', 'schema.prisma')
const sqliteSchemaPath = path.join(projectRoot, 'prisma', 'schema.sqlite.prisma')
const envPath = path.join(projectRoot, '.env')

if (target === 'sqlite') {
  if (fs.existsSync(sqliteSchemaPath)) {
    const sqliteContent = fs.readFileSync(sqliteSchemaPath, 'utf-8')
    fs.writeFileSync(schemaPath, sqliteContent)
    console.log('Switched prisma/schema.prisma to SQLite provider.')
  }
  let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : ''
  if (env.includes('DATABASE_URL=')) {
    env = env.replace(/DATABASE_URL=.*/g, 'DATABASE_URL="file:./dev.db"')
  } else {
    env += '\nDATABASE_URL="file:./dev.db"\n'
  }
  fs.writeFileSync(envPath, env)
  console.log('Updated .env DATABASE_URL to "file:./dev.db"')
} else if (target === 'postgres') {
  let content = fs.readFileSync(schemaPath, 'utf-8')
  content = content.replace(/provider\s*=\s*"sqlite"/g, 'provider = "postgresql"')
  fs.writeFileSync(schemaPath, content)
  console.log('Switched prisma/schema.prisma to PostgreSQL provider.')
  
  let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : ''
  if (env.includes('DATABASE_URL=')) {
    env = env.replace(/DATABASE_URL=.*/g, 'DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hr_attendance?schema=public"')
  } else {
    env += '\nDATABASE_URL="postgresql://postgres:postgres@localhost:5432/hr_attendance?schema=public"\n'
  }
  fs.writeFileSync(envPath, env)
  console.log('Updated .env DATABASE_URL to PostgreSQL')
} else {
  console.log('Usage: node scripts/switch-db.mjs [postgres|sqlite]')
}
