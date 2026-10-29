import { defineEventHandler, getQuery } from 'h3'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'VIEW_AUDIT_LOGS')

  const query = getQuery(event)
  const action = query.action ? String(query.action) : undefined
  const entityType = query.entityType ? String(query.entityType) : undefined
  const limit = query.limit ? parseInt(String(query.limit), 10) : 50

  const where: any = {}
  if (action) where.action = { contains: action }
  if (entityType) where.entityType = entityType

  const logs = await prisma.auditLog.findMany({
    where,
    take: limit,
    orderBy: { timestamp: 'desc' },
    include: {
      user: {
        include: { employee: true }
      }
    }
  })

  return {
    logs: logs.map(l => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      details: l.detailsJson ? JSON.parse(l.detailsJson) : null,
      ipAddress: l.ipAddress,
      timestamp: l.timestamp,
      actorEmail: l.user?.email || 'System',
      actorName: l.user?.employee ? `${l.user.employee.firstName} ${l.user.employee.lastName}` : (l.user?.email || 'System')
    }))
  }
})
