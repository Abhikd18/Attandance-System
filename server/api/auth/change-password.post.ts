import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth, verifyPassword, hashPassword } from '../../utils/auth'
import { ChangePasswordSchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requireAuth(event)
  const body = await readBody(event)

  const validation = ChangePasswordSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { currentPassword, newPassword } = validation.data

  const user = await prisma.user.findUnique({
    where: { id: authUser.id }
  })

  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  const isCurrentValid = await verifyPassword(currentPassword, user.passwordHash)
  if (!isCurrentValid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Current password does not match.'
    })
  }

  const newHash = await hashPassword(newPassword)

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newHash,
      isFirstLogin: false
    }
  })

  await logAudit({
    userId: user.id,
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user.id
  })

  return {
    success: true,
    message: 'Password has been updated successfully.'
  }
})
