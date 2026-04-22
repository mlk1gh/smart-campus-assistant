/**
 * Student Learning Routes
 * -----------------------
 * REST endpoints used by the Campus Assistant (student app) to interact with
 * instructor-created content. All routes are protected by `studentAuth`.
 *
 *   GET  /student/quizzes                          List quizzes assigned to the student.
 *   GET  /student/quizzes/:id                      Fetch a quiz to take (correct answers stripped).
 *   POST /student/quizzes/:id/submit               Submit answers; auto-grades MCQ/TF.
 *   GET  /student/instructor-assignments           List assignments + the student's own target row.
 *   POST /student/instructor-assignments/:id/submit Save text + (optional) base64 file submission.
 *   GET  /student/instructor-attendance            List attendance records for the student.
 */
import { Router, type IRouter, type Response } from "express";
import { db } from "@workspace/db";
import {
  quizzesTable,
  quizQuestionsTable,
  quizAssignmentsTable,
  quizSubmissionsTable,
  instructorAssignmentsTable,
  instructorAssignmentTargetsTable,
  attendanceSessionsTable,
  attendanceRecordsTable,
} from "@workspace/db";
import { eq, and, desc, inArray } from "drizzle-orm";
import { studentAuth, type AuthedRequest } from "./auth";

const router: IRouter = Router();

/* List quizzes assigned to the student */
router.get("/student/quizzes", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const assigns = await db.select().from(quizAssignmentsTable).where(eq(quizAssignmentsTable.studentId, sid));
  if (!assigns.length) { res.json([]); return; }
  const quizIds = assigns.map(a => a.quizId);
  const quizzes = await db.select().from(quizzesTable).where(and(inArray(quizzesTable.id, quizIds), eq(quizzesTable.isPublished, true)));
  const subs = await db.select().from(quizSubmissionsTable).where(and(inArray(quizSubmissionsTable.quizId, quizIds), eq(quizSubmissionsTable.studentId, sid)));
  const subMap = new Map(subs.map(s => [s.quizId, s]));
  const result = quizzes.map(q => ({
    ...q,
    submission: subMap.get(q.id) ? {
      id: subMap.get(q.id)!.id,
      score: subMap.get(q.id)!.score,
      totalMarks: subMap.get(q.id)!.totalMarks,
      submittedAt: subMap.get(q.id)!.submittedAt,
      status: subMap.get(q.id)!.status,
      feedback: subMap.get(q.id)!.feedback,
    } : null,
  }));
  res.json(result);
});

/* Get a quiz to take (without correct answers) */
router.get("/student/quizzes/:id", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const id = parseInt(req.params.id, 10);
  const [assigned] = await db.select().from(quizAssignmentsTable).where(and(eq(quizAssignmentsTable.quizId, id), eq(quizAssignmentsTable.studentId, sid)));
  if (!assigned) { res.status(403).json({ error: "Not assigned" }); return; }
  const [quiz] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, id), eq(quizzesTable.isPublished, true)));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const questions = await db.select().from(quizQuestionsTable).where(eq(quizQuestionsTable.quizId, id)).orderBy(quizQuestionsTable.orderIndex);
  const sanitized = questions.map(q => ({ id: q.id, type: q.type, question: q.question, options: q.options, marks: q.marks, orderIndex: q.orderIndex }));
  const [existing] = await db.select().from(quizSubmissionsTable).where(and(eq(quizSubmissionsTable.quizId, id), eq(quizSubmissionsTable.studentId, sid)));
  res.json({ ...quiz, questions: sanitized, alreadySubmitted: !!existing, submission: existing || null });
});

/* Submit a quiz */
router.post("/student/quizzes/:id/submit", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const id = parseInt(req.params.id, 10);
  const [assigned] = await db.select().from(quizAssignmentsTable).where(and(eq(quizAssignmentsTable.quizId, id), eq(quizAssignmentsTable.studentId, sid)));
  if (!assigned) { res.status(403).json({ error: "Not assigned" }); return; }
  const [existing] = await db.select().from(quizSubmissionsTable).where(and(eq(quizSubmissionsTable.quizId, id), eq(quizSubmissionsTable.studentId, sid)));
  if (existing) { res.status(400).json({ error: "Already submitted" }); return; }
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, id));
  if (!quiz) { res.status(404).json({ error: "Not found" }); return; }
  const questions = await db.select().from(quizQuestionsTable).where(eq(quizQuestionsTable.quizId, id));
  const answers = (req.body.answers as Record<string, string>) || {};
  let score = 0;
  let autoGraded = true;
  for (const q of questions) {
    const ans = answers[String(q.id)];
    if (q.type === "mcq" || q.type === "truefalse") {
      if (q.correctAnswer && ans !== undefined && String(ans).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
        score += q.marks ?? 1;
      }
    } else {
      autoGraded = false;
    }
  }
  const [sub] = await db.insert(quizSubmissionsTable).values({
    quizId: id,
    studentId: sid,
    answers,
    score: autoGraded ? score : null,
    totalMarks: quiz.totalMarks,
    status: autoGraded ? "graded" : "submitted",
    submittedAt: new Date(),
    gradedAt: autoGraded ? new Date() : null,
  }).returning();
  res.status(201).json(sub);
});

/* Instructor assignments visible to student */
router.get("/student/instructor-assignments", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const targets = await db.select().from(instructorAssignmentTargetsTable).where(eq(instructorAssignmentTargetsTable.studentId, sid));
  if (!targets.length) { res.json([]); return; }
  const aIds = targets.map(t => t.assignmentId);
  const assigns = await db.select().from(instructorAssignmentsTable).where(and(inArray(instructorAssignmentsTable.id, aIds), eq(instructorAssignmentsTable.isPublished, true)));
  const tMap = new Map(targets.map(t => [t.assignmentId, t]));
  const result = assigns.map(a => ({ ...a, target: tMap.get(a.id) }));
  res.json(result);
});

router.post("/student/instructor-assignments/:id/submit", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const id = parseInt(req.params.id, 10);
  const [target] = await db.select().from(instructorAssignmentTargetsTable).where(and(eq(instructorAssignmentTargetsTable.assignmentId, id), eq(instructorAssignmentTargetsTable.studentId, sid)));
  if (!target) { res.status(403).json({ error: "Not assigned" }); return; }
  const { submissionText, fileName, fileType, fileData } = req.body;
  const updates: Record<string, unknown> = {
    submissionText: submissionText ?? target.submissionText ?? "",
    submittedAt: new Date(),
    status: "submitted",
  };
  if (fileData) {
    updates.submissionFileName = fileName ?? "upload";
    updates.submissionFileType = fileType ?? "application/octet-stream";
    updates.submissionFileData = fileData;
  }
  const [updated] = await db.update(instructorAssignmentTargetsTable).set(updates).where(eq(instructorAssignmentTargetsTable.id, target.id)).returning();
  res.json(updated);
});

/* Student attendance — derived from sessions */
router.get("/student/instructor-attendance", studentAuth, async (req: AuthedRequest, res: Response) => {
  const sid = req.studentId!;
  const records = await db
    .select({
      id: attendanceRecordsTable.id,
      status: attendanceRecordsTable.status,
      notes: attendanceRecordsTable.notes,
      sessionId: attendanceRecordsTable.sessionId,
      courseCode: attendanceSessionsTable.courseCode,
      courseName: attendanceSessionsTable.courseName,
      sessionDate: attendanceSessionsTable.sessionDate,
      topic: attendanceSessionsTable.topic,
    })
    .from(attendanceRecordsTable)
    .innerJoin(attendanceSessionsTable, eq(attendanceRecordsTable.sessionId, attendanceSessionsTable.id))
    .where(eq(attendanceRecordsTable.studentId, sid))
    .orderBy(desc(attendanceSessionsTable.sessionDate));
  res.json(records);
});

export default router;
