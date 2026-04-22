import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { gradesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/grades/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { semester, academicYear } = req.query;
    const rows = await db.select().from(gradesTable).where(eq(gradesTable.studentId, studentId));
    let filtered = rows;
    if (semester) filtered = filtered.filter(r => r.semester === semester);
    if (academicYear) filtered = filtered.filter(r => r.academicYear === academicYear);
    res.json(filtered);
  } catch (err) {
    req.log.error(err, "Failed to get grades");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/grades", async (req, res) => {
  try {
    const { studentId, courseCode, courseName, credits, grade, gradePoints, midtermScore, finalScore, semester, academicYear } = req.body;
    if (!studentId || !courseCode || !courseName) {
      res.status(400).json({ error: "studentId, courseCode, and courseName are required" });
      return;
    }
    const inserted = await db.insert(gradesTable)
      .values({ studentId, courseCode, courseName, credits, grade, gradePoints, midtermScore, finalScore, semester, academicYear })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to create grade");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/grades/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { grade, gradePoints, midtermScore, finalScore, credits, semester, academicYear } = req.body;
    const updated = await db.update(gradesTable)
      .set({ grade, gradePoints, midtermScore, finalScore, credits, semester, academicYear })
      .where(eq(gradesTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Grade record not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update grade");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/grades/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(gradesTable).where(eq(gradesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete grade");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
