import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const departments = await prisma.department.findMany({
    include: {
      teams: true,
      _count: { select: { employees: true } }
    },
    orderBy: { name: 'asc' }
  })

  return { departments }
})
