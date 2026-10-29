import prisma from '../utils/db'

export interface CreateAuditLogParams {
  userId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  details?: Record<string, any> | string
  ipAddress?: string | null
}

export async function logAudit({
  userId,
  action,
  entityType,
  entityId,
  details,
  ipAddress
}: CreateAuditLogParams) {
  try {
    const detailsJson = typeof details === 'string'
      ? details
      : details ? JSON.stringify(details) : null

    return await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        entityType,
        entityId: entityId || null,
        detailsJson,
        ipAddress: ipAddress || null
      }
    })
  } catch (err) {
    console.error('Failed to write audit log:', err)
  }
}

export async function sendNotification(
  userId: string,
  title: string,
  message: string,
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT' = 'INFO',
  link?: string
) {
  try {
    return await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
        link: link || null
      }
    })
  } catch (err) {
    console.error('Failed to create notification:', err)
  }
}
