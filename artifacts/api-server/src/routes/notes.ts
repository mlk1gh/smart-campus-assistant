import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { noteSubjectsTable, studentNotesTable } from "@workspace/db";
import { eq, and, or, ilike, desc } from "drizzle-orm";

const router: IRouter = Router();

// ── SUBJECTS ────────────────────────────────────────────────────────────────

router.get("/notes/subjects/:studentId", async (req, res) => {
  try {
    const studentId = req.params.studentId.toUpperCase();
    const subjects = await db
      .select()
      .from(noteSubjectsTable)
      .where(eq(noteSubjectsTable.studentId, studentId))
      .orderBy(noteSubjectsTable.createdAt);
    res.json(subjects);
  } catch (err) {
    req.log.error(err, "Notes subjects list error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notes/subjects", async (req, res) => {
  try {
    const { studentId, name, color, icon } = req.body;
    if (!studentId || !name) { res.status(400).json({ error: "studentId and name are required" }); return; }
    const [subject] = await db.insert(noteSubjectsTable).values({
      studentId: studentId.toUpperCase(),
      name,
      color: color ?? "blue",
      icon: icon ?? "📁",
    }).returning();
    res.json(subject);
  } catch (err) {
    req.log.error(err, "Create subject error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/notes/subjects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, color, icon } = req.body;
    const [updated] = await db.update(noteSubjectsTable)
      .set({ name, color, icon })
      .where(eq(noteSubjectsTable.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/notes/subjects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    // Move notes in this subject to no subject
    await db.update(studentNotesTable)
      .set({ subjectId: null })
      .where(eq(studentNotesTable.subjectId, id));
    await db.delete(noteSubjectsTable).where(eq(noteSubjectsTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── NOTES ──────────────────────────────────────────────────────────────────

// GET /notes/:studentId?type=text&subjectId=3&favorites=true&q=keyword
router.get("/notes/:studentId", async (req, res) => {
  try {
    const studentId = req.params.studentId.toUpperCase();
    const { type, subjectId, favorites, q } = req.query as Record<string, string>;

    let notes = await db
      .select()
      .from(studentNotesTable)
      .where(eq(studentNotesTable.studentId, studentId))
      .orderBy(desc(studentNotesTable.updatedAt));

    if (type) notes = notes.filter(n => n.noteType === type);
    if (subjectId) notes = notes.filter(n => n.subjectId === parseInt(subjectId));
    if (favorites === "true") notes = notes.filter(n => n.isFavorite);
    if (q) {
      const ql = q.toLowerCase();
      notes = notes.filter(n =>
        n.title.toLowerCase().includes(ql) ||
        (n.content ?? "").toLowerCase().includes(ql) ||
        (n.mainPoints ?? "").toLowerCase().includes(ql) ||
        (n.definitions ?? "").toLowerCase().includes(ql) ||
        (n.summary ?? "").toLowerCase().includes(ql)
      );
    }

    // Don't return large canvas/file data in list view
    const lightweight = notes.map(({ canvasData, fileData, ...rest }) => ({
      ...rest,
      hasCanvas: !!canvasData,
      hasFile: !!fileData,
    }));

    res.json(lightweight);
  } catch (err) {
    req.log.error(err, "Notes list error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /notes/detail/:id — full note including canvas and file data
router.get("/notes/detail/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [note] = await db.select().from(studentNotesTable).where(eq(studentNotesTable.id, id));
    if (!note) { res.status(404).json({ error: "Not found" }); return; }
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notes", async (req, res) => {
  try {
    const {
      studentId, subjectId, title, noteType,
      content, canvasData,
      mainPoints, definitions, examples, summary,
      fileName, fileType, fileData,
    } = req.body;

    if (!studentId || !title) { res.status(400).json({ error: "studentId and title required" }); return; }

    const [note] = await db.insert(studentNotesTable).values({
      studentId: studentId.toUpperCase(),
      subjectId: subjectId ?? null,
      title,
      noteType: noteType ?? "text",
      content: content ?? null,
      canvasData: canvasData ?? null,
      mainPoints: mainPoints ?? null,
      definitions: definitions ?? null,
      examples: examples ?? null,
      summary: summary ?? null,
      fileName: fileName ?? null,
      fileType: fileType ?? null,
      fileData: fileData ?? null,
      isFavorite: false,
    }).returning();

    res.json(note);
  } catch (err) {
    req.log.error(err, "Create note error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/notes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const {
      subjectId, title, content, canvasData,
      mainPoints, definitions, examples, summary,
      fileName, fileType, fileData, isFavorite,
    } = req.body;

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (title !== undefined) updateData.title = title;
    if (subjectId !== undefined) updateData.subjectId = subjectId;
    if (content !== undefined) updateData.content = content;
    if (canvasData !== undefined) updateData.canvasData = canvasData;
    if (mainPoints !== undefined) updateData.mainPoints = mainPoints;
    if (definitions !== undefined) updateData.definitions = definitions;
    if (examples !== undefined) updateData.examples = examples;
    if (summary !== undefined) updateData.summary = summary;
    if (fileName !== undefined) updateData.fileName = fileName;
    if (fileType !== undefined) updateData.fileType = fileType;
    if (fileData !== undefined) updateData.fileData = fileData;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;

    const [updated] = await db.update(studentNotesTable)
      .set(updateData as any)
      .where(eq(studentNotesTable.id, id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error(err, "Update note error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/notes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(studentNotesTable).where(eq(studentNotesTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
