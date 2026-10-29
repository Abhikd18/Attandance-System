import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { verifyPassword, generateToken, setAuthCookie } from '../../utils/auth'
import { LoginSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const validation = LoginSchema.safeParse(body)

  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { email, password } = validation.data

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    include: {
      employee: {
        include: {
          systemRole: {
            include: {
              permissions: {
                include: { permission: true }
              }
            }
          },
          designation: true,
          department: true
        }
      }
    }
  })

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid credentials. Please check your email and password.'
    })
  }

  if (!user.isActive) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Account is deactivated or suspended. Please contact your HR administrator.'
    })
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash)
  if (!isPasswordValid) {
    await logAudit({
      userId: user.id,
      action: 'AUTH_LOGIN_FAILED',
      entityType: 'User',
      entityId: user.id,
      details: { email }
    })
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid credentials. Please check your email and password.'
    })
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() }
  })

  const role = user.employee?.systemRole
  const permissions = role?.permissions.map(p => p.permission.code) || []

  const token = generateToken({
    userId: user.id,
    email: user.email,
    roleName: role?.name || 'EMPLOYEE',
    employeeId: user.employee?.id
  })

  setAuthCookie(event, token)

  await logAudit({
    userId: user.id,
    action: 'AUTH_LOGIN_SUCCESS',
    entityType: 'User',
    entityId: user.id,
    details: { email: user.email, role: role?.name }
  })

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      isFirstLogin: user.isFirstLogin,
      role: {
        id: role?.id || '',
        name: role?.name || 'EMPLOYEE',
        displayName: role?.displayName || 'Employee',
        permissions
      },
      employee: user.employee ? {
        id: user.employee.id,
        employeeId: user.employee.employeeId,
        firstName: user.employee.firstName,
        lastName: user.employee.lastName,
        fullName: `${user.employee.firstName} ${user.employee.lastName}`,
        department: user.employee.department?.name,
        designation: user.employee.designation?.title,
        avatarUrl: user.employee.avatarUrl,
        employmentStatus: user.employee.employmentStatus
      } : null
    }
  }
})
