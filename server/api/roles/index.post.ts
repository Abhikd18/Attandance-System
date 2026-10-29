import { defineEventHandler, readBody, createError } from 'h3'
import { z } from 'zod'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'

const CreateRoleSchema = z.object({
  displayName: z.string().min(2, 'Role name must be at least 2 characters'),
  description: z.string().optional(),
  permissionIds: z.array(z.string()).default([])
})

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'MANAGE_ROLES')
  const body = await readBody(event)

  const validation = CreateRoleSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { displayName, description, permissionIds } = validation.data
  const systemName = displayName.toUpperCase().replace(/\s+/g, '_')

  // Check unique name
  const existing = await prisma.role.findFirst({
    where: {
      OR: [
        { name: systemName },
        { displayName }
      ]
    }
  })
  if (existing) {
    throw createError({ statusCode: 400, statusMessage: 'A role with this name already exists' })
  }

  const role = await prisma.$transaction(async (tx) => {
    const newRole = await tx.role.create({
      data: {
        name: systemName,
        displayName,
        description,
        isSystem: false,
        isActive: true
      }
    })

    if (permissionIds.length > 0) {
      for (const pId of permissionIds) {
        await tx.rolePermission.create({
          data: {
            roleId: newRole.id,
            permissionId: pId
          }
        })
      }
    }

    return newRole
  })

  await logAudit({
    userId: authUser.id,
    action: 'ROLE_CREATED',
    entityType: 'Role',
    entityId: role.id,
    details: { displayName, permissionsCount: permissionIds.length }
  })

  return {
    success: true,
    message: `Role "${displayName}" created successfully.`,
    role
  }
})
