import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { campusDepartmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/departments", async (_req, res) => {
  try {
    const departments = await db.select().from(campusDepartmentsTable);
    const mapped = departments.map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      contactEmail: d.contactEmail,
      contactPhone: d.contactPhone,
      location: d.location,
      officeHours: d.officeHours,
      website: d.website,
      category: d.category,
      createdAt: d.createdAt ? d.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/departments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }
    const rows = await db
      .select()
      .from(campusDepartmentsTable)
      .where(eq(campusDepartmentsTable.id, id));
    if (rows.length === 0) {
      res.status(404).json({ error: "Department not found" });
      return;
    }
    const d = rows[0];
    res.json({
      id: d.id,
      name: d.name,
      description: d.description,
      contactEmail: d.contactEmail,
      contactPhone: d.contactPhone,
      location: d.location,
      officeHours: d.officeHours,
      website: d.website,
      category: d.category,
      createdAt: d.createdAt ? d.createdAt.toISOString() : null,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
