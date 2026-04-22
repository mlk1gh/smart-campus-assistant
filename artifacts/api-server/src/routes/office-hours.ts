import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { facultyOfficeHoursTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/office-hours", async (req, res) => {
  try {
    const { facultyId, department } = req.query;
    let rows = await db.select().from(facultyOfficeHoursTable).where(eq(facultyOfficeHoursTable.isActive, true));
    if (facultyId) rows = rows.filter(r => r.facultyId === parseInt(facultyId as string, 10));
    if (department) rows = rows.filter(r => r.department === department);
    res.json(rows);
  } catch (err) {
    req.log.error(err, "Failed to get office hours");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/office-hours/faculty/:facultyId", async (req, res) => {
  try {
    const facultyId = parseInt(req.params.facultyId, 10);
    const rows = await db.select().from(facultyOfficeHoursTable)
      .where(and(eq(facultyOfficeHoursTable.facultyId, facultyId), eq(facultyOfficeHoursTable.isActive, true)));
    res.json(rows);
  } catch (err) {
    req.log.error(err, "Failed to get faculty office hours");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/office-hours", async (req, res) => {
  try {
    const { facultyId, facultyName, department, office, dayOfWeek, startTime, endTime, notes, isActive } = req.body;
    if (!facultyName || !dayOfWeek || !startTime || !endTime) {
      res.status(400).json({ error: "facultyName, dayOfWeek, startTime, and endTime are required" });
      return;
    }
    const inserted = await db.insert(facultyOfficeHoursTable)
      .values({ facultyId, facultyName, department, office, dayOfWeek, startTime, endTime, notes, isActive })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to create office hours");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/office-hours/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { facultyName, department, office, dayOfWeek, startTime, endTime, notes, isActive } = req.body;
    const updated = await db.update(facultyOfficeHoursTable)
      .set({ facultyName, department, office, dayOfWeek, startTime, endTime, notes, isActive })
      .where(eq(facultyOfficeHoursTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Office hours record not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update office hours");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/office-hours/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(facultyOfficeHoursTable).where(eq(facultyOfficeHoursTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete office hours");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
