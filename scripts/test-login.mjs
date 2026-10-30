import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function test(email, pass) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    include: {
      employee: {
        include: {
          systemRole: {
            include: { permissions: { include: { permission: true } } }
          }
        }
      }
    }
  })

  if (!user) {
    console.log(`[TEST] User ${email} NOT FOUND`)
    return
  }

  const match = await bcrypt.compare(pass, user.passwordHash)
  console.log(`[TEST] User ${email}: password valid = ${match}, Role = ${user.employee?.systemRole?.name}, Name = ${user.employee?.firstName} ${user.employee?.lastName}`)
}

async function main() {
  await test('abhi.kd18@gmail.com', 'Admin@12345')
  await test('superadmin@apexcorp.com', 'Admin@12345')
}

main().catch(console.error).finally(() => prisma.$disconnect())
