import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding ApexHR Database...')

  // 1. Company Settings
  await prisma.companySettings.upsert({
    where: { id: 'default-company-settings' },
    update: {},
    create: {
      id: 'default-company-settings',
      companyName: 'Apex Innovations Global Inc.',
      defaultTimezone: 'UTC',
      workWeekStart: 'MONDAY',
      allowMobileCheckin: true,
    }
  })

  // 2. Permissions
  const permissionsData = [
    { code: 'VIEW_DASHBOARD', name: 'View Dashboard', category: 'General', description: 'Access system dashboards' },
    { code: 'MANAGE_EMPLOYEES', name: 'Manage Employees', category: 'Employees', description: 'View and list all employees' },
    { code: 'CREATE_EDIT_EMPLOYEES', name: 'Create and Edit Employees', category: 'Employees', description: 'Create, update, and deactivate employees' },
    { code: 'MANAGE_DEPARTMENTS', name: 'Manage Departments', category: 'Organization', description: 'Create and manage departments and teams' },
    { code: 'MANAGE_ROLES', name: 'Manage Roles', category: 'Administration', description: 'Create and configure roles and permissions' },
    { code: 'CONFIGURE_POLICIES', name: 'Configure Policies', category: 'Administration', description: 'Configure attendance and break policies' },
    { code: 'VIEW_ATTENDANCE', name: 'View Attendance Records', category: 'Attendance', description: 'View company-wide attendance logs' },
    { code: 'EDIT_ATTENDANCE', name: 'Edit Attendance Records', category: 'Attendance', description: 'Manually adjust attendance records' },
    { code: 'APPROVE_ATTENDANCE_CORRECTIONS', name: 'Approve Corrections', category: 'Attendance', description: 'Approve or reject employee attendance correction requests' },
    { code: 'VIEW_TEAM_ATTENDANCE', name: 'View Team Attendance', category: 'Attendance', description: 'View attendance for assigned direct reports' },
    { code: 'VIEW_MONTHLY_REPORTS', name: 'View Monthly HR Reports', category: 'Reports', description: 'Access monthly attendance spreadsheet and summaries' },
    { code: 'EXPORT_REPORTS', name: 'Export Reports', category: 'Reports', description: 'Export reports to Excel, CSV, and PDF' },
    { code: 'MANAGE_HOLIDAYS_LEAVE', name: 'Manage Holidays & Leaves', category: 'Leaves', description: 'Configure holidays and manage leave requests' },
    { code: 'VIEW_AUDIT_LOGS', name: 'View Audit Logs', category: 'Security', description: 'Inspect audit trail and security history' },
    { code: 'MANAGE_SETTINGS', name: 'Manage Settings', category: 'Administration', description: 'Configure system settings' },
    { code: 'SUPERADMIN_PROMOTION_DEMOTION', name: 'Super Admin Promotions & Demotions', category: 'Hierarchy', description: 'Promote, demote, transfer, and adjust organizational hierarchy' },
  ]

  const permissions = {}
  for (const p of permissionsData) {
    const record = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name, category: p.category, description: p.description },
      create: p
    })
    permissions[p.code] = record
  }

  // 3. System Roles
  const rolesData = [
    {
      name: 'SUPER_ADMIN',
      displayName: 'Super Admin',
      description: 'Unrestricted system control, hierarchy promotion/demotion, security governance',
      isSystem: true,
      permissionCodes: Object.keys(permissions)
    },
    {
      name: 'ADMIN',
      displayName: 'Administrator',
      description: 'System-wide administrative privileges and configuration',
      isSystem: true,
      permissionCodes: [
        'VIEW_DASHBOARD', 'MANAGE_EMPLOYEES', 'CREATE_EDIT_EMPLOYEES', 'MANAGE_DEPARTMENTS',
        'MANAGE_ROLES', 'CONFIGURE_POLICIES', 'VIEW_ATTENDANCE', 'EDIT_ATTENDANCE',
        'APPROVE_ATTENDANCE_CORRECTIONS', 'VIEW_TEAM_ATTENDANCE', 'VIEW_MONTHLY_REPORTS',
        'EXPORT_REPORTS', 'MANAGE_HOLIDAYS_LEAVE', 'VIEW_AUDIT_LOGS', 'MANAGE_SETTINGS'
      ]
    },
    {
      name: 'HR_MANAGER',
      displayName: 'HR Manager',
      description: 'Human resources management, attendance oversight, leaves, and reporting',
      isSystem: true,
      permissionCodes: [
        'VIEW_DASHBOARD', 'MANAGE_EMPLOYEES', 'CREATE_EDIT_EMPLOYEES', 'MANAGE_DEPARTMENTS',
        'VIEW_ATTENDANCE', 'EDIT_ATTENDANCE', 'APPROVE_ATTENDANCE_CORRECTIONS',
        'VIEW_MONTHLY_REPORTS', 'EXPORT_REPORTS', 'MANAGE_HOLIDAYS_LEAVE'
      ]
    },
    {
      name: 'TEAM_MANAGER',
      displayName: 'Team Manager',
      description: 'Team supervisor with access to direct reports and attendance approvals',
      isSystem: true,
      permissionCodes: [
        'VIEW_DASHBOARD', 'VIEW_TEAM_ATTENDANCE', 'APPROVE_ATTENDANCE_CORRECTIONS'
      ]
    },
    {
      name: 'EMPLOYEE',
      displayName: 'Employee',
      description: 'Standard staff member with access to personal clock-in and attendance history',
      isSystem: true,
      permissionCodes: [
        'VIEW_DASHBOARD'
      ]
    }
  ]

  const roles = {}
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description, isSystem: r.isSystem },
      create: { name: r.name, displayName: r.displayName, description: r.description, isSystem: r.isSystem }
    })
    roles[r.name] = role

    // Link permissions
    for (const code of r.permissionCodes) {
      if (permissions[code]) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: permissions[code].id
            }
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId: permissions[code].id
          }
        })
      }
    }
  }

  // 4. Departments
  const deptEng = await prisma.department.upsert({
    where: { code: 'ENG' },
    update: {},
    create: { name: 'Engineering & Technology', code: 'ENG', description: 'Core software development & infrastructure' }
  })
  const deptHR = await prisma.department.upsert({
    where: { code: 'HR' },
    update: {},
    create: { name: 'Human Resources', code: 'HR', description: 'Talent management, employee relations, compliance' }
  })
  const deptProduct = await prisma.department.upsert({
    where: { code: 'PROD' },
    update: {},
    create: { name: 'Product Management', code: 'PROD', description: 'Product strategy, roadmap, and delivery' }
  })

  // 5. Teams
  const teamFrontend = await prisma.team.upsert({
    where: { id: 'team-frontend-uuid' },
    update: {},
    create: { id: 'team-frontend-uuid', name: 'Frontend Engineering', departmentId: deptEng.id }
  })
  const teamBackend = await prisma.team.upsert({
    where: { id: 'team-backend-uuid' },
    update: {},
    create: { id: 'team-backend-uuid', name: 'Backend & Cloud Platform', departmentId: deptEng.id }
  })

  // 6. Designations
  const desigJunior = await prisma.designation.upsert({
    where: { title: 'Junior Software Engineer' },
    update: {},
    create: { title: 'Junior Software Engineer', level: 1, description: 'Entry level software engineering' }
  })
  const desigMid = await prisma.designation.upsert({
    where: { title: 'Software Engineer' },
    update: {},
    create: { title: 'Software Engineer', level: 2, description: 'Core software development' }
  })
  const desigSenior = await prisma.designation.upsert({
    where: { title: 'Senior Software Engineer' },
    update: {},
    create: { title: 'Senior Software Engineer', level: 3, description: 'Advanced architecture & mentoring' }
  })
  const desigLead = await prisma.designation.upsert({
    where: { title: 'Team Lead' },
    update: {},
    create: { title: 'Team Lead', level: 4, description: 'Technical leadership and team supervision' }
  })
  const desigHRManager = await prisma.designation.upsert({
    where: { title: 'HR Manager' },
    update: {},
    create: { title: 'HR Manager', level: 4, description: 'Department head of HR' }
  })
  const desigDirector = await prisma.designation.upsert({
    where: { title: 'Director of Technology' },
    update: {},
    create: { title: 'Director of Technology', level: 6, description: 'Executive technical director' }
  })

  // 7. Work Schedule
  const standardSchedule = await prisma.workSchedule.upsert({
    where: { id: 'standard-930-630-schedule' },
    update: {},
    create: {
      id: 'standard-930-630-schedule',
      name: 'Standard General Office (09:30 - 18:30)',
      expectedCheckIn: '09:30',
      expectedCheckOut: '18:30',
      standardDailyHours: 8.0,
      workdays: 'MON,TUE,WED,THU,FRI',
      isDefault: true
    }
  })

  // 8. Attendance Policy & Snapshot Version
  const defaultPolicy = await prisma.attendancePolicy.upsert({
    where: { id: 'default-corporate-policy' },
    update: {},
    create: {
      id: 'default-corporate-policy',
      name: 'Default Corporate Attendance Policy',
      description: 'Standard 8h work schedule, 50m unpaid lunch, 10m late grace period',
      isDefault: true,
      currentVersion: 1
    }
  })

  await prisma.attendancePolicyVersion.upsert({
    where: {
      policyId_version: {
        policyId: defaultPolicy.id,
        version: 1
      }
    },
    update: {},
    create: {
      policyId: defaultPolicy.id,
      version: 1,
      effectiveFrom: new Date('2026-01-01T00:00:00Z'),
      standardWorkingHours: 8.0,
      workdays: 'MON,TUE,WED,THU,FRI',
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
      halfDayThresholdMinutes: 240,
      allowMultipleSessions: true,
      allowSelfCorrection: true,
      requireApprovalForCorrection: true,
      changeReason: 'Initial company policy definition'
    }
  })

  // 9. Leave Types
  await prisma.leaveType.upsert({
    where: { code: 'ANNUAL' },
    update: {},
    create: { code: 'ANNUAL', name: 'Annual Paid Leave', daysAllowed: 14, isPaid: true }
  })
  await prisma.leaveType.upsert({
    where: { code: 'SICK' },
    update: {},
    create: { code: 'SICK', name: 'Medical / Sick Leave', daysAllowed: 10, isPaid: true }
  })
  await prisma.leaveType.upsert({
    where: { code: 'CASUAL' },
    update: {},
    create: { code: 'CASUAL', name: 'Casual Leave', daysAllowed: 7, isPaid: true }
  })

  // 10. Sample Holidays
  const holidayList = [
    { name: "New Year's Day", date: '2026-01-01', isRecurring: true, description: 'Global holiday' },
    { name: 'Labor Day', date: '2026-05-01', isRecurring: true, description: 'International Workers Day' },
    { name: 'Independence Day', date: '2026-07-04', isRecurring: true, description: 'National Holiday' },
    { name: 'Christmas Day', date: '2026-12-25', isRecurring: true, description: 'Winter Holiday' }
  ]
  for (const h of holidayList) {
    const existing = await prisma.holiday.findFirst({ where: { date: h.date } })
    if (!existing) {
      await prisma.holiday.create({ data: h })
    }
  }

  // 11. Seed Users and Employees
  const defaultPasswordHash = await bcrypt.hash('Admin@12345', 10)

  // A. Super Admin
  const superAdminUser = await prisma.user.upsert({
    where: { email: 'superadmin@apexcorp.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'superadmin@apexcorp.com',
      passwordHash: defaultPasswordHash,
      isFirstLogin: false,
      isActive: true
    }
  })
  await prisma.employee.upsert({
    where: { email: 'superadmin@apexcorp.com' },
    update: {},
    create: {
      employeeId: 'EMP-1001',
      userId: superAdminUser.id,
      firstName: 'Arthur',
      lastName: 'Pendleton',
      email: 'superadmin@apexcorp.com',
      phone: '+1-555-0199',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      departmentId: deptEng.id,
      designationId: desigDirector.id,
      systemRoleId: roles['SUPER_ADMIN'].id,
      workScheduleId: standardSchedule.id,
      attendancePolicyId: defaultPolicy.id,
      employmentStatus: 'ACTIVE',
      workLocation: 'HQ - Executive Suite'
    }
  })

  // B. HR Manager
  const hrUser = await prisma.user.upsert({
    where: { email: 'sarah.hr@apexcorp.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'sarah.hr@apexcorp.com',
      passwordHash: defaultPasswordHash,
      isFirstLogin: false,
      isActive: true
    }
  })
  await prisma.employee.upsert({
    where: { email: 'sarah.hr@apexcorp.com' },
    update: {},
    create: {
      employeeId: 'EMP-1002',
      userId: hrUser.id,
      firstName: 'Sarah',
      lastName: 'Jenkins',
      email: 'sarah.hr@apexcorp.com',
      phone: '+1-555-0144',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      departmentId: deptHR.id,
      designationId: desigHRManager.id,
      systemRoleId: roles['HR_MANAGER'].id,
      workScheduleId: standardSchedule.id,
      attendancePolicyId: defaultPolicy.id,
      employmentStatus: 'ACTIVE',
      workLocation: 'HQ - 3rd Floor HR'
    }
  })

  // C. Team Manager
  const leadUser = await prisma.user.upsert({
    where: { email: 'marcus.lead@apexcorp.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'marcus.lead@apexcorp.com',
      passwordHash: defaultPasswordHash,
      isFirstLogin: false,
      isActive: true
    }
  })
  const leadEmp = await prisma.employee.upsert({
    where: { email: 'marcus.lead@apexcorp.com' },
    update: {},
    create: {
      employeeId: 'EMP-1003',
      userId: leadUser.id,
      firstName: 'Marcus',
      lastName: 'Vance',
      email: 'marcus.lead@apexcorp.com',
      phone: '+1-555-0155',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      departmentId: deptEng.id,
      teamId: teamFrontend.id,
      designationId: desigLead.id,
      systemRoleId: roles['TEAM_MANAGER'].id,
      workScheduleId: standardSchedule.id,
      attendancePolicyId: defaultPolicy.id,
      employmentStatus: 'ACTIVE',
      workLocation: 'HQ - Engineering Hub'
    }
  })

  // Update team leader
  await prisma.team.update({
    where: { id: teamFrontend.id },
    data: { leaderId: leadEmp.id }
  })

  // D. Developers reporting to Marcus
  const alexUser = await prisma.user.upsert({
    where: { email: 'alex.dev@apexcorp.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'alex.dev@apexcorp.com',
      passwordHash: defaultPasswordHash,
      isFirstLogin: false,
      isActive: true
    }
  })
  const alexEmp = await prisma.employee.upsert({
    where: { email: 'alex.dev@apexcorp.com' },
    update: {},
    create: {
      employeeId: 'EMP-1004',
      userId: alexUser.id,
      firstName: 'Alex',
      lastName: 'Chen',
      email: 'alex.dev@apexcorp.com',
      phone: '+1-555-0177',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      departmentId: deptEng.id,
      teamId: teamFrontend.id,
      designationId: desigSenior.id,
      systemRoleId: roles['EMPLOYEE'].id,
      managerId: leadEmp.id,
      workScheduleId: standardSchedule.id,
      attendancePolicyId: defaultPolicy.id,
      employmentStatus: 'ACTIVE',
      workLocation: 'HQ - Engineering Hub'
    }
  })

  const elenaUser = await prisma.user.upsert({
    where: { email: 'elena.dev@apexcorp.com' },
    update: { passwordHash: defaultPasswordHash },
    create: {
      email: 'elena.dev@apexcorp.com',
      passwordHash: defaultPasswordHash,
      isFirstLogin: false,
      isActive: true
    }
  })
  const elenaEmp = await prisma.employee.upsert({
    where: { email: 'elena.dev@apexcorp.com' },
    update: {},
    create: {
      employeeId: 'EMP-1005',
      userId: elenaUser.id,
      firstName: 'Elena',
      lastName: 'Rostova',
      email: 'elena.dev@apexcorp.com',
      phone: '+1-555-0188',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      departmentId: deptEng.id,
      teamId: teamFrontend.id,
      designationId: desigMid.id,
      systemRoleId: roles['EMPLOYEE'].id,
      managerId: leadEmp.id,
      workScheduleId: standardSchedule.id,
      attendancePolicyId: defaultPolicy.id,
      employmentStatus: 'ACTIVE',
      workLocation: 'HQ - Engineering Hub'
    }
  })

  // 12. Create sample realistic attendance data for the current month so HR Reports are immediately populated!
  console.log('Generating sample attendance records for October 2026...')
  const policyVersion = await prisma.attendancePolicyVersion.findFirst({
    where: { policyId: defaultPolicy.id, version: 1 }
  })

  const employees = [alexEmp, elenaEmp, leadEmp]
  for (const emp of employees) {
    // Generate dates for working days 2026-10-01 to 2026-10-27
    for (let day = 1; day <= 27; day++) {
      const dateStr = `2026-10-${String(day).padStart(2, '0')}`
      const dateObj = new Date(`${dateStr}T09:30:00Z`)
      const dayOfWeek = dateObj.getUTCDay()

      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        continue
      }

      // Variation: some on-time, some late, some leave
      const isLate = (day % 7 === 0)
      const isAbsent = (emp.id === elenaEmp.id && day === 14)
      const isOnLeave = (emp.id === alexEmp.id && day === 20)

      if (isAbsent) {
        await prisma.attendanceDay.upsert({
          where: { employeeId_date: { employeeId: emp.id, date: dateStr } },
          update: {},
          create: {
            employeeId: emp.id,
            date: dateStr,
            policyVersionId: policyVersion?.id,
            status: 'ABSENT',
            scheduledMinutes: 480,
            netWorkMinutes: 0
          }
        })
        continue
      }

      if (isOnLeave) {
        await prisma.attendanceDay.upsert({
          where: { employeeId_date: { employeeId: emp.id, date: dateStr } },
          update: {},
          create: {
            employeeId: emp.id,
            date: dateStr,
            policyVersionId: policyVersion?.id,
            status: 'ON_LEAVE',
            scheduledMinutes: 480,
            netWorkMinutes: 0,
            notes: 'Approved Annual Leave'
          }
        })
        continue
      }

      const inHour = isLate ? '09:48:00' : '09:25:00'
      const checkInUtc = new Date(`${dateStr}T${inHour}Z`)
      const checkOutUtc = new Date(`${dateStr}T18:35:00Z`)

      const lunchStart = new Date(`${dateStr}T13:00:00Z`)
      const lunchEnd = new Date(`${dateStr}T13:50:00Z`)

      // Net working calculation: 09:25 to 18:35 is 550 minutes. Minus 50m lunch = 500m (8h 20m)
      const totalWorkMins = 550
      const unpaidBreakMins = 50
      const netWorkMins = totalWorkMins - unpaidBreakMins
      const lateMins = isLate ? 18 : 0
      const overtimeMins = netWorkMins > 480 ? (netWorkMins - 480) : 0

      const attDay = await prisma.attendanceDay.upsert({
        where: { employeeId_date: { employeeId: emp.id, date: dateStr } },
        update: {},
        create: {
          employeeId: emp.id,
          date: dateStr,
          policyVersionId: policyVersion?.id,
          firstCheckInTime: checkInUtc,
          lastCheckOutTime: checkOutUtc,
          totalWorkMinutes: totalWorkMins,
          totalBreakMinutes: 50,
          unpaidBreakMinutes: 50,
          paidBreakMinutes: 0,
          netWorkMinutes: netWorkMins,
          scheduledMinutes: 480,
          overtimeMinutes: overtimeMins,
          lateMinutes: lateMins,
          earlyDepartureMinutes: 0,
          status: isLate ? 'LATE' : 'PRESENT'
        }
      })

      // Work session
      const ws = await prisma.workSession.create({
        data: {
          attendanceDayId: attDay.id,
          sessionNumber: 1,
          checkInTime: checkInUtc,
          checkOutTime: checkOutUtc,
          durationMinutes: totalWorkMins,
          status: 'COMPLETED'
        }
      })

      // Break session
      const bs = await prisma.breakSession.create({
        data: {
          attendanceDayId: attDay.id,
          workSessionId: ws.id,
          breakType: 'LUNCH',
          isPaid: false,
          startTime: lunchStart,
          endTime: lunchEnd,
          totalCountedMinutes: 50,
          totalPausedMinutes: 0,
          isPaused: false,
          overrunMinutes: 0,
          status: 'COMPLETED'
        }
      })

      await prisma.breakEvent.createMany({
        data: [
          { breakSessionId: bs.id, eventType: 'START', timestamp: lunchStart, elapsedCountedSeconds: 0 },
          { breakSessionId: bs.id, eventType: 'END', timestamp: lunchEnd, elapsedCountedSeconds: 3000 }
        ]
      })
    }
  }

  console.log('Seeding completed successfully!')
  console.log('---------------------------------------------------------')
  console.log('Demo Accounts for immediate login:')
  console.log('Super Admin:  superadmin@apexcorp.com | Admin@12345')
  console.log('HR Manager:   sarah.hr@apexcorp.com   | Admin@12345')
  console.log('Team Lead:    marcus.lead@apexcorp.com| Admin@12345')
  console.log('Employee 1:   alex.dev@apexcorp.com   | Admin@12345')
  console.log('Employee 2:   elena.dev@apexcorp.com  | Admin@12345')
  console.log('---------------------------------------------------------')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
