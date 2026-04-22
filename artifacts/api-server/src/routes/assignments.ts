import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { assignmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/assignments/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { semester, status } = req.query;
    const rows = await db.select().from(assignmentsTable).where(eq(assignmentsTable.studentId, studentId));
    let filtered = rows;
    if (semester) filtered = filtered.filter(r => r.semester === semester);
    if (status) filtered = filtered.filter(r => r.status === status);
    const mapped = filtered.map(a => ({
      ...a,
      dueDate: a.dueDate ? a.dueDate.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to get assignments");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/assignments", async (req, res) => {
  try {
    const { studentId, courseCode, courseName, title, description, dueDate, status, grade, maxGrade, semester } = req.body;
    if (!studentId || !courseCode || !courseName || !title) {
      res.status(400).json({ error: "studentId, courseCode, courseName, and title are required" });
      return;
    }
    const inserted = await db.insert(assignmentsTable)
      .values({
        studentId, courseCode, courseName, title, description,
        dueDate: dueDate ? new Date(dueDate) : null,
        status, grade, maxGrade, semester
      })
      .returning();
    res.status(201).json({ ...inserted[0], dueDate: inserted[0].dueDate?.toISOString() ?? null });
  } catch (err) {
    req.log.error(err, "Failed to create assignment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/assignments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, description, dueDate, status, grade, maxGrade, semester } = req.body;
    const updated = await db.update(assignmentsTable)
      .set({ title, description, dueDate: dueDate ? new Date(dueDate) : null, status, grade, maxGrade, semester })
      .where(eq(assignmentsTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Assignment not found" });
      return;
    }
    res.json({ ...updated[0], dueDate: updated[0].dueDate?.toISOString() ?? null });
  } catch (err) {
    req.log.error(err, "Failed to update assignment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/assignments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(assignmentsTable).where(eq(assignmentsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete assignment");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
