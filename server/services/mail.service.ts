import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import prisma from '../utils/db'
import { sendNotification } from './audit.service'

export interface MailConfig {
  host?: string
  port?: number
  secure?: boolean
  user?: string
  pass?: string
  from?: string
  adminEmail?: string
  appUrl?: string
}

export interface NewRegistrationNotificationPayload {
  user: {
    id: string
    email: string
    createdAt?: Date
  }
  employee: {
    id: string
    employeeId: string
    firstName: string
    lastName: string
    email: string
    department?: { name: string } | null
    designation?: { title: string } | null
    joiningDate?: Date
  }
  role: {
    id: string
    name: string
    displayName?: string
  }
}

/**
 * Retrieve mail configuration from environment variables
 */
export function getMailConfig(): MailConfig {
  const host = process.env.SMTP_HOST || ''
  const port = parseInt(process.env.SMTP_PORT || '587', 10)
  const secure = process.env.SMTP_SECURE === 'true' || port === 465
  const user = process.env.SMTP_USER || ''
  const pass = process.env.SMTP_PASS || ''
  const from = process.env.SMTP_FROM || (user ? `"ApexHR Workstation" <${user}>` : '"ApexHR Workstation" <no-reply@apexcorp.com>')
  const adminEmail = process.env.ADMIN_EMAIL || ''
  const appUrl = process.env.APP_URL || 'http://localhost:3000'

  return { host, port, secure, user, pass, from, adminEmail, appUrl }
}

let cachedTransporter: Transporter | null = null

/**
 * Get or create the Nodemailer transporter. Returns null if SMTP credentials are missing.
 */
export function getMailTransporter(): Transporter | null {
  const config = getMailConfig()

  if (!config.host || !config.user || !config.pass) {
    return null
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass
      }
    })
  }

  return cachedTransporter
}

/**
 * Reset cached transporter (useful for testing or config reloads)
 */
export function resetMailTransporter(): void {
  cachedTransporter = null
}

/**
 * Collect all active admin and super admin emails to notify.
 * Excludes the email of the person who just registered so they don't get the alert.
 */
export async function getAdminNotificationRecipients(excludeEmail?: string): Promise<{ emails: string[]; userIds: string[] }> {
  const emailSet = new Set<string>()
  const userIds: string[] = []
  const normalizedExclude = excludeEmail?.trim().toLowerCase()

  // 1. Explicit admin email from environment variable
  const envAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (envAdmin && envAdmin !== normalizedExclude) {
    emailSet.add(envAdmin)
  }

  // 2. Default superadmin email fallback
  const superAdminEmail = 'abhi.kd18@gmail.com'
  if (superAdminEmail !== normalizedExclude) {
    emailSet.add(superAdminEmail)
  }

  // 3. Query all active admin/superadmin users and employees in database
  try {
    const adminUsers = await prisma.user.findMany({
      where: {
        isActive: true,
        employee: {
          employmentStatus: 'ACTIVE',
          systemRole: {
            name: { in: ['SUPER_ADMIN', 'ADMIN'] }
          }
        }
      },
      select: {
        id: true,
        email: true,
        employee: {
          select: {
            email: true
          }
        }
      }
    })

    for (const u of adminUsers) {
      userIds.push(u.id)
      const uEmail = u.email?.trim().toLowerCase()
      const empEmail = u.employee?.email?.trim().toLowerCase()

      if (uEmail && uEmail !== normalizedExclude) {
        emailSet.add(uEmail)
      }
      if (empEmail && empEmail !== normalizedExclude) {
        emailSet.add(empEmail)
      }
    }
  } catch (err) {
    console.warn('[MailService] Could not query admin users from database:', err)
  }

  return {
    emails: Array.from(emailSet),
    userIds
  }
}

/**
 * Build responsive HTML template for admin registration notification
 */
export function buildRegistrationEmailHtml(payload: NewRegistrationNotificationPayload, appUrl: string): string {
  const fullName = `${payload.employee.firstName} ${payload.employee.lastName}`.trim()
  const roleName = payload.role.displayName || payload.role.name
  const departmentName = payload.employee.department?.name || 'Unassigned'
  const designationTitle = payload.employee.designation?.title || 'Unassigned'
  const registrationDate = (payload.user.createdAt ? new Date(payload.user.createdAt) : new Date()).toUTCString()
  const employeeDirectoryUrl = `${appUrl.replace(/\/$/, '')}/employees`

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New User Registration</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #0f172a;
      color: #e2e8f0;
      line-height: 1.6;
    }
    .wrapper {
      width: 100%;
      background-color: #0f172a;
      padding: 40px 16px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 50%, #06b6d4 100%);
      padding: 32px 28px;
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #ffffff;
      background-color: rgba(255, 255, 255, 0.2);
      border-radius: 9999px;
      margin-bottom: 12px;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.025em;
    }
    .header p {
      margin: 6px 0 0;
      font-size: 13px;
      color: #e0e7ff;
    }
    .content {
      padding: 28px;
    }
    .intro {
      font-size: 14px;
      color: #cbd5e1;
      margin-bottom: 24px;
    }
    .card {
      background-color: #0f172a;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #1e293b;
      font-size: 13px;
    }
    .detail-row:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .detail-row:first-child {
      padding-top: 0;
    }
    .label {
      color: #94a3b8;
      font-weight: 500;
    }
    .value {
      color: #f8fafc;
      font-weight: 600;
      text-align: right;
    }
    .role-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      background-color: #312e81;
      color: #a5b4fc;
      border: 1px solid #4338ca;
    }
    .btn-container {
      text-align: center;
      margin: 30px 0 10px;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 600;
      font-size: 13px;
      padding: 12px 28px;
      border-radius: 10px;
      box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
    }
    .footer {
      padding: 20px 28px;
      background-color: #172033;
      border-top: 1px solid #334155;
      text-align: center;
      font-size: 11px;
      color: #64748b;
    }
    .footer a {
      color: #818cf8;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <span class="badge">Security & Administration Alert</span>
        <h1>New User Registered</h1>
        <p>A new user account was just registered in ApexHR Workstation</p>
      </div>
      <div class="content">
        <p class="intro">
          Hello Administrator,<br><br>
          A new user has completed registration on the <strong>ApexHR Attendance & Workstation</strong> platform. Below are the details of the newly created profile:
        </p>

        <div class="card">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Full Name:</td>
              <td style="padding: 8px 0; color: #f8fafc; font-weight: 600; text-align: right;">${fullName}</td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Email Address:</td>
              <td style="padding: 8px 0; color: #38bdf8; font-weight: 600; text-align: right;">${payload.user.email}</td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Employee ID:</td>
              <td style="padding: 8px 0; color: #f8fafc; font-weight: 600; text-align: right; font-family: monospace;">${payload.employee.employeeId}</td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Assigned Role:</td>
              <td style="padding: 8px 0; text-align: right;">
                <span class="role-badge">${roleName}</span>
              </td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Department:</td>
              <td style="padding: 8px 0; color: #f8fafc; font-weight: 500; text-align: right;">${departmentName}</td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Designation:</td>
              <td style="padding: 8px 0; color: #f8fafc; font-weight: 500; text-align: right;">${designationTitle}</td>
            </tr>
            <tr style="border-top: 1px solid #1e293b;">
              <td style="padding: 8px 0; color: #94a3b8; font-weight: 500;">Registered At:</td>
              <td style="padding: 8px 0; color: #94a3b8; text-align: right; font-size: 12px;">${registrationDate}</td>
            </tr>
          </table>
        </div>

        <div class="btn-container">
          <a href="${employeeDirectoryUrl}" class="btn" target="_blank">Manage Employees in Admin Portal</a>
        </div>
      </div>
      <div class="footer">
        <p>This is an automated security notification generated by ApexHR Workstation.</p>
        <p>If you did not expect this registration, you can deactivate this user from the <a href="${employeeDirectoryUrl}">Admin Directory</a>.</p>
      </div>
    </div>
  </div>
</body>
</html>
`
}

/**
 * Build plain text version of the notification
 */
export function buildRegistrationEmailText(payload: NewRegistrationNotificationPayload, appUrl: string): string {
  const fullName = `${payload.employee.firstName} ${payload.employee.lastName}`.trim()
  const roleName = payload.role.displayName || payload.role.name
  const departmentName = payload.employee.department?.name || 'Unassigned'
  const designationTitle = payload.employee.designation?.title || 'Unassigned'
  const registrationDate = (payload.user.createdAt ? new Date(payload.user.createdAt) : new Date()).toUTCString()
  const employeeDirectoryUrl = `${appUrl.replace(/\/$/, '')}/employees`

  return `
[ApexHR Alert] New User Registration

Hello Administrator,

A new user has just registered on ApexHR Workstation:

- Full Name: ${fullName}
- Email: ${payload.user.email}
- Employee ID: ${payload.employee.employeeId}
- Assigned Role: ${roleName}
- Department: ${departmentName}
- Designation: ${designationTitle}
- Registered At: ${registrationDate}

Review or manage this account in the Employee Directory:
${employeeDirectoryUrl}

---
ApexHR Attendance & Workstation Automated Notification
`
}

/**
 * Main handler to notify admin(s) when someone registers.
 * Sends both in-app notification and email via SMTP.
 */
export async function notifyAdminOnNewRegistration(
  payload: NewRegistrationNotificationPayload
): Promise<{ success: boolean; emailSent: boolean; recipients: string[]; inAppNotifiedCount: number }> {
  const fullName = `${payload.employee.firstName} ${payload.employee.lastName}`.trim()
  const roleName = payload.role.displayName || payload.role.name
  const config = getMailConfig()

  // 1. Find recipient emails and admin user IDs
  const { emails: recipients, userIds: adminUserIds } = await getAdminNotificationRecipients(payload.user.email)

  // 2. Deliver in-app database notifications to all admin users
  let inAppNotifiedCount = 0
  for (const adminUserId of adminUserIds) {
    try {
      await sendNotification(
        adminUserId,
        'New User Registered',
        `${fullName} (${payload.user.email}) has registered with role ${roleName}. Employee ID: ${payload.employee.employeeId}`,
        'INFO',
        '/employees'
      )
      inAppNotifiedCount++
    } catch (err) {
      console.warn(`[MailService] Failed to create in-app notification for user ${adminUserId}:`, err)
    }
  }

  // 3. Prepare email content
  const subject = `[ApexHR Alert] New User Registration: ${fullName} (${payload.employee.employeeId})`
  const htmlContent = buildRegistrationEmailHtml(payload, config.appUrl || 'http://localhost:3000')
  const textContent = buildRegistrationEmailText(payload, config.appUrl || 'http://localhost:3000')

  // 4. Send email notification via Nodemailer transporter
  const transporter = getMailTransporter()

  if (!transporter) {
    console.info(
      `[MailService] SMTP is not configured. New registration email notification was NOT dispatched via network. Details: User: ${fullName} <${payload.user.email}>, Role: ${roleName}. Would have sent to: ${recipients.join(', ') || 'No recipients'}. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in .env to enable live email delivery.`
    )
    return {
      success: true,
      emailSent: false,
      recipients,
      inAppNotifiedCount
    }
  }

  if (recipients.length === 0) {
    console.warn('[MailService] No admin email addresses found to receive registration notification.')
    return {
      success: true,
      emailSent: false,
      recipients: [],
      inAppNotifiedCount
    }
  }

  try {
    const info = await transporter.sendMail({
      from: config.from,
      to: recipients.join(', '),
      subject,
      text: textContent,
      html: htmlContent
    })

    console.log(`[MailService] Registration notification email sent successfully to ${recipients.join(', ')}. MessageId: ${info.messageId}`)

    return {
      success: true,
      emailSent: true,
      recipients,
      inAppNotifiedCount
    }
  } catch (mailError) {
    console.error('[MailService] Error sending registration notification email:', mailError)
    return {
      success: false,
      emailSent: false,
      recipients,
      inAppNotifiedCount
    }
  }
}

