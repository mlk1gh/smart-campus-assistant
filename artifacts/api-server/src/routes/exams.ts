import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { examsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/exams/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { semester } = req.query;
    const rows = await db.select().from(examsTable).where(eq(examsTable.studentId, studentId));
    const filtered = semester ? rows.filter(r => r.semester === semester) : rows;
    const mapped = filtered.map(e => ({
      ...e,
      examDate: e.examDate ? e.examDate.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to get exams");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/exams", async (req, res) => {
  try {
    const { studentId, courseCode, courseName, examType, examDate, examTime, hall, duration, notes, semester } = req.body;
    if (!studentId || !courseCode || !courseName) {
      res.status(400).json({ error: "studentId, courseCode, and courseName are required" });
      return;
    }
    const inserted = await db.insert(examsTable)
      .values({
        studentId, courseCode, courseName, examType,
        examDate: examDate ? new Date(examDate) : null,
        examTime, hall, duration, notes, semester
      })
      .returning();
    res.status(201).json({ ...inserted[0], examDate: inserted[0].examDate?.toISOString() ?? null });
  } catch (err) {
    req.log.error(err, "Failed to create exam");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/exams/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { examType, examDate, examTime, hall, duration, notes, semester } = req.body;
    const updated = await db.update(examsTable)
      .set({ examType, examDate: examDate ? new Date(examDate) : null, examTime, hall, duration, notes, semester })
      .where(eq(examsTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Exam not found" });
      return;
    }
    res.json({ ...updated[0], examDate: updated[0].examDate?.toISOString() ?? null });
  } catch (err) {
    req.log.error(err, "Failed to update exam");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/exams/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(examsTable).where(eq(examsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete exam");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
