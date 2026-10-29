import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const designations = await prisma.designation.findMany({
    orderBy: { level: 'asc' }
  })

  return { designations }
})
