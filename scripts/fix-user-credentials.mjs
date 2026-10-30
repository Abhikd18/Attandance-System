import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const superAdminRole = await prisma.role.findUnique({
    where: { name: 'SUPER_ADMIN' }
  })

  if (!superAdminRole) {
    throw new Error('SUPER_ADMIN role not found in database!')
  }

  const newHash = await bcrypt.hash('Admin@12345', 10)

  // 1. Fix abhi.kd18@gmail.com
  let abhiUser = await prisma.user.findFirst({
    where: { email: { equals: 'abhi.kd18@gmail.com', mode: 'insensitive' } }
  })

  if (!abhiUser) {
    abhiUser = await prisma.user.create({
      data: {
        email: 'abhi.kd18@gmail.com',
        passwordHash: newHash,
        isActive: true,
        isFirstLogin: false
      }
    })
    console.log('Created abhi.kd18@gmail.com user')
  } else {
    abhiUser = await prisma.user.update({
      where: { id: abhiUser.id },
      data: {
        passwordHash: newHash,
        isActive: true,
        isFirstLogin: false
      }
    })
    console.log('Updated abhi.kd18@gmail.com password to Admin@12345')
  }

  // Ensure Employee profile exists for abhi.kd18@gmail.com
  const existingEmp = await prisma.employee.findUnique({
    where: { userId: abhiUser.id }
  })

  if (!existingEmp) {
    const dept = await prisma.department.findFirst()
    const desig = await prisma.designation.findFirst()

    await prisma.employee.create({
      data: {
        userId: abhiUser.id,
        employeeId: 'EMP-0018',
        firstName: 'Abhik',
        lastName: 'Admin',
        email: 'abhi.kd18@gmail.com',
        departmentId: dept?.id,
        designationId: desig?.id,
        systemRoleId: superAdminRole.id,
        employmentStatus: 'ACTIVE',
        joiningDate: new Date('2024-01-01')
      }
    })
    console.log('Created Super Admin Employee profile for Abhik (EMP-0018)')
  } else {
    await prisma.employee.update({
      where: { id: existingEmp.id },
      data: {
        systemRoleId: superAdminRole.id,
        employmentStatus: 'ACTIVE'
      }
    })
    console.log('Updated Employee profile for Abhik with SUPER_ADMIN role')
  }

  // 2. Also ensure superadmin@apexcorp.com is valid
  let superAdminUser = await prisma.user.findFirst({
    where: { email: 'superadmin@apexcorp.com' }
  })
  if (superAdminUser) {
    await prisma.user.update({
      where: { id: superAdminUser.id },
      data: { passwordHash: newHash, isActive: true, isFirstLogin: false }
    })
    console.log('Updated superadmin@apexcorp.com password to Admin@12345')
  }

  console.log('Credentials update complete!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
