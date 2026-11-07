import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { hashPassword, generateToken, setAuthCookie } from '../../utils/auth'
import { SignupSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'
import { notifyAdminOnNewRegistration } from '../../services/mail.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const validation = SignupSchema.safeParse(body)

  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { firstName, lastName, email, password } = validation.data

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } }
  })

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: 'An account with this email address already exists. Please sign in.'
    })
  }

  // Check if this is the first user in system or abhi.kd18@gmail.com
  const userCount = await prisma.user.count()
  const isSuperAdminEmail = email.toLowerCase() === 'abhi.kd18@gmail.com'
  const targetRoleName = (userCount === 0 || isSuperAdminEmail) ? 'SUPER_ADMIN' : 'EMPLOYEE'

  let targetRole = await prisma.role.findUnique({
    where: { name: targetRoleName },
    include: {
      permissions: {
        include: { permission: true }
      }
    }
  })

  if (!targetRole) {
    targetRole = await prisma.role.findFirst({
      include: {
        permissions: {
          include: { permission: true }
        }
      }
    })
  }

  if (!targetRole) {
    throw createError({
      statusCode: 500,
      statusMessage: 'System roles are not initialized. Please ensure the database is seeded.'
    })
  }

  const passwordHash = await hashPassword(password)

  // Get default department and designation if available
  const defaultDept = await prisma.department.findFirst()
  const defaultDesig = await prisma.designation.findFirst()

  // Generate unique employee ID: EMP-XXXX
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const employeeId = `EMP-${randomSuffix}`

  // Create User & Employee in transaction
  const newUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        isActive: true,
        isFirstLogin: false
      }
    })

    const employee = await tx.employee.create({
      data: {
        userId: user.id,
        employeeId,
        firstName,
        lastName,
        email,
        departmentId: defaultDept?.id || null,
        designationId: defaultDesig?.id || null,
        systemRoleId: targetRole.id,
        employmentStatus: 'ACTIVE',
        joiningDate: new Date()
      },
      include: {
        systemRole: {
          include: {
            permissions: {
              include: { permission: true }
            }
          }
        },
        department: true,
        designation: true
      }
    })

    return { user, employee }
  })

  const permissions = targetRole.permissions.map(p => p.permission.code)

  const token = generateToken({
    userId: newUser.user.id,
    email: newUser.user.email,
    roleName: targetRole.name,
    employeeId: newUser.employee.id
  })

  setAuthCookie(event, token)

  await logAudit({
    userId: newUser.user.id,
    action: 'AUTH_REGISTER_SUCCESS',
    entityType: 'User',
    entityId: newUser.user.id,
    details: { email, role: targetRole.name, employeeId }
  })

  // Trigger email & in-app notification to administrators
  try {
    await notifyAdminOnNewRegistration({
      user: newUser.user,
      employee: newUser.employee,
      role: targetRole
    })
  } catch (notificationErr) {
    console.error('[Signup] Failed to notify admin on user registration:', notificationErr)
  }

  return {
    success: true,
    user: {
      id: newUser.user.id,
      email: newUser.user.email,
      isFirstLogin: false,
      role: {
        id: targetRole.id,
        name: targetRole.name,
        displayName: targetRole.displayName,
        permissions
      },
      employee: {
        id: newUser.employee.id,
        employeeId: newUser.employee.employeeId,
        firstName: newUser.employee.firstName,
        lastName: newUser.employee.lastName,
        fullName: `${newUser.employee.firstName} ${newUser.employee.lastName}`,
        department: newUser.employee.department?.name,
        designation: newUser.employee.designation?.title,
        avatarUrl: null,
        employmentStatus: 'ACTIVE'
      }
    }
  }
})
