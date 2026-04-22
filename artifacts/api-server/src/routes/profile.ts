import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { studentProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/profile/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const rows = await db.select().from(studentProfilesTable).where(eq(studentProfilesTable.studentId, studentId));
    if (rows.length === 0) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err, "Failed to get profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/profile", async (req, res) => {
  try {
    const { studentId, fullName, email, major, college, level, gpa, totalCredits, status, advisorName, phone, avatarUrl } = req.body;
    if (!studentId || !fullName) {
      res.status(400).json({ error: "studentId and fullName are required" });
      return;
    }
    const existing = await db.select().from(studentProfilesTable).where(eq(studentProfilesTable.studentId, studentId));
    if (existing.length > 0) {
      const updated = await db.update(studentProfilesTable)
        .set({ fullName, email, major, college, level, gpa, totalCredits, status, advisorName, phone, avatarUrl, updatedAt: new Date() })
        .where(eq(studentProfilesTable.studentId, studentId))
        .returning();
      res.json(updated[0]);
      return;
    }
    const inserted = await db.insert(studentProfilesTable)
      .values({ studentId, fullName, email, major, college, level, gpa, totalCredits, status, advisorName, phone, avatarUrl })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to upsert profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/profile/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const { fullName, email, major, college, level, gpa, totalCredits, status, advisorName, phone, avatarUrl } = req.body;
    const updated = await db.update(studentProfilesTable)
      .set({ fullName, email, major, college, level, gpa, totalCredits, status, advisorName, phone, avatarUrl, updatedAt: new Date() })
      .where(eq(studentProfilesTable.studentId, studentId))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
