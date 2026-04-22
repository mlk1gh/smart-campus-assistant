import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { academicCalendarTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { asc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/calendar", async (req, res) => {
  try {
    const { category } = req.query;
    let events;
    if (category && typeof category === "string") {
      events = await db
        .select()
        .from(academicCalendarTable)
        .where(eq(academicCalendarTable.category, category))
        .orderBy(asc(academicCalendarTable.startDate));
    } else {
      events = await db
        .select()
        .from(academicCalendarTable)
        .orderBy(asc(academicCalendarTable.startDate));
    }
    const mapped = events.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      startDate: e.startDate.toISOString(),
      endDate: e.endDate ? e.endDate.toISOString() : null,
      category: e.category,
      createdAt: e.createdAt ? e.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to list calendar events");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
