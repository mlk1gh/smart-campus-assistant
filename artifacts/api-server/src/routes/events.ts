import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { campusEventsTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

router.get("/events", async (req, res) => {
  try {
    const { category } = req.query;
    let events;
    if (category && typeof category === "string") {
      events = await db
        .select()
        .from(campusEventsTable)
        .where(eq(campusEventsTable.category, category));
    } else {
      events = await db.select().from(campusEventsTable);
    }
    const mapped = events.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      location: e.location,
      eventDate: e.eventDate ? e.eventDate.toISOString() : null,
      category: e.category,
      createdAt: e.createdAt ? e.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to list events");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/events/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    const events = await db
      .select()
      .from(campusEventsTable)
      .where(eq(campusEventsTable.id, id));
    if (events.length === 0) {
      res.status(404).json({ error: "Event not found" });
      return;
    }
    const e = events[0];
    res.json({
      id: e.id,
      title: e.title,
      description: e.description,
      location: e.location,
      eventDate: e.eventDate ? e.eventDate.toISOString() : null,
      category: e.category,
      createdAt: e.createdAt ? e.createdAt.toISOString() : null,
    });
  } catch (err) {
    req.log.error(err, "Failed to get event");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
