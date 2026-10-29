import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../utils/db'
import { requirePermission } from '../../utils/auth'
import { AttendancePolicySchema } from '../../utils/validators'
import { logAudit } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'CONFIGURE_POLICIES')
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Policy ID required' })
  }

  const existingPolicy = await prisma.attendancePolicy.findUnique({
    where: { id },
    include: { versions: { orderBy: { version: 'desc' }, take: 1 } }
  })

  if (!existingPolicy) {
    throw createError({ statusCode: 404, statusMessage: 'Policy not found' })
  }

  const validation = AttendancePolicySchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const data = validation.data
  const newVersionNumber = existingPolicy.currentVersion + 1
  const now = new Date()

  // Transaction: increment version, update policy name/desc, create new version snapshot
  const result = await prisma.$transaction(async (tx) => {
    const updatedPolicy = await tx.attendancePolicy.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description || null,
        currentVersion: newVersionNumber
      }
    })

    const newVersion = await tx.attendancePolicyVersion.create({
      data: {
        policyId: id,
        version: newVersionNumber,
        effectiveFrom: now,
        standardWorkingHours: data.standardWorkingHours,
        workdays: data.workdays,
        expectedCheckIn: data.expectedCheckIn,
        expectedCheckOut: data.expectedCheckOut,
        lateArrivalGraceMinutes: data.lateArrivalGraceMinutes,
        earlyDepartureThresholdMinutes: data.earlyDepartureThresholdMinutes,
        requiredDailyWorkMinutes: data.requiredDailyWorkMinutes,
        lunchDurationMinutes: data.lunchDurationMinutes,
        isLunchPaid: data.isLunchPaid,
        allowBreakPause: data.allowBreakPause,
        maxTotalBreakMinutes: data.maxTotalBreakMinutes,
        overtimeThresholdMinutes: data.overtimeThresholdMinutes,
        halfDayThresholdMinutes: data.halfDayThresholdMinutes,
        allowMultipleSessions: data.allowMultipleSessions,
        allowSelfCorrection: data.allowSelfCorrection,
        requireApprovalForCorrection: data.requireApprovalForCorrection,
        changeReason: data.changeReason || `Updated by ${authUser.email}`
      }
    })

    return { updatedPolicy, newVersion }
  })

  await logAudit({
    userId: authUser.id,
    action: 'ATTENDANCE_POLICY_VERSION_CREATED',
    entityType: 'AttendancePolicy',
    entityId: id,
    details: {
      newVersion: newVersionNumber,
      effectiveFrom: now.toISOString(),
      lunchDuration: data.lunchDurationMinutes,
      gracePeriod: data.lateArrivalGraceMinutes,
      reason: data.changeReason
    }
  })

  return {
    success: true,
    message: `Attendance policy updated to version ${newVersionNumber}. Historical attendance remains protected.`,
    ...result
  }
})
