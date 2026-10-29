import { defineEventHandler, readBody, createError } from 'h3'
import { requireSuperAdmin } from '../../utils/auth'
import { PromoteDemoteSchema } from '../../utils/validators'
import { executePromotionDemotion } from '../../services/promotion.service'

export default defineEventHandler(async (event) => {
  const superAdmin = await requireSuperAdmin(event)

  if (!superAdmin.employee?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Acting Super Admin must have an active employee record.'
    })
  }

  const body = await readBody(event)
  const validation = PromoteDemoteSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const result = await executePromotionDemotion({
    actingAdminId: superAdmin.employee.id,
    actingAdminUserId: superAdmin.id,
    ...validation.data
  })

  return {
    success: true,
    message: `Employee ${validation.data.changeType.replace(/_/g, ' ')} executed successfully.`,
    ...result
  }
})
