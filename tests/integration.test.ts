import { describe, it, expect, beforeAll } from 'vitest'
import prisma from '../server/utils/db'
import { processCheckIn, processCheckOut } from '../server/services/attendance.service'
import { executePromotionDemotion } from '../server/services/promotion.service'

describe('Enterprise Integration Tests: Attendance & Super Admin Governance', () => {
  let testEmp1: any
  let testEmp2: any
  let superAdminUser: any
  let superAdminEmp: any

  beforeAll(async () => {
    // Look up seeded employees
    testEmp1 = await prisma.employee.findFirst({
      where: { email: 'alex.dev@apexcorp.com' },
      include: { systemRole: true, designation: true }
    })
    testEmp2 = await prisma.employee.findFirst({
      where: { email: 'elena.dev@apexcorp.com' },
      include: { systemRole: true, designation: true }
    })
    superAdminEmp = await prisma.employee.findFirst({
      where: { email: 'superadmin@apexcorp.com' },
      include: { systemRole: true, designation: true, user: true }
    })
    superAdminUser = superAdminEmp?.user
  })

  it('1. Allows first check-in of the day and prevents duplicate check-in', async () => {
    if (!testEmp1) return

    // Clean up any existing session for today for clean test
    const todayStr = new Date().toISOString().split('T')[0]
    await prisma.attendanceDay.deleteMany({
      where: { employeeId: testEmp1.id, date: todayStr }
    })

    // First check-in
    const checkInResult = await processCheckIn(testEmp1.id, '127.0.0.1', 'Starting test day')
    expect(checkInResult.newSession).toBeDefined()
    expect(checkInResult.newSession.status).toBe('ACTIVE')

    // Duplicate check-in attempt must fail
    await expect(
      processCheckIn(testEmp1.id, '127.0.0.1', 'Duplicate check-in attempt')
    ).rejects.toThrow(/Duplicate Check-In Prevented/i)
  })

  it('2. Completes check-out successfully and prevents check-out when no session active', async () => {
    if (!testEmp1) return

    // Check out active session
    const checkOutResult = await processCheckOut(testEmp1.id, '127.0.0.1', 'Ending test workday')
    expect(checkOutResult.closedSession.status).toBe('COMPLETED')
    expect(checkOutResult.updatedDay.lastCheckOutTime).toBeDefined()

    // Second checkout attempt must fail because no active session exists
    await expect(
      processCheckOut(testEmp1.id, '127.0.0.1', 'Second checkout attempt')
    ).rejects.toThrow(/Cannot Check Out: You do not have an active work session in progress/i)
  })

  it('3. Super Admin can promote an employee and logs immutable history', async () => {
    if (!superAdminEmp || !testEmp2) return

    const seniorDesig = await prisma.designation.findFirst({
      where: { title: 'Senior Software Engineer' }
    })

    const promoResult = await executePromotionDemotion({
      actingAdminId: superAdminEmp.id,
      actingAdminUserId: superAdminUser.id,
      employeeId: testEmp2.id,
      changeType: 'PROMOTION',
      newDesignationId: seniorDesig?.id,
      reason: 'Outstanding contribution to architecture and test coverage',
      effectiveDate: new Date()
    })

    expect(promoResult.history).toBeDefined()
    expect(promoResult.history.changeType).toBe('PROMOTION')
    expect(promoResult.history.newDesignation).toBe('Senior Software Engineer')
    expect(promoResult.updatedEmployee.designationId).toBe(seniorDesig?.id)

    // Verify history in database
    const historyRecord = await prisma.employeePromotionHistory.findFirst({
      where: { employeeId: testEmp2.id },
      orderBy: { createdAt: 'desc' }
    })
    expect(historyRecord?.reason).toContain('Outstanding contribution')
  })

  it('4. Prevents employee self-promotion or self-role change', async () => {
    if (!superAdminEmp) return

    // Super Admin attempting to promote themselves
    await expect(
      executePromotionDemotion({
        actingAdminId: superAdminEmp.id,
        actingAdminUserId: superAdminUser.id,
        employeeId: superAdminEmp.id, // Self-target!
        changeType: 'PROMOTION',
        reason: 'Attempting self promotion',
        effectiveDate: new Date()
      })
    ).rejects.toThrow(/Security Policy Violation: You cannot alter your own organizational rank/i)
  })

  it('5. Prevents demoting or deactivating the last active Super Admin', async () => {
    if (!superAdminEmp) return

    const employeeRole = await prisma.role.findFirst({ where: { name: 'EMPLOYEE' } })

    // Other admin attempting to demote last Super Admin
    await expect(
      executePromotionDemotion({
        actingAdminId: testEmp1.id,
        actingAdminUserId: 'external-user-id',
        employeeId: superAdminEmp.id,
        changeType: 'DEMOTION',
        newSystemRoleId: employeeRole?.id, // Strip Super Admin role!
        reason: 'Unauthorized attempt to remove super admin',
        effectiveDate: new Date()
      })
    ).rejects.toThrow(/Integrity Guard: Cannot demote, reassign role, or deactivate the last remaining active Super Admin/i)
  })
})
