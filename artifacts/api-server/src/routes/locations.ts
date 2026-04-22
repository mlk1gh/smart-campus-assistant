import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { campusLocationsTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";

const router: IRouter = Router();

router.get("/locations", async (req, res) => {
  try {
    const { type, search } = req.query;
    let locations;
    if (type && typeof type === "string") {
      locations = await db
        .select()
        .from(campusLocationsTable)
        .where(eq(campusLocationsTable.type, type));
    } else if (search && typeof search === "string") {
      locations = await db
        .select()
        .from(campusLocationsTable)
        .where(ilike(campusLocationsTable.name, `%${search}%`));
    } else {
      locations = await db.select().from(campusLocationsTable);
    }
    const mapped = locations.map((l) => ({
      id: l.id,
      name: l.name,
      description: l.description,
      buildingCode: l.buildingCode,
      type: l.type,
      floor: l.floor,
      hours: l.hours,
      latitude: l.latitude,
      longitude: l.longitude,
      address: l.address,
      createdAt: l.createdAt ? l.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error(err, "Failed to list locations");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
