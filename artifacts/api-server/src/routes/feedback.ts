import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { feedbackTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/feedback", async (req, res) => {
  try {
    const { studentId, rating, comment, category } = req.body;
    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Rating must be a number between 1 and 5" });
      return;
    }
    const [inserted] = await db
      .insert(feedbackTable)
      .values({ studentId, rating, comment, category })
      .returning();
    res.status(201).json({
      id: inserted.id,
      studentId: inserted.studentId,
      rating: inserted.rating,
      comment: inserted.comment,
      category: inserted.category,
      submittedAt: inserted.submittedAt ? inserted.submittedAt.toISOString() : null,
    });
  } catch (err) {
    req.log.error(err, "Failed to submit feedback");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
