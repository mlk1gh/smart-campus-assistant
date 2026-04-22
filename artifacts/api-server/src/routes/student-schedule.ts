import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { studentScheduleTable, insertStudentScheduleSchema } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/student-schedule/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const courses = await db
      .select()
      .from(studentScheduleTable)
      .where(eq(studentScheduleTable.studentId, studentId.toUpperCase()));
    res.json(courses);
  } catch (err) {
    req.log.error(err, "Error fetching student schedule");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/student-schedule", async (req, res) => {
  try {
    const parsed = insertStudentScheduleSchema.safeParse({
      ...req.body,
      studentId: req.body.studentId?.toUpperCase(),
    });
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
      return;
    }
    const [created] = await db.insert(studentScheduleTable).values(parsed.data).returning();
    res.status(201).json(created);
  } catch (err) {
    req.log.error(err, "Error creating student course");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/student-schedule/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    await db.delete(studentScheduleTable).where(eq(studentScheduleTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Error deleting student course");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
