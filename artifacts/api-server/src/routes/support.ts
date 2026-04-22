import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { supportTicketsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/support/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const rows = await db.select().from(supportTicketsTable)
      .where(eq(supportTicketsTable.studentId, studentId))
      .orderBy(desc(supportTicketsTable.createdAt));
    const mapped = rows.map(t => ({
      ...t,
      createdAt: t.createdAt?.toISOString() ?? null,
      updatedAt: t.updatedAt?.toISOString() ?? null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to get support tickets");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/support", async (req, res) => {
  try {
    const { studentId, studentEmail, subject, description, category, priority } = req.body;
    if (!studentId || !subject || !description) {
      res.status(400).json({ error: "studentId, subject, and description are required" });
      return;
    }
    const inserted = await db.insert(supportTicketsTable)
      .values({ studentId, studentEmail, subject, description, category, priority })
      .returning();
    const t = inserted[0];
    res.status(201).json({
      ...t,
      createdAt: t.createdAt?.toISOString() ?? null,
      updatedAt: t.updatedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "Failed to create support ticket");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/support/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, response, assignedTo } = req.body;
    const updated = await db.update(supportTicketsTable)
      .set({ status, response, assignedTo, updatedAt: new Date() })
      .where(eq(supportTicketsTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Ticket not found" });
      return;
    }
    const t = updated[0];
    res.json({
      ...t,
      createdAt: t.createdAt?.toISOString() ?? null,
      updatedAt: t.updatedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "Failed to update ticket status");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
