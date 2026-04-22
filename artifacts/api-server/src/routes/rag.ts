import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ragDocumentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/rag", async (req, res) => {
  try {
    const { category } = req.query;
    let rows = await db.select().from(ragDocumentsTable)
      .where(eq(ragDocumentsTable.isActive, true))
      .orderBy(desc(ragDocumentsTable.updatedAt));
    if (category) rows = rows.filter(r => r.category === category);
    const mapped = rows.map(d => ({
      ...d,
      createdAt: d.createdAt?.toISOString() ?? null,
      updatedAt: d.updatedAt?.toISOString() ?? null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to get RAG documents");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/rag/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await db.select().from(ragDocumentsTable).where(eq(ragDocumentsTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Document not found" });
      return;
    }
    const d = rows[0];
    res.json({
      ...d,
      createdAt: d.createdAt?.toISOString() ?? null,
      updatedAt: d.updatedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "Failed to get RAG document");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/rag", async (req, res) => {
  try {
    const { title, content, category, tags, isActive } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: "title and content are required" });
      return;
    }
    const inserted = await db.insert(ragDocumentsTable)
      .values({ title, content, category, tags, isActive })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to create RAG document");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/rag/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, content, category, tags, isActive } = req.body;
    const updated = await db.update(ragDocumentsTable)
      .set({ title, content, category, tags, isActive, updatedAt: new Date() })
      .where(eq(ragDocumentsTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Document not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update RAG document");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/rag/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(ragDocumentsTable).where(eq(ragDocumentsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete RAG document");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
