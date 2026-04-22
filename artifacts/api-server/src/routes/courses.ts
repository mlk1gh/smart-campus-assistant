import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { coursesTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";

const router: IRouter = Router();

router.get("/courses", async (req, res) => {
  try {
    const { department, search } = req.query;
    let courses;
    if (department && typeof department === "string") {
      courses = await db.select().from(coursesTable).where(eq(coursesTable.department, department));
    } else if (search && typeof search === "string") {
      courses = await db.select().from(coursesTable).where(
        ilike(coursesTable.name, `%${search}%`)
      );
    } else {
      courses = await db.select().from(coursesTable);
    }
    const mapped = courses.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      description: c.description,
      instructor: c.instructor,
      credits: c.credits,
      schedule: c.schedule,
      location: c.location,
      department: c.department,
      createdAt: c.createdAt ? c.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to list courses");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/courses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    const rows = await db.select().from(coursesTable).where(eq(coursesTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Course not found" });
      return;
    }
    const c = rows[0];
    res.json({
      id: c.id,
      code: c.code,
      name: c.name,
      description: c.description,
      instructor: c.instructor,
      credits: c.credits,
      schedule: c.schedule,
      location: c.location,
      department: c.department,
      createdAt: c.createdAt ? c.createdAt.toISOString() : null,
    });
  } catch (err) {
    req.log.error(err, "Failed to get course");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
