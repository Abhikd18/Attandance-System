import type { H3Event } from 'h3'
import { getCookie, setCookie, deleteCookie, createError } from 'h3'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from './db'

export interface AuthTokenPayload {
  userId: string
  email: string
  roleName: string
  employeeId?: string
}

export interface AuthenticatedUser {
  id: string
  email: string
  isActive: boolean
  isFirstLogin: boolean
  role: {
    id: string
    name: string
    displayName: string
    isSystem: boolean
    permissions: string[]
  }
  employee?: {
    id: string
    employeeId: string
    firstName: string
    lastName: string
    fullName?: string
    departmentId?: string | null
    teamId?: string | null
    managerId?: string | null
    designationId?: string | null
    designationTitle?: string | null
    designationLevel?: number | null
    avatarUrl?: string | null
    phone?: string | null
    workLocation?: string | null
    employmentStatus: string
  } | null
}

const COOKIE_NAME = 'apex_auth_token'

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function generateToken(payload: AuthTokenPayload): string {
  const secret = process.env.JWT_SECRET || 'apex-enterprise-hr-jwt-secret-key-prod-2026-attendance'
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const secret = process.env.JWT_SECRET || 'apex-enterprise-hr-jwt-secret-key-prod-2026-attendance'
    return jwt.verify(token, secret) as AuthTokenPayload
  } catch {
    return null
  }
}

export function setAuthCookie(event: H3Event, token: string) {
  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/'
  })
}

export function clearAuthCookie(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, {
    path: '/'
  })
}

export async function getAuthenticatedUser(event: H3Event): Promise<AuthenticatedUser | null> {
  let token = getCookie(event, COOKIE_NAME)

  // Also support Authorization header
  if (!token) {
    const authHeader = event.node.req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    }
  }

  if (!token) {
    return null
  }

  const payload = verifyToken(token)
  if (!payload || !payload.userId) {
    return null
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      employee: {
        include: {
          systemRole: {
            include: {
              permissions: {
                include: {
                  permission: true
                }
              }
            }
          },
          designation: true
        }
      }
    }
  })

  if (!user || !user.isActive) {
    return null
  }

  // If user has employee and system role attached
  const role = user.employee?.systemRole
  const permissionsList = role?.permissions.map(p => p.permission.code) || []

  return {
    id: user.id,
    email: user.email,
    isActive: user.isActive,
    isFirstLogin: user.isFirstLogin,
    role: {
      id: role?.id || '',
      name: role?.name || 'EMPLOYEE',
      displayName: role?.displayName || 'Employee',
      isSystem: role?.isSystem ?? true,
      permissions: permissionsList
    },
    employee: user.employee ? {
      id: user.employee.id,
      employeeId: user.employee.employeeId,
      firstName: user.employee.firstName,
      lastName: user.employee.lastName,
      fullName: `${user.employee.firstName} ${user.employee.lastName}`,
      departmentId: user.employee.departmentId,
      teamId: user.employee.teamId,
      managerId: user.employee.managerId,
      designationId: user.employee.designationId,
      designationTitle: user.employee.designation?.title,
      designationLevel: user.employee.designation?.level,
      avatarUrl: user.employee.avatarUrl,
      phone: user.employee.phone,
      workLocation: user.employee.workLocation,
      employmentStatus: user.employee.employmentStatus
    } : null
  }
}

export async function requireAuth(event: H3Event): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser(event)
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Session missing or expired. Please log in.'
    })
  }
  if (!user.isActive) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden: Account has been suspended or deactivated.'
    })
  }
  return user
}

export async function requirePermission(event: H3Event, permissionCode: string): Promise<AuthenticatedUser> {
  const user = await requireAuth(event)
  // Super Admin always has full access
  if (user.role.name === 'SUPER_ADMIN') {
    return user
  }
  if (!user.role.permissions.includes(permissionCode)) {
    throw createError({
      statusCode: 403,
      statusMessage: `Forbidden: Missing required permission [${permissionCode}].`
    })
  }
  return user
}

export async function requireAnyPermission(event: H3Event, permissionCodes: string[]): Promise<AuthenticatedUser> {
  const user = await requireAuth(event)
  if (user.role.name === 'SUPER_ADMIN') {
    return user
  }
  const hasOne = permissionCodes.some(code => user.role.permissions.includes(code))
  if (!hasOne) {
    throw createError({
      statusCode: 403,
      statusMessage: `Forbidden: Missing one of the required permissions [${permissionCodes.join(', ')}].`
    })
  }
  return user
}

export async function requireSuperAdmin(event: H3Event): Promise<AuthenticatedUser> {
  const user = await requireAuth(event)
  if (user.role.name !== 'SUPER_ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden: Super Admin exclusive privilege required.'
    })
  }
  return user
}
