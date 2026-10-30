import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const users = await prisma.user.findMany({
    include: {
      employee: {
        include: { systemRole: true, department: true }
      }
    }
  })

  console.log(`=== FOUND ${users.length} USERS IN DATABASE ===`)
  for (const u of users) {
    const isPassAdmin12345 = await bcrypt.compare('Admin@12345', u.passwordHash)
    console.log({
      id: u.id,
      email: u.email,
      isActive: u.isActive,
      isFirstLogin: u.isFirstLogin,
      role: u.employee?.systemRole?.name || 'NO_ROLE',
      employeeName: u.employee?.fullName || 'NO_EMP',
      passIsAdmin12345: isPassAdmin12345
    })
  }

  // Also check if Abhi.kd18@gmail.com exists
  const abhi = await prisma.user.findFirst({
    where: { email: { equals: 'abhi.kd18@gmail.com', mode: 'insensitive' } }
  })
  console.log('Search for abhi.kd18@gmail.com:', abhi ? JSON.stringify(abhi) : 'NOT FOUND')
}

main().catch(console.error).finally(() => prisma.$disconnect())
