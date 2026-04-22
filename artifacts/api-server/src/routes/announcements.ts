import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { announcementsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/announcements", async (req, res) => {
  try {
    const { category, audience } = req.query;
    const rows = await db.select().from(announcementsTable)
      .where(eq(announcementsTable.isPublished, true))
      .orderBy(desc(announcementsTable.publishedAt));
    let filtered = rows;
    if (category) filtered = filtered.filter(r => r.category === category);
    if (audience) filtered = filtered.filter(r => r.targetAudience === audience || r.targetAudience === "all");
    const mapped = filtered.map(a => ({
      ...a,
      publishedAt: a.publishedAt?.toISOString() ?? null,
      expiresAt: a.expiresAt?.toISOString() ?? null,
      createdAt: a.createdAt?.toISOString() ?? null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to get announcements");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/announcements/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await db.select().from(announcementsTable).where(eq(announcementsTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Announcement not found" });
      return;
    }
    const a = rows[0];
    res.json({
      ...a,
      publishedAt: a.publishedAt?.toISOString() ?? null,
      expiresAt: a.expiresAt?.toISOString() ?? null,
      createdAt: a.createdAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "Failed to get announcement");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/announcements", async (req, res) => {
  try {
    const { title, content, category, targetAudience, isPublished, expiresAt } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: "title and content are required" });
      return;
    }
    const inserted = await db.insert(announcementsTable)
      .values({ title, content, category, targetAudience, isPublished, expiresAt: expiresAt ? new Date(expiresAt) : null })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to create announcement");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/announcements/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, content, category, targetAudience, isPublished, expiresAt } = req.body;
    const updated = await db.update(announcementsTable)
      .set({ title, content, category, targetAudience, isPublished, expiresAt: expiresAt ? new Date(expiresAt) : null })
      .where(eq(announcementsTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Announcement not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update announcement");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/announcements/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete announcement");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
