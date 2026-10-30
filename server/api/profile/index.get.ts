import { defineEventHandler, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    include: {
      employee: {
        include: {
          department: true,
          designation: true,
          team: true,
          manager: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeId: true,
              email: true
            }
          },
          systemRole: {
            include: {
              permissions: {
                include: {
                  permission: true
                }
              }
            }
          }
        }
      }
    }
  })

  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  const role = user.employee?.systemRole || {
    id: authUser.role.id,
    name: authUser.role.name,
    displayName: authUser.role.displayName,
    permissions: []
  }

  const permissions = user.employee?.systemRole?.permissions?.map(p => p.permission.code) || authUser.role.permissions || []

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      isActive: user.isActive,
      isFirstLogin: user.isFirstLogin,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      role: {
        id: role.id,
        name: role.name,
        displayName: role.displayName,
        permissions
      },
      employee: user.employee ? {
        id: user.employee.id,
        employeeId: user.employee.employeeId,
        firstName: user.employee.firstName,
        lastName: user.employee.lastName,
        fullName: `${user.employee.firstName} ${user.employee.lastName}`,
        email: user.employee.email,
        phone: user.employee.phone,
        avatarUrl: user.employee.avatarUrl,
        workLocation: user.employee.workLocation,
        employmentStatus: user.employee.employmentStatus,
        joiningDate: user.employee.joiningDate,
        timezone: user.employee.timezone,
        department: user.employee.department,
        designation: user.employee.designation,
        team: user.employee.team,
        manager: user.employee.manager,
        systemRole: user.employee.systemRole ? {
          id: user.employee.systemRole.id,
          name: user.employee.systemRole.name,
          displayName: user.employee.systemRole.displayName
        } : null
      } : null
    }
  }
})
