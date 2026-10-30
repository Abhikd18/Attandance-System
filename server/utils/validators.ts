import { z } from 'zod'

// Authentication Schemas
export const LoginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(6, 'Password must be at least 6 characters')
})

export const SignupSchema = z.object({
  firstName: z.string().min(1, 'First name is required').trim(),
  lastName: z.string().min(1, 'Last name is required').trim(),
  email: z.string().email('Invalid email address format').toLowerCase().trim(),
  password: z.string().min(6, 'Password must be at least 6 characters')
})

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
})

// Employee Schemas
export const CreateEmployeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  teamId: z.string().optional().nullable(),
  designationId: z.string().optional().nullable(),
  systemRoleId: z.string().min(1, 'System role is required'),
  managerId: z.string().optional().nullable(),
  joiningDate: z.string().optional().nullable(),
  workLocation: z.string().default('HQ Office'),
  workScheduleId: z.string().optional().nullable(),
  attendancePolicyId: z.string().optional().nullable(),
  temporaryPassword: z.string().optional()
})

export const UpdateEmployeeSchema = CreateEmployeeSchema.partial().extend({
  employmentStatus: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'RESIGNED', 'SUSPENDED']).optional()
})

// Super Admin Promotion/Demotion Schema
export const PromoteDemoteSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  changeType: z.enum(['PROMOTION', 'DEMOTION', 'LATERAL_TRANSFER', 'ROLE_CHANGE', 'STATUS_CHANGE']),
  newDesignationId: z.string().optional().nullable(),
  newDepartmentId: z.string().optional().nullable(),
  newTeamId: z.string().optional().nullable(),
  newManagerId: z.string().optional().nullable(),
  newSystemRoleId: z.string().optional().nullable(),
  newStatus: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'RESIGNED', 'SUSPENDED']).optional(),
  reason: z.string().min(5, 'A clear reason for this organizational change is required'),
  effectiveDate: z.string().default(() => new Date().toISOString())
})

// Attendance Schemas
export const AttendanceCheckInSchema = z.object({
  notes: z.string().optional()
})

export const AttendanceCheckOutSchema = z.object({
  notes: z.string().optional()
})

export const StartBreakSchema = z.object({
  breakType: z.enum(['LUNCH', 'TEA_COFFEE', 'PERSONAL', 'REST', 'CUSTOM']).default('LUNCH'),
  notes: z.string().optional()
})

export const BreakActionSchema = z.object({
  breakSessionId: z.string().min(1, 'Break session ID is required'),
  notes: z.string().optional()
})

// Attendance Correction Request Schema
export const AttendanceCorrectionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
  requestedCheckIn: z.string().optional().nullable(),
  requestedCheckOut: z.string().optional().nullable(),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
})

export const ReviewCorrectionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewComments: z.string().optional()
})

// Policy Schema
export const AttendancePolicySchema = z.object({
  name: z.string().min(1, 'Policy name is required'),
  description: z.string().optional().nullable(),
  standardWorkingHours: z.number().min(1).max(24).default(8.0),
  workdays: z.string().default('MON,TUE,WED,THU,FRI'),
  expectedCheckIn: z.string().regex(/^\d{2}:\d{2}$/, 'Must be in HH:MM format (e.g. 09:30)'),
  expectedCheckOut: z.string().regex(/^\d{2}:\d{2}$/, 'Must be in HH:MM format (e.g. 18:30)'),
  lateArrivalGraceMinutes: z.number().min(0).max(120).default(10),
  earlyDepartureThresholdMinutes: z.number().min(0).max(120).default(15),
  requiredDailyWorkMinutes: z.number().min(60).max(1440).default(480),
  lunchDurationMinutes: z.number().min(10).max(180).default(50),
  isLunchPaid: z.boolean().default(false),
  allowBreakPause: z.boolean().default(true),
  maxTotalBreakMinutes: z.number().min(10).max(360).default(90),
  overtimeThresholdMinutes: z.number().min(60).max(1440).default(480),
  halfDayThresholdMinutes: z.number().min(60).max(720).default(240),
  allowMultipleSessions: z.boolean().default(true),
  allowSelfCorrection: z.boolean().default(true),
  requireApprovalForCorrection: z.boolean().default(true),
  changeReason: z.string().optional()
})

// Leave Request Schema
export const LeaveRequestSchema = z.object({
  leaveTypeId: z.string().min(1, 'Leave type is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  totalDays: z.number().min(0.5).default(1.0),
  isHalfDay: z.boolean().default(false),
  halfDayType: z.enum(['FIRST_HALF', 'SECOND_HALF']).optional().nullable(),
  reason: z.string().min(5, 'Reason is required')
})
