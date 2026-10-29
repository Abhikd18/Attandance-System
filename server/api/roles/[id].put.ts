import { defineEventHandler, readBody, createError } from 'h3'
import { z } from 'zod'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'
import { logAudit } from '../../services/audit.service'

const UpdateRoleSchema = z.object({
  displayName: z.string().min(2).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  permissionIds: z.array(z.string()).optional()
})

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'MANAGE_ROLES')
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Role ID required' })
  }

  const role = await prisma.role.findUnique({ where: { id } })
  if (!role) {
    throw createError({ statusCode: 404, statusMessage: 'Role not found' })
  }

  const validation = UpdateRoleSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const data = validation.data

  await prisma.$transaction(async (tx) => {
    // Update role details
    await tx.role.update({
      where: { id },
      data: {
        displayName: data.displayName !== undefined ? data.displayName : role.displayName,
        description: data.description !== undefined ? data.description : role.description,
        isActive: data.isActive !== undefined ? data.isActive : role.isActive
      }
    })

    // If permissionIds provided, sync role permissions
    if (data.permissionIds !== undefined) {
      await tx.rolePermission.deleteMany({ where: { roleId: id } })
      for (const pId of data.permissionIds) {
        await tx.rolePermission.create({
          data: {
            roleId: id,
            permissionId: pId
          }
        })
      }
    }
  })

  await logAudit({
    userId: authUser.id,
    action: 'ROLE_UPDATED',
    entityType: 'Role',
    entityId: id,
    details: data
  })

  return {
    success: true,
    message: 'Role updated successfully.'
  }
})
