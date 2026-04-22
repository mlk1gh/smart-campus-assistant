import cron from "node-cron";
import { db } from "@workspace/db";
import { studentTasksTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { sendReminderEmail } from "./email";
import { logger } from "./logger";

function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function sendDueReminders() {
  const today = getTodayString();
  logger.info({ today }, "Running daily reminder check");

  try {
    const dueTasks = await db
      .select()
      .from(studentTasksTable)
      .where(and(eq(studentTasksTable.reminderDate, today), eq(studentTasksTable.reminderSent, false)));

    logger.info({ count: dueTasks.length }, "Found tasks with reminders due today");

    for (const task of dueTasks) {
      const sent = await sendReminderEmail({
        to: task.studentEmail,
        taskTitle: task.title,
        deadlineDate: task.deadlineDate,
        reminderDate: task.reminderDate,
      });

      if (sent) {
        await db
          .update(studentTasksTable)
          .set({ reminderSent: true })
          .where(eq(studentTasksTable.id, task.id));
      }
    }
  } catch (err) {
    logger.error({ err }, "Error in reminder cron job");
  }
}

export function startReminderCron() {
  // Run every day at 8:00 AM
  cron.schedule("0 8 * * *", sendDueReminders, { timezone: "Asia/Riyadh" });
  logger.info("Reminder cron job scheduled (daily at 08:00 AST)");
}
