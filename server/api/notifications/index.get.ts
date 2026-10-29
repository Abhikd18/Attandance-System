import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)

  const notifications = await prisma.notification.findMany({
    where: { userId: authUser.id },
    take: 30,
    orderBy: { createdAt: 'desc' }
  })

  const unreadCount = notifications.filter(n => !n.isRead).length

  return {
    notifications,
    unreadCount
  }
})
