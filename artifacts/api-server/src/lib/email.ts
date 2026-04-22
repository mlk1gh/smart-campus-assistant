import nodemailer from "nodemailer";
import { logger } from "./logger";

function createTransport() {
  const user = process.env["EMAIL_USER"];
  const pass = process.env["EMAIL_APP_PASSWORD"];

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export async function sendReminderEmail(opts: {
  to: string;
  studentName?: string;
  taskTitle: string;
  deadlineDate: string;
  reminderDate: string;
}): Promise<boolean> {
  const transporter = createTransport();
  if (!transporter) {
    logger.warn("Email not configured — skipping reminder email (set EMAIL_USER and EMAIL_APP_PASSWORD)");
    return false;
  }

  const from = process.env["EMAIL_USER"];
  const deadline = new Date(opts.deadlineDate).toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f9fafb;border-radius:12px;">
      <div style="background:#1a56db;padding:20px 24px;border-radius:8px 8px 0 0;">
        <h1 style="color:#fff;margin:0;font-size:20px;">📚 KFU Campus Companion</h1>
        <p style="color:#bfdbfe;margin:4px 0 0;font-size:13px;">King Faisal University — Task Reminder</p>
      </div>
      <div style="background:#fff;padding:24px;border-radius:0 0 8px 8px;border:1px solid #e5e7eb;border-top:none;">
        <p style="color:#374151;font-size:15px;">Hello${opts.studentName ? ` <strong>${opts.studentName}</strong>` : ""},</p>
        <p style="color:#374151;font-size:15px;">This is a reminder for your upcoming task:</p>
        <div style="background:#eff6ff;border-left:4px solid #1a56db;padding:16px 20px;border-radius:6px;margin:20px 0;">
          <p style="margin:0 0 8px;font-size:18px;font-weight:700;color:#1e3a8a;">📌 ${opts.taskTitle}</p>
          <p style="margin:0;font-size:14px;color:#374151;">⏰ <strong>Deadline:</strong> ${deadline}</p>
        </div>
        <p style="color:#6b7280;font-size:13px;">Log in to the KFU Campus Companion to view and manage all your tasks.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
        <p style="color:#9ca3af;font-size:12px;margin:0;">This is an automated reminder from KFU Campus Companion. Please do not reply to this email.</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"KFU Campus Companion" <${from}>`,
      to: opts.to,
      subject: `⏰ Reminder: "${opts.taskTitle}" — Deadline ${deadline}`,
      html,
    });
    logger.info({ to: opts.to, task: opts.taskTitle }, "Reminder email sent");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Failed to send reminder email");
    return false;
  }
}
