import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requireAuth, requirePermission } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method

  if (method === 'GET') {
    await requireAuth(event)
    const holidays = await prisma.holiday.findMany({
      orderBy: { date: 'asc' }
    })
    return { holidays }
  }

  if (method === 'POST') {
    const authUser = await requirePermission(event, 'MANAGE_HOLIDAYS_LEAVE')
    const body = await readBody(event)

    if (!body?.name || !body?.date) {
      throw createError({ statusCode: 400, statusMessage: 'Holiday name and date are required' })
    }

    const holiday = await prisma.holiday.create({
      data: {
        name: body.name,
        date: body.date,
        isRecurring: Boolean(body.isRecurring),
        departmentId: body.departmentId || null,
        location: body.location || null,
        description: body.description || null
      }
    })

    await logAudit({
      userId: authUser.id,
      action: 'HOLIDAY_CREATED',
      entityType: 'Holiday',
      entityId: holiday.id,
      details: { name: holiday.name, date: holiday.date }
    })

    return { success: true, holiday }
  }
})
