import { defineEventHandler, createError } from 'h3'
import prisma from '../../../utils/db'
import { requireAuth } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const id = event.context.params?.id

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Notification ID required' })
  }

  await prisma.notification.updateMany({
    where: { id, userId: authUser.id },
    data: { isRead: true }
  })

  return { success: true }
})
