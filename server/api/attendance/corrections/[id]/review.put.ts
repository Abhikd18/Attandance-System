import { defineEventHandler, readBody, createError } from 'h3'
import prisma from '../../../../utils/db'
import { requirePermission } from '../../../../utils/auth'
import { ReviewCorrectionSchema } from '../../../../utils/validators'
import { calculateAttendanceDayMetrics } from '../../../../utils/calculations'
import { logAudit, sendNotification } from '../../../../services/audit.service'

export default defineEventHandler(async (event) => {
  const authUser = await requirePermission(event, 'APPROVE_ATTENDANCE_CORRECTIONS')
  const id = event.context.params?.id
  const body = await readBody(event)

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Correction ID required' })
  }

  const validation = ReviewCorrectionSchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      statusMessage: validation.error.errors[0].message
    })
  }

  const { status, reviewComments } = validation.data

  const request = await prisma.attendanceCorrectionRequest.findUnique({
    where: { id },
    include: {
      employee: {
        include: {
          attendancePolicy: {
            include: {
              versions: { orderBy: { version: 'desc' }, take: 1 }
            }
          }
        }
      },
      attendanceDay: {
        include: { workSessions: true, breakSessions: true, policyVersion: true }
      }
    }
  })

  if (!request) {
    throw createError({ statusCode: 404, statusMessage: 'Correction request not found' })
  }

  if (request.status !== 'PENDING') {
    throw createError({ statusCode: 400, statusMessage: `Request already resolved as ${request.status}` })
  }

  const now = new Date()

  // Update correction request record
  const updatedRequest = await prisma.attendanceCorrectionRequest.update({
    where: { id },
    data: {
      status,
      reviewerId: authUser.id,
      reviewedAt: now,
      reviewComments: reviewComments || null
    }
  })

  if (status === 'APPROVED' && request.requestedCheckIn) {
    const policy = request.attendanceDay?.policyVersion ||
      request.employee.attendancePolicy?.versions[0] || {
        standardWorkingHours: 8.0,
        expectedCheckIn: '09:30',
        expectedCheckOut: '18:30',
        lateArrivalGraceMinutes: 10,
        earlyDepartureThresholdMinutes: 15,
        requiredDailyWorkMinutes: 480,
        lunchDurationMinutes: 50,
        isLunchPaid: false,
        allowBreakPause: true,
        maxTotalBreakMinutes: 90,
        overtimeThresholdMinutes: 480,
        halfDayThresholdMinutes: 240
      }

    let attDay = request.attendanceDay

    if (!attDay) {
      // Create attendance day if it was absent or missing
      attDay = await prisma.attendanceDay.create({
        data: {
          employeeId: request.employeeId,
          date: request.date,
          policyVersionId: request.employee.attendancePolicy?.versions[0]?.id || null,
          firstCheckInTime: request.requestedCheckIn,
          lastCheckOutTime: request.requestedCheckOut || request.requestedCheckIn,
          status: 'PRESENT',
          isCorrected: true
        },
        include: { workSessions: true, breakSessions: true, policyVersion: true }
      })
    }

    // Add corrected work session
    const diffMs = request.requestedCheckOut
      ? Math.max(0, new Date(request.requestedCheckOut).getTime() - new Date(request.requestedCheckIn).getTime())
      : 480 * 60 * 1000
    const durationMinutes = Math.floor(diffMs / (1000 * 60))

    await prisma.workSession.create({
      data: {
        attendanceDayId: attDay.id,
        sessionNumber: (attDay.workSessions?.length || 0) + 1,
        checkInTime: request.requestedCheckIn,
        checkOutTime: request.requestedCheckOut,
        durationMinutes,
        status: 'COMPLETED',
        deviceInfo: `Approved Correction by ${authUser.email}`
      }
    })

    // Recalculate
    const allSessions = await prisma.workSession.findMany({ where: { attendanceDayId: attDay.id } })
    const allBreaks = await prisma.breakSession.findMany({ where: { attendanceDayId: attDay.id } })

    const metrics = calculateAttendanceDayMetrics(request.date, allSessions, allBreaks, policy as any)

    await prisma.attendanceDay.update({
      where: { id: attDay.id },
      data: {
        firstCheckInTime: metrics.firstCheckInTime,
        lastCheckOutTime: metrics.lastCheckOutTime,
        totalWorkMinutes: metrics.totalWorkMinutes,
        netWorkMinutes: metrics.netWorkMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        lateMinutes: metrics.lateMinutes,
        earlyDepartureMinutes: metrics.earlyDepartureMinutes,
        status: metrics.status,
        hasMissingCheckout: metrics.hasMissingCheckout,
        isCorrected: true
      }
    })
  }

  // Audit Log
  await logAudit({
    userId: authUser.id,
    action: `ATTENDANCE_CORRECTION_${status}`,
    entityType: 'AttendanceCorrectionRequest',
    entityId: id,
    details: {
      employeeId: request.employeeId,
      status,
      date: request.date,
      comments: reviewComments
    }
  })

  // Notify Employee
  await sendNotification(
    request.employee.userId,
    `Attendance Correction ${status}`,
    `Your correction request for ${request.date} was ${status.toLowerCase()} by HR. ${reviewComments ? 'Comments: ' + reviewComments : ''}`,
    status === 'APPROVED' ? 'SUCCESS' : 'ALERT'
  )

  return {
    success: true,
    message: `Correction request has been ${status.toLowerCase()}.`,
    updatedRequest
  }
})
