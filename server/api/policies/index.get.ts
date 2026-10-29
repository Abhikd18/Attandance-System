import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const policies = await prisma.attendancePolicy.findMany({
    include: {
      versions: {
        orderBy: { version: 'desc' }
      },
      _count: {
        select: { employees: true }
      }
    },
    orderBy: { createdAt: 'asc' }
  })

  return {
    policies: policies.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      isDefault: p.isDefault,
      isActive: p.isActive,
      currentVersion: p.currentVersion,
      employeeCount: p._count.employees,
      latestVersion: p.versions[0] || null,
      history: p.versions
    }))
  }
})
