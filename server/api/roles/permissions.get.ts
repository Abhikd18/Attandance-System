import { defineEventHandler } from 'h3'
import prisma from '../../utils/db'
import { requireAuth } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const permissions = await prisma.permission.findMany({
    orderBy: [
      { category: 'asc' },
      { name: 'asc' }
    ]
  })

  // Group by category
  const grouped: Record<string, typeof permissions> = {}
  for (const p of permissions) {
    if (!grouped[p.category]) grouped[p.category] = []
    grouped[p.category].push(p)
  }

  return {
    permissions,
    grouped
  }
})
