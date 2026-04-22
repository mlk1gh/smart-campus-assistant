import { Router } from "express";
import { db } from "@workspace/db";
import { studentTasksTable, insertStudentTaskSchema } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { sendReminderEmail } from "../lib/email";

const router = Router();

router.get("/tasks/:studentId", async (req, res) => {
  const studentId = req.params.studentId.toUpperCase();
  const tasks = await db
    .select()
    .from(studentTasksTable)
    .where(eq(studentTasksTable.studentId, studentId))
    .orderBy(studentTasksTable.deadlineDate);
  res.json(tasks);
});

router.post("/tasks", async (req, res) => {
  const parsed = insertStudentTaskSchema.safeParse({
    ...req.body,
    studentId: req.body.studentId?.toUpperCase(),
  });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
    return;
  }

  const [task] = await db.insert(studentTasksTable).values(parsed.data).returning();
  res.status(201).json(task);
});

router.delete("/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid task ID" });
    return;
  }
  await db.delete(studentTasksTable).where(eq(studentTasksTable.id, id));
  res.status(204).end();
});

router.post("/tasks/:id/test-reminder", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid task ID" });
    return;
  }
  const [task] = await db
    .select()
    .from(studentTasksTable)
    .where(eq(studentTasksTable.id, id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const sent = await sendReminderEmail({
    to: task.studentEmail,
    taskTitle: task.title,
    deadlineDate: task.deadlineDate,
    reminderDate: task.reminderDate,
  });

  res.json({ sent });
});

export default router;
