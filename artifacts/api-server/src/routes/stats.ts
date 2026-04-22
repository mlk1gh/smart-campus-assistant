import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  campusEventsTable,
  campusDepartmentsTable,
  campusFaqsTable,
} from "@workspace/db";
import { sql, gte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats", async (_req, res) => {
  try {
    const [eventsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campusEventsTable);
    const [deptCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campusDepartmentsTable);
    const [faqsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campusFaqsTable);
    const [upcomingCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campusEventsTable)
      .where(gte(campusEventsTable.eventDate, new Date()));

    res.json({
      totalEvents: eventsCount.count,
      totalDepartments: deptCount.count,
      totalFaqs: faqsCount.count,
      upcomingEvents: upcomingCount.count,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
