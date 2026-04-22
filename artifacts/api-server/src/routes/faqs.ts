import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { campusFaqsTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

router.get("/faqs", async (req, res) => {
  try {
    const { category, search } = req.query;
    let faqs;

    if (search && typeof search === "string") {
      faqs = await db
        .select()
        .from(campusFaqsTable)
        .where(
          or(
            ilike(campusFaqsTable.question, `%${search}%`),
            ilike(campusFaqsTable.answer, `%${search}%`),
          ),
        );
    } else if (category && typeof category === "string") {
      faqs = await db
        .select()
        .from(campusFaqsTable)
        .where(eq(campusFaqsTable.category, category));
    } else {
      faqs = await db.select().from(campusFaqsTable);
    }

    const mapped = faqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      category: f.category,
      createdAt: f.createdAt ? f.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
