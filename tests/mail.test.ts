import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import nodemailer from 'nodemailer'
import {
  buildRegistrationEmailHtml,
  buildRegistrationEmailText,
  getAdminNotificationRecipients,
  notifyAdminOnNewRegistration,
  resetMailTransporter
} from '../server/services/mail.service'

describe('Admin Email Notification on User Registration', () => {
  const samplePayload = {
    user: {
      id: 'test-user-uuid-1',
      email: 'newuser@example.com',
      createdAt: new Date('2026-11-07T12:00:00Z')
    },
    employee: {
      id: 'test-emp-uuid-1',
      employeeId: 'EMP-2048',
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'newuser@example.com',
      department: { name: 'Engineering & Technology' },
      designation: { title: 'Frontend Developer' },
      joiningDate: new Date('2026-11-07T12:00:00Z')
    },
    role: {
      id: 'role-emp-uuid',
      name: 'EMPLOYEE',
      displayName: 'Staff Employee'
    }
  }

  const originalEnv = { ...process.env }

  beforeEach(async () => {
    process.env = { ...originalEnv }
    resetMailTransporter()
    const prisma = (await import('../server/utils/db')).default
    vi.spyOn(prisma.user, 'findMany').mockResolvedValue([])
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    resetMailTransporter()
    vi.restoreAllMocks()
  })

  it('queries admin users from database and notifies them', async () => {
    const prisma = (await import('../server/utils/db')).default
    vi.spyOn(prisma.user, 'findMany').mockResolvedValue([
      {
        id: 'admin-user-1',
        email: 'boss@apexcorp.com',
        employee: { email: 'boss@apexcorp.com' }
      }
    ] as any)

    const { emails, userIds } = await getAdminNotificationRecipients('newuser@example.com')

    expect(emails).toContain('boss@apexcorp.com')
    expect(userIds).toContain('admin-user-1')
  })

  it('generates rich HTML email containing employee details and portal link', () => {
    const html = buildRegistrationEmailHtml(samplePayload, 'http://localhost:3000')

    expect(html).toContain('Alice Smith')
    expect(html).toContain('newuser@example.com')
    expect(html).toContain('EMP-2048')
    expect(html).toContain('Staff Employee')
    expect(html).toContain('Engineering &amp; Technology' in {} ? 'Engineering' : 'Engineering & Technology')
    expect(html).toContain('Frontend Developer')
    expect(html).toContain('http://localhost:3000/employees')
    expect(html).toContain('New User Registered')
  })

  it('generates plain-text email with all employee info', () => {
    const text = buildRegistrationEmailText(samplePayload, 'http://localhost:3000')

    expect(text).toContain('Alice Smith')
    expect(text).toContain('newuser@example.com')
    expect(text).toContain('EMP-2048')
    expect(text).toContain('Staff Employee')
    expect(text).toContain('http://localhost:3000/employees')
  })

  it('excludes newly registered user email from admin notification recipients', async () => {
    process.env.ADMIN_EMAIL = 'customadmin@apexcorp.com'

    const { emails } = await getAdminNotificationRecipients('newuser@example.com')

    expect(emails).toContain('customadmin@apexcorp.com')
    expect(emails).toContain('abhi.kd18@gmail.com')
    expect(emails).not.toContain('newuser@example.com')
  })

  it('excludes registering email even if it matches the default admin email', async () => {
    const { emails } = await getAdminNotificationRecipients('abhi.kd18@gmail.com')

    expect(emails).not.toContain('abhi.kd18@gmail.com')
  })

  it('handles unconfigured SMTP gracefully without throwing', async () => {
    delete process.env.SMTP_HOST
    delete process.env.SMTP_USER
    delete process.env.SMTP_PASS

    const result = await notifyAdminOnNewRegistration(samplePayload)

    expect(result.success).toBe(true)
    expect(result.emailSent).toBe(false)
    expect(result.recipients.length).toBeGreaterThan(0)
  })

  it('dispatches email via nodemailer when SMTP is configured', async () => {
    process.env.SMTP_HOST = 'smtp.example.com'
    process.env.SMTP_PORT = '587'
    process.env.SMTP_USER = 'system@example.com'
    process.env.SMTP_PASS = 'secretpass123'
    process.env.ADMIN_EMAIL = 'admin@example.com'

    const mockSendMail = vi.fn().mockResolvedValue({ messageId: 'msg-test-1234' })
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
      sendMail: mockSendMail
    } as any)

    const result = await notifyAdminOnNewRegistration(samplePayload)

    expect(result.success).toBe(true)
    expect(result.emailSent).toBe(true)
    expect(mockSendMail).toHaveBeenCalledOnce()

    const callArgs = mockSendMail.mock.calls[0][0]
    expect(callArgs.to).toContain('admin@example.com')
    expect(callArgs.subject).toContain('Alice Smith')
    expect(callArgs.subject).toContain('EMP-2048')
    expect(callArgs.html).toContain('Alice Smith')
  })
})
