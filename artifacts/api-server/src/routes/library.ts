import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { libraryResourcesTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

router.get("/library", async (req, res) => {
  try {
    const { search, category, resourceType } = req.query;
    let rows = await db.select().from(libraryResourcesTable);
    if (category) rows = rows.filter(r => r.category === category);
    if (resourceType) rows = rows.filter(r => r.resourceType === resourceType);
    if (search && typeof search === "string") {
      const q = search.toLowerCase();
      rows = rows.filter(r =>
        r.title.toLowerCase().includes(q) ||
        (r.author ?? "").toLowerCase().includes(q) ||
        (r.subject ?? "").toLowerCase().includes(q) ||
        (r.isbn ?? "").toLowerCase().includes(q)
      );
    }
    res.json(rows);
  } catch (err) {
    req.log.error(err, "Failed to get library resources");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/library/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await db.select().from(libraryResourcesTable).where(eq(libraryResourcesTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Resource not found" });
      return;
    }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err, "Failed to get library resource");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/library", async (req, res) => {
  try {
    const { title, author, isbn, category, subject, description, location, availableCopies, totalCopies, publishYear, resourceType, accessUrl } = req.body;
    if (!title) {
      res.status(400).json({ error: "title is required" });
      return;
    }
    const inserted = await db.insert(libraryResourcesTable)
      .values({ title, author, isbn, category, subject, description, location, availableCopies, totalCopies, publishYear, resourceType, accessUrl })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err, "Failed to create library resource");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/library/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, author, isbn, category, subject, description, location, availableCopies, totalCopies, publishYear, resourceType, accessUrl } = req.body;
    const updated = await db.update(libraryResourcesTable)
      .set({ title, author, isbn, category, subject, description, location, availableCopies, totalCopies, publishYear, resourceType, accessUrl })
      .where(eq(libraryResourcesTable.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ error: "Resource not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err, "Failed to update library resource");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/library/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(libraryResourcesTable).where(eq(libraryResourcesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete library resource");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
