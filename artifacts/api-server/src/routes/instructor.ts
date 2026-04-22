import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import {
  instructorAccountsTable,
  quizzesTable,
  quizQuestionsTable,
  quizAssignmentsTable,
  quizSubmissionsTable,
  instructorAssignmentsTable,
  instructorAssignmentTargetsTable,
  attendanceSessionsTable,
  attendanceRecordsTable,
  studentAccountsTable,
  studentProfilesTable,
  coursesTable,
} from "@workspace/db";
import { eq, and, desc, inArray, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();
const JWT_SECRET = process.env["INSTRUCTOR_JWT_SECRET"] ?? "kfu-instructor-secret-2024";

interface AuthedRequest extends Request {
  instructorId?: number;
}

function instructorAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET) as { id: number };
    req.instructorId = payload.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

/* ─── AUTH ─── */

router.post("/instructor/auth/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) { res.status(400).json({ error: "Missing credentials" }); return; }
  const [acc] = await db.select().from(instructorAccountsTable).where(eq(instructorAccountsTable.username, username));
  if (!acc || !acc.isActive) { res.status(401).json({ error: "Invalid credentials" }); return; }
  const ok = await bcrypt.compare(password, acc.passwordHash);
  if (!ok) { res.status(401).json({ error: "Invalid credentials" }); return; }
  const token = jwt.sign({ id: acc.id, username: acc.username }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, instructor: { id: acc.id, username: acc.username, name: acc.name, email: acc.email, department: acc.department } });
});

router.get("/instructor/auth/me", instructorAuth, async (req: AuthedRequest, res) => {
  const [acc] = await db.select().from(instructorAccountsTable).where(eq(instructorAccountsTable.id, req.instructorId!));
  if (!acc) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ id: acc.id, username: acc.username, name: acc.name, email: acc.email, department: acc.department });
});

/* ─── STUDENTS / COURSES (lookups) ─── */

router.get("/instructor/students", instructorAuth, async (_req, res) => {
  const rows = await db
    .select({
      studentId: studentAccountsTable.studentId,
      email: studentAccountsTable.email,
      name: studentProfilesTable.fullName,
      college: studentProfilesTable.college,
      major: studentProfilesTable.major,
    })
    .from(studentAccountsTable)
    .leftJoin(studentProfilesTable, eq(studentAccountsTable.studentId, studentProfilesTable.studentId));
  res.json(rows);
});

router.get("/instructor/courses", instructorAuth, async (_req, res) => {
  const rows = await db.select().from(coursesTable).orderBy(coursesTable.code);
  res.json(rows);
});

/* ─── QUIZZES ─── */

router.get("/instructor/quizzes", instructorAuth, async (req: AuthedRequest, res) => {
  const rows = await db.select().from(quizzesTable).where(eq(quizzesTable.instructorId, req.instructorId!)).orderBy(desc(quizzesTable.createdAt));
  res.json(rows);
});

router.get("/instructor/quizzes/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [quiz] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!)));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const questions = await db.select().from(quizQuestionsTable).where(eq(quizQuestionsTable.quizId, id)).orderBy(quizQuestionsTable.orderIndex);
  const assignments = await db.select().from(quizAssignmentsTable).where(eq(quizAssignmentsTable.quizId, id));
  res.json({ ...quiz, questions, assignedStudentIds: assignments.map(a => a.studentId) });
});

router.post("/instructor/quizzes", instructorAuth, async (req: AuthedRequest, res) => {
  const { courseCode, courseName, title, description, durationMinutes, openAt, closeAt, shuffleQuestions } = req.body;
  if (!courseCode || !title) { res.status(400).json({ error: "courseCode and title required" }); return; }
  const [row] = await db.insert(quizzesTable).values({
    instructorId: req.instructorId!,
    courseCode, courseName, title, description,
    durationMinutes: durationMinutes ? Number(durationMinutes) : 30,
    openAt: openAt ? new Date(openAt) : null,
    closeAt: closeAt ? new Date(closeAt) : null,
    shuffleQuestions: !!shuffleQuestions,
  }).returning();
  res.status(201).json(row);
});

router.put("/instructor/quizzes/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const { courseCode, courseName, title, description, durationMinutes, openAt, closeAt, shuffleQuestions, isPublished } = req.body;
  const updates: Record<string, unknown> = {};
  if (courseCode !== undefined) updates.courseCode = courseCode;
  if (courseName !== undefined) updates.courseName = courseName;
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (durationMinutes !== undefined) updates.durationMinutes = Number(durationMinutes);
  if (openAt !== undefined) updates.openAt = openAt ? new Date(openAt) : null;
  if (closeAt !== undefined) updates.closeAt = closeAt ? new Date(closeAt) : null;
  if (shuffleQuestions !== undefined) updates.shuffleQuestions = !!shuffleQuestions;
  if (isPublished !== undefined) updates.isPublished = !!isPublished;
  const [row] = await db.update(quizzesTable).set(updates).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!))).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/instructor/quizzes/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(quizQuestionsTable).where(eq(quizQuestionsTable.quizId, id));
  await db.delete(quizAssignmentsTable).where(eq(quizAssignmentsTable.quizId, id));
  await db.delete(quizSubmissionsTable).where(eq(quizSubmissionsTable.quizId, id));
  await db.delete(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!)));
  res.json({ ok: true });
});

/* Quiz questions — replace all */
router.put("/instructor/quizzes/:id/questions", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [quiz] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!)));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const questions = (req.body.questions as Array<{ type: string; question: string; options?: unknown; correctAnswer?: string; marks?: number }>) || [];
  await db.delete(quizQuestionsTable).where(eq(quizQuestionsTable.quizId, id));
  let total = 0;
  if (questions.length > 0) {
    const rows = questions.map((q, i) => ({
      quizId: id,
      type: q.type,
      question: q.question,
      options: q.options ?? null,
      correctAnswer: q.correctAnswer ?? null,
      marks: q.marks ? Number(q.marks) : 1,
      orderIndex: i,
    }));
    total = rows.reduce((s, q) => s + (q.marks || 0), 0);
    await db.insert(quizQuestionsTable).values(rows);
  }
  await db.update(quizzesTable).set({ totalMarks: total }).where(eq(quizzesTable.id, id));
  res.json({ ok: true, totalMarks: total });
});

/* Quiz assignment to students */
router.put("/instructor/quizzes/:id/assignments", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [quiz] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!)));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const studentIds = (req.body.studentIds as string[]) || [];
  await db.delete(quizAssignmentsTable).where(eq(quizAssignmentsTable.quizId, id));
  if (studentIds.length > 0) {
    await db.insert(quizAssignmentsTable).values(studentIds.map(sid => ({ quizId: id, studentId: sid })));
  }
  res.json({ ok: true, count: studentIds.length });
});

/* Quiz submissions list */
router.get("/instructor/quizzes/:id/submissions", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [quiz] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.instructorId, req.instructorId!)));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const subs = await db
    .select({
      id: quizSubmissionsTable.id,
      studentId: quizSubmissionsTable.studentId,
      score: quizSubmissionsTable.score,
      totalMarks: quizSubmissionsTable.totalMarks,
      feedback: quizSubmissionsTable.feedback,
      submittedAt: quizSubmissionsTable.submittedAt,
      gradedAt: quizSubmissionsTable.gradedAt,
      status: quizSubmissionsTable.status,
      answers: quizSubmissionsTable.answers,
      studentName: studentProfilesTable.fullName,
    })
    .from(quizSubmissionsTable)
    .leftJoin(studentProfilesTable, eq(quizSubmissionsTable.studentId, studentProfilesTable.studentId))
    .where(eq(quizSubmissionsTable.quizId, id))
    .orderBy(desc(quizSubmissionsTable.submittedAt));
  res.json(subs);
});

router.put("/instructor/submissions/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const { score, feedback } = req.body;
  const [sub] = await db.select().from(quizSubmissionsTable).where(eq(quizSubmissionsTable.id, id));
  if (!sub) { res.status(404).json({ error: "Not found" }); return; }
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, sub.quizId));
  if (!quiz || quiz.instructorId !== req.instructorId) { res.status(403).json({ error: "Forbidden" }); return; }
  const [updated] = await db.update(quizSubmissionsTable).set({
    score: score !== undefined ? Number(score) : sub.score,
    feedback: feedback ?? sub.feedback,
    status: "graded",
    gradedAt: new Date(),
  }).where(eq(quizSubmissionsTable.id, id)).returning();
  res.json(updated);
});

/* ─── ASSIGNMENTS ─── */

router.get("/instructor/assignments", instructorAuth, async (req: AuthedRequest, res) => {
  const rows = await db.select().from(instructorAssignmentsTable).where(eq(instructorAssignmentsTable.instructorId, req.instructorId!)).orderBy(desc(instructorAssignmentsTable.createdAt));
  res.json(rows);
});

router.get("/instructor/assignments/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [a] = await db.select().from(instructorAssignmentsTable).where(and(eq(instructorAssignmentsTable.id, id), eq(instructorAssignmentsTable.instructorId, req.instructorId!)));
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  const targets = await db
    .select({
      id: instructorAssignmentTargetsTable.id,
      studentId: instructorAssignmentTargetsTable.studentId,
      status: instructorAssignmentTargetsTable.status,
      score: instructorAssignmentTargetsTable.score,
      feedback: instructorAssignmentTargetsTable.feedback,
      submissionText: instructorAssignmentTargetsTable.submissionText,
      submissionFileName: instructorAssignmentTargetsTable.submissionFileName,
      submissionFileType: instructorAssignmentTargetsTable.submissionFileType,
      submissionFileData: instructorAssignmentTargetsTable.submissionFileData,
      submittedAt: instructorAssignmentTargetsTable.submittedAt,
      gradedAt: instructorAssignmentTargetsTable.gradedAt,
      studentName: studentProfilesTable.fullName,
    })
    .from(instructorAssignmentTargetsTable)
    .leftJoin(studentProfilesTable, eq(instructorAssignmentTargetsTable.studentId, studentProfilesTable.studentId))
    .where(eq(instructorAssignmentTargetsTable.assignmentId, id));
  res.json({ ...a, targets });
});

router.post("/instructor/assignments", instructorAuth, async (req: AuthedRequest, res) => {
  const { courseCode, courseName, title, description, dueDate, totalMarks } = req.body;
  if (!courseCode || !title) { res.status(400).json({ error: "courseCode and title required" }); return; }
  const [row] = await db.insert(instructorAssignmentsTable).values({
    instructorId: req.instructorId!,
    courseCode, courseName, title, description,
    dueDate: dueDate ? new Date(dueDate) : null,
    totalMarks: totalMarks ? Number(totalMarks) : 100,
  }).returning();
  res.status(201).json(row);
});

router.put("/instructor/assignments/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const { courseCode, courseName, title, description, dueDate, totalMarks, isPublished } = req.body;
  const updates: Record<string, unknown> = {};
  if (courseCode !== undefined) updates.courseCode = courseCode;
  if (courseName !== undefined) updates.courseName = courseName;
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (dueDate !== undefined) updates.dueDate = dueDate ? new Date(dueDate) : null;
  if (totalMarks !== undefined) updates.totalMarks = Number(totalMarks);
  if (isPublished !== undefined) updates.isPublished = !!isPublished;
  const [row] = await db.update(instructorAssignmentsTable).set(updates).where(and(eq(instructorAssignmentsTable.id, id), eq(instructorAssignmentsTable.instructorId, req.instructorId!))).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/instructor/assignments/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(instructorAssignmentTargetsTable).where(eq(instructorAssignmentTargetsTable.assignmentId, id));
  await db.delete(instructorAssignmentsTable).where(and(eq(instructorAssignmentsTable.id, id), eq(instructorAssignmentsTable.instructorId, req.instructorId!)));
  res.json({ ok: true });
});

router.put("/instructor/assignments/:id/targets", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [a] = await db.select().from(instructorAssignmentsTable).where(and(eq(instructorAssignmentsTable.id, id), eq(instructorAssignmentsTable.instructorId, req.instructorId!)));
  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  const studentIds = (req.body.studentIds as string[]) || [];
  const existing = await db.select().from(instructorAssignmentTargetsTable).where(eq(instructorAssignmentTargetsTable.assignmentId, id));
  const existingIds = new Set(existing.map(t => t.studentId));
  const toAdd = studentIds.filter(s => !existingIds.has(s));
  const toRemove = existing.filter(t => !studentIds.includes(t.studentId)).map(t => t.id);
  if (toRemove.length) await db.delete(instructorAssignmentTargetsTable).where(inArray(instructorAssignmentTargetsTable.id, toRemove));
  if (toAdd.length) await db.insert(instructorAssignmentTargetsTable).values(toAdd.map(sid => ({ assignmentId: id, studentId: sid })));
  res.json({ ok: true, count: studentIds.length });
});

router.put("/instructor/assignment-targets/:targetId/grade", instructorAuth, async (req: AuthedRequest, res) => {
  const targetId = parseInt(req.params.targetId, 10);
  const [target] = await db.select().from(instructorAssignmentTargetsTable).where(eq(instructorAssignmentTargetsTable.id, targetId));
  if (!target) { res.status(404).json({ error: "Not found" }); return; }
  const [assign] = await db.select().from(instructorAssignmentsTable).where(eq(instructorAssignmentsTable.id, target.assignmentId));
  if (!assign || assign.instructorId !== req.instructorId) { res.status(403).json({ error: "Forbidden" }); return; }
  const { score, feedback } = req.body;
  const [updated] = await db.update(instructorAssignmentTargetsTable).set({
    score: score !== undefined ? Number(score) : target.score,
    feedback: feedback ?? target.feedback,
    status: "graded",
    gradedAt: new Date(),
  }).where(eq(instructorAssignmentTargetsTable.id, targetId)).returning();
  res.json(updated);
});

/* ─── ATTENDANCE ─── */

router.get("/instructor/attendance/sessions", instructorAuth, async (req: AuthedRequest, res) => {
  const rows = await db.select().from(attendanceSessionsTable).where(eq(attendanceSessionsTable.instructorId, req.instructorId!)).orderBy(desc(attendanceSessionsTable.sessionDate));
  res.json(rows);
});

router.get("/instructor/attendance/sessions/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [s] = await db.select().from(attendanceSessionsTable).where(and(eq(attendanceSessionsTable.id, id), eq(attendanceSessionsTable.instructorId, req.instructorId!)));
  if (!s) { res.status(404).json({ error: "Not found" }); return; }
  const records = await db
    .select({
      id: attendanceRecordsTable.id,
      studentId: attendanceRecordsTable.studentId,
      status: attendanceRecordsTable.status,
      notes: attendanceRecordsTable.notes,
      studentName: studentProfilesTable.fullName,
    })
    .from(attendanceRecordsTable)
    .leftJoin(studentProfilesTable, eq(attendanceRecordsTable.studentId, studentProfilesTable.studentId))
    .where(eq(attendanceRecordsTable.sessionId, id));
  res.json({ ...s, records });
});

router.post("/instructor/attendance/sessions", instructorAuth, async (req: AuthedRequest, res) => {
  const { courseCode, courseName, sessionDate, topic, notes } = req.body;
  if (!courseCode || !sessionDate) { res.status(400).json({ error: "courseCode and sessionDate required" }); return; }
  const [row] = await db.insert(attendanceSessionsTable).values({
    instructorId: req.instructorId!,
    courseCode, courseName, topic, notes,
    sessionDate: new Date(sessionDate),
  }).returning();
  res.status(201).json(row);
});

router.delete("/instructor/attendance/sessions/:id", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(attendanceRecordsTable).where(eq(attendanceRecordsTable.sessionId, id));
  await db.delete(attendanceSessionsTable).where(and(eq(attendanceSessionsTable.id, id), eq(attendanceSessionsTable.instructorId, req.instructorId!)));
  res.json({ ok: true });
});

router.put("/instructor/attendance/sessions/:id/records", instructorAuth, async (req: AuthedRequest, res) => {
  const id = parseInt(req.params.id, 10);
  const [s] = await db.select().from(attendanceSessionsTable).where(and(eq(attendanceSessionsTable.id, id), eq(attendanceSessionsTable.instructorId, req.instructorId!)));
  if (!s) { res.status(404).json({ error: "Not found" }); return; }
  const records = (req.body.records as Array<{ studentId: string; status: string; notes?: string }>) || [];
  await db.delete(attendanceRecordsTable).where(eq(attendanceRecordsTable.sessionId, id));
  if (records.length) {
    await db.insert(attendanceRecordsTable).values(records.map(r => ({
      sessionId: id, studentId: r.studentId, status: r.status, notes: r.notes ?? null,
    })));
  }
  res.json({ ok: true, count: records.length });
});

/* ─── DASHBOARD STATS ─── */
router.get("/instructor/stats", instructorAuth, async (req: AuthedRequest, res) => {
  const iid = req.instructorId!;
  const [quizzes] = await db.select({ c: sql<number>`count(*)::int` }).from(quizzesTable).where(eq(quizzesTable.instructorId, iid));
  const [assignments] = await db.select({ c: sql<number>`count(*)::int` }).from(instructorAssignmentsTable).where(eq(instructorAssignmentsTable.instructorId, iid));
  const [sessions] = await db.select({ c: sql<number>`count(*)::int` }).from(attendanceSessionsTable).where(eq(attendanceSessionsTable.instructorId, iid));
  const myQuizIds = await db.select({ id: quizzesTable.id }).from(quizzesTable).where(eq(quizzesTable.instructorId, iid));
  let pendingGrading = 0;
  if (myQuizIds.length) {
    const [r] = await db.select({ c: sql<number>`count(*)::int` }).from(quizSubmissionsTable).where(and(inArray(quizSubmissionsTable.quizId, myQuizIds.map(q => q.id)), eq(quizSubmissionsTable.status, "submitted")));
    pendingGrading = r?.c ?? 0;
  }
  res.json({ quizzes: quizzes?.c ?? 0, assignments: assignments?.c ?? 0, sessions: sessions?.c ?? 0, pendingGrading });
});

export default router;
