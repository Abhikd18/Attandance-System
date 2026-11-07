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

  let user: any = null
  try {
    user = await prisma.user.findUnique({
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
  } catch (dbErr: any) {
    console.error('Database connection / query error:', dbErr)
    const dbUrl = process.env.DATABASE_URL || ''
    if (!dbUrl) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Database configuration missing: DATABASE_URL is not set in Vercel environment variables. Please add a PostgreSQL connection string in Vercel settings.'
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: `Database error: ${dbErr.message || 'Unable to connect to database. Please ensure database tables are created with `npx prisma db push` and seeded.'}`
    })
  }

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
  const permissions = role?.permissions.map((p: any) => p.permission.code) || []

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
