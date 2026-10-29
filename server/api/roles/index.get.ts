import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const roles = await prisma.role.findMany({
    include: {
      permissions: {
        include: { permission: true }
      },
      _count: {
        select: { employees: true }
      }
    },
    orderBy: { createdAt: 'asc' }
  })

  return {
    roles: roles.map(r => ({
      id: r.id,
      name: r.name,
      displayName: r.displayName,
      description: r.description,
      isSystem: r.isSystem,
      isActive: r.isActive,
      employeeCount: r._count.employees,
      permissions: r.permissions.map(p => ({
        id: p.permission.id,
        code: p.permission.code,
        name: p.permission.name,
        category: p.permission.category
      }))
    }))
  }
})
