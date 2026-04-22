import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { db } from "@workspace/db";
import {
  adminUsersTable,
  campusEventsTable,
  campusFaqsTable,
  campusDepartmentsTable,
  campusLocationsTable,
  academicCalendarTable,
  facultyMembersTable,
  kfuClubsTable,
  kfuCollegesTable,
  feedbackTable,
  studentTasksTable,
  studentScheduleTable,
  chatMessagesTable,
  announcementsTable,
  libraryResourcesTable,
  facultyOfficeHoursTable,
  ragDocumentsTable,
  supportTicketsTable,
  studentProfilesTable,
  studentAccountsTable,
  attendanceTable,
  gradesTable,
  examsTable,
  assignmentsTable,
  coursesTable,
} from "@workspace/db";
import { eq, desc, count, gte, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();

const JWT_SECRET = process.env["ADMIN_JWT_SECRET"] ?? "kfu-admin-secret-2024";

function adminAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const token = auth.slice(7);
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

/* ─── AUTH ─── */

router.post("/admin/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body as { username: string; password: string };
    if (!username || !password) {
      res.status(400).json({ error: "Username and password required" });
      return;
    }
    const [user] = await db.select().from(adminUsersTable).where(eq(adminUsersTable.username, username));
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, displayName: user.displayName ?? user.username });
  } catch (err) {
    req.log.error(err, "Admin login failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/auth/me", adminAuth, async (req, res) => {
  res.json({ ok: true });
});

/* ─── DASHBOARD STATS ─── */

router.get("/admin/stats", adminAuth, async (req, res) => {
  try {
    const now = new Date();
    const [
      [events], [faqs], [faculty], [departments], [locations], [clubs],
      [feedback], [tasks], [chatSessions],
      [announcements], [library], [officeHours], [ragDocs], [support], [students],
    ] = await Promise.all([
      db.select({ count: count() }).from(campusEventsTable),
      db.select({ count: count() }).from(campusFaqsTable),
      db.select({ count: count() }).from(facultyMembersTable),
      db.select({ count: count() }).from(campusDepartmentsTable),
      db.select({ count: count() }).from(campusLocationsTable),
      db.select({ count: count() }).from(kfuClubsTable),
      db.select({ count: count() }).from(feedbackTable),
      db.select({ count: count() }).from(studentTasksTable),
      db.select({ count: sql<number>`count(distinct session_id)` }).from(chatMessagesTable),
      db.select({ count: count() }).from(announcementsTable),
      db.select({ count: count() }).from(libraryResourcesTable),
      db.select({ count: count() }).from(facultyOfficeHoursTable),
      db.select({ count: count() }).from(ragDocumentsTable),
      db.select({ count: count() }).from(supportTicketsTable),
      db.select({ count: count() }).from(studentProfilesTable),
    ]);

    const upcomingEvents = await db.select({ count: count() }).from(campusEventsTable)
      .where(gte(campusEventsTable.eventDate, now));
    const openTickets = await db.select({ count: count() }).from(supportTicketsTable)
      .where(eq(supportTicketsTable.status, "open"));

    const recentFeedback = await db.select().from(feedbackTable).orderBy(desc(feedbackTable.submittedAt)).limit(5);
    const avgRating = recentFeedback.length > 0
      ? (recentFeedback.reduce((s, f) => s + f.rating, 0) / recentFeedback.length).toFixed(1)
      : "N/A";

    res.json({
      events: events?.count ?? 0,
      upcomingEvents: upcomingEvents[0]?.count ?? 0,
      faqs: faqs?.count ?? 0,
      faculty: faculty?.count ?? 0,
      departments: departments?.count ?? 0,
      locations: locations?.count ?? 0,
      clubs: clubs?.count ?? 0,
      feedback: feedback?.count ?? 0,
      tasks: tasks?.count ?? 0,
      chatSessions: chatSessions?.count ?? 0,
      avgRating,
      announcements: announcements?.count ?? 0,
      library: library?.count ?? 0,
      officeHours: officeHours?.count ?? 0,
      ragDocs: ragDocs?.count ?? 0,
      support: support?.count ?? 0,
      openTickets: openTickets[0]?.count ?? 0,
      students: students?.count ?? 0,
    });
  } catch (err) {
    req.log.error(err, "Admin stats failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

/* ─── EVENTS ─── */

router.get("/admin/events", adminAuth, async (req, res) => {
  const events = await db.select().from(campusEventsTable).orderBy(desc(campusEventsTable.createdAt));
  res.json(events.map(e => ({ ...e, eventDate: e.eventDate?.toISOString() ?? null, createdAt: e.createdAt?.toISOString() ?? null })));
});

router.post("/admin/events", adminAuth, async (req, res) => {
  const { title, description, location, eventDate, category, organizer } = req.body;
  const [row] = await db.insert(campusEventsTable).values({
    title, description, location,
    eventDate: eventDate ? new Date(eventDate) : undefined,
    category,
  }).returning();
  res.status(201).json(row);
});

router.put("/admin/events/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, description, location, eventDate, category } = req.body;
  const [row] = await db.update(campusEventsTable).set({
    title, description, location,
    eventDate: eventDate ? new Date(eventDate) : undefined,
    category,
  }).where(eq(campusEventsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/events/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(campusEventsTable).where(eq(campusEventsTable.id, id));
  res.json({ ok: true });
});

/* ─── FAQS ─── */

router.get("/admin/faqs", adminAuth, async (req, res) => {
  const rows = await db.select().from(campusFaqsTable).orderBy(desc(campusFaqsTable.createdAt));
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/faqs", adminAuth, async (req, res) => {
  const { question, answer, category } = req.body;
  const [row] = await db.insert(campusFaqsTable).values({ question, answer, category }).returning();
  res.status(201).json(row);
});

router.put("/admin/faqs/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { question, answer, category } = req.body;
  const [row] = await db.update(campusFaqsTable).set({ question, answer, category }).where(eq(campusFaqsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/faqs/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(campusFaqsTable).where(eq(campusFaqsTable.id, id));
  res.json({ ok: true });
});

/* ─── FACULTY ─── */

router.get("/admin/faculty", adminAuth, async (req, res) => {
  const rows = await db.select().from(facultyMembersTable).orderBy(facultyMembersTable.name);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/faculty", adminAuth, async (req, res) => {
  const { name, nameAr, title, department, departmentShort, college, collegeShort, email, phoneExtension, office, specialization, profileUrl } = req.body;
  const [row] = await db.insert(facultyMembersTable).values({ name, nameAr, title, department, departmentShort, college, collegeShort, email, phoneExtension, office, specialization, profileUrl }).returning();
  res.status(201).json(row);
});

router.put("/admin/faculty/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, nameAr, title, department, departmentShort, college, collegeShort, email, phoneExtension, office, specialization, profileUrl } = req.body;
  const [row] = await db.update(facultyMembersTable).set({ name, nameAr, title, department, departmentShort, college, collegeShort, email, phoneExtension, office, specialization, profileUrl }).where(eq(facultyMembersTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/faculty/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(facultyMembersTable).where(eq(facultyMembersTable.id, id));
  res.json({ ok: true });
});

/* ─── DEPARTMENTS ─── */

router.get("/admin/departments", adminAuth, async (req, res) => {
  const rows = await db.select().from(campusDepartmentsTable).orderBy(campusDepartmentsTable.name);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/departments", adminAuth, async (req, res) => {
  const data = req.body;
  const [row] = await db.insert(campusDepartmentsTable).values(data).returning();
  res.status(201).json(row);
});

router.put("/admin/departments/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.update(campusDepartmentsTable).set(req.body).where(eq(campusDepartmentsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/departments/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(campusDepartmentsTable).where(eq(campusDepartmentsTable.id, id));
  res.json({ ok: true });
});

/* ─── LOCATIONS ─── */

router.get("/admin/locations", adminAuth, async (req, res) => {
  const rows = await db.select().from(campusLocationsTable).orderBy(campusLocationsTable.name);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/locations", adminAuth, async (req, res) => {
  const [row] = await db.insert(campusLocationsTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/admin/locations/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.update(campusLocationsTable).set(req.body).where(eq(campusLocationsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/locations/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(campusLocationsTable).where(eq(campusLocationsTable.id, id));
  res.json({ ok: true });
});

/* ─── COURSES ─── */

router.get("/admin/courses", adminAuth, async (req, res) => {
  const rows = await db.select().from(coursesTable).orderBy(coursesTable.code);
  res.json(rows);
});

router.post("/admin/courses", adminAuth, async (req, res) => {
  const { code, name, description, instructor, credits, department } = req.body;
  const [row] = await db.insert(coursesTable).values({ code, name, description, instructor, credits: credits ? Number(credits) : null, department }).returning();
  res.status(201).json(row);
});

router.put("/admin/courses/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { code, name, description, instructor, credits, department } = req.body;
  const [row] = await db.update(coursesTable).set({ code, name, description, instructor, credits: credits ? Number(credits) : null, department }).where(eq(coursesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/courses/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(coursesTable).where(eq(coursesTable.id, id));
  res.json({ ok: true });
});

/* ─── ACADEMIC CALENDAR ─── */

router.get("/admin/calendar", adminAuth, async (req, res) => {
  const rows = await db.select().from(academicCalendarTable).orderBy(academicCalendarTable.startDate);
  res.json(rows.map(r => ({ ...r, startDate: r.startDate.toISOString(), endDate: r.endDate?.toISOString() ?? null, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/calendar", adminAuth, async (req, res) => {
  const { title, description, startDate, endDate, category } = req.body;
  const [row] = await db.insert(academicCalendarTable).values({ title, description, startDate: new Date(startDate), endDate: endDate ? new Date(endDate) : undefined, category }).returning();
  res.status(201).json(row);
});

router.put("/admin/calendar/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, description, startDate, endDate, category } = req.body;
  const [row] = await db.update(academicCalendarTable).set({ title, description, startDate: new Date(startDate), endDate: endDate ? new Date(endDate) : undefined, category }).where(eq(academicCalendarTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/calendar/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(academicCalendarTable).where(eq(academicCalendarTable.id, id));
  res.json({ ok: true });
});

/* ─── CLUBS ─── */

router.get("/admin/clubs", adminAuth, async (req, res) => {
  const rows = await db.select().from(kfuClubsTable).orderBy(kfuClubsTable.name);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.get("/admin/colleges", adminAuth, async (req, res) => {
  const rows = await db.select().from(kfuCollegesTable);
  res.json(rows);
});

router.post("/admin/clubs", adminAuth, async (req, res) => {
  const [row] = await db.insert(kfuClubsTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/admin/clubs/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.update(kfuClubsTable).set(req.body).where(eq(kfuClubsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/clubs/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(kfuClubsTable).where(eq(kfuClubsTable.id, id));
  res.json({ ok: true });
});

/* ─── FEEDBACK (read-only) ─── */

router.get("/admin/feedback", adminAuth, async (req, res) => {
  const rows = await db.select().from(feedbackTable).orderBy(desc(feedbackTable.submittedAt));
  res.json(rows.map(r => ({ ...r, submittedAt: r.submittedAt?.toISOString() ?? null })));
});

/* ─── STUDENT ACTIVITY (read-only) ─── */

router.get("/admin/activity", adminAuth, async (req, res) => {
  const [tasks, scheduleEntries, chatCount] = await Promise.all([
    db.select().from(studentTasksTable).orderBy(desc(studentTasksTable.createdAt)).limit(50),
    db.select().from(studentScheduleTable).orderBy(desc(studentScheduleTable.createdAt)).limit(50),
    db.select({ count: sql<number>`count(distinct session_id)` }).from(chatMessagesTable),
  ]);
  res.json({
    recentTasks: tasks.map(t => ({ ...t, createdAt: t.createdAt?.toISOString() ?? null })),
    scheduleCount: scheduleEntries.length,
    chatSessions: chatCount[0]?.count ?? 0,
  });
});

/* ─── ANNOUNCEMENTS ─── */

router.get("/admin/announcements", adminAuth, async (req, res) => {
  const rows = await db.select().from(announcementsTable).orderBy(desc(announcementsTable.createdAt));
  res.json(rows.map(r => ({ ...r, publishedAt: r.publishedAt?.toISOString() ?? null, expiresAt: r.expiresAt?.toISOString() ?? null, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/announcements", adminAuth, async (req, res) => {
  const { title, content, category, targetAudience, isPublished, expiresAt } = req.body;
  const [row] = await db.insert(announcementsTable).values({ title, content, category, targetAudience, isPublished, expiresAt: expiresAt ? new Date(expiresAt) : null }).returning();
  res.status(201).json(row);
});

router.put("/admin/announcements/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, content, category, targetAudience, isPublished, expiresAt } = req.body;
  const [row] = await db.update(announcementsTable).set({ title, content, category, targetAudience, isPublished, expiresAt: expiresAt ? new Date(expiresAt) : null }).where(eq(announcementsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/announcements/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
  res.json({ ok: true });
});

/* ─── LIBRARY ─── */

router.get("/admin/library", adminAuth, async (req, res) => {
  const rows = await db.select().from(libraryResourcesTable).orderBy(libraryResourcesTable.title);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/library", adminAuth, async (req, res) => {
  const [row] = await db.insert(libraryResourcesTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/admin/library/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.update(libraryResourcesTable).set(req.body).where(eq(libraryResourcesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/library/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(libraryResourcesTable).where(eq(libraryResourcesTable.id, id));
  res.json({ ok: true });
});

/* ─── OFFICE HOURS ─── */

router.get("/admin/office-hours", adminAuth, async (req, res) => {
  const rows = await db.select().from(facultyOfficeHoursTable).orderBy(facultyOfficeHoursTable.facultyName);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.post("/admin/office-hours", adminAuth, async (req, res) => {
  const [row] = await db.insert(facultyOfficeHoursTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/admin/office-hours/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.update(facultyOfficeHoursTable).set(req.body).where(eq(facultyOfficeHoursTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/office-hours/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(facultyOfficeHoursTable).where(eq(facultyOfficeHoursTable.id, id));
  res.json({ ok: true });
});

/* ─── RAG DOCUMENTS ─── */

const ragUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["text/plain", "text/markdown", "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword"];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(txt|md|pdf|docx|doc)$/i)) {
      cb(null, true);
    } else {
      cb(new Error("Only .txt, .md, .pdf, .docx files are supported"));
    }
  },
});

router.post("/admin/rag/upload", adminAuth, ragUpload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    let extractedContent = "";
    const ext = file.originalname.split(".").pop()?.toLowerCase() ?? "";

    if (ext === "pdf" || file.mimetype === "application/pdf") {
      const parsed = await pdfParse(file.buffer);
      extractedContent = parsed.text.trim();
    } else if (ext === "docx" || file.mimetype.includes("wordprocessingml")) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extractedContent = result.value.trim();
    } else {
      extractedContent = file.buffer.toString("utf-8").trim();
    }

    if (!extractedContent) {
      res.status(422).json({ error: "Could not extract text from the file. The file may be empty or image-based." });
      return;
    }

    const { title, category, tags, isActive, language } = req.body as {
      title?: string; category?: string; tags?: string; isActive?: string; language?: string;
    };

    // Auto-detect Arabic if no language specified: check if >15% of chars are Arabic script
    const autoDetectLanguage = (text: string): string => {
      if (!text) return "en";
      const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
      const ratio = arabicChars / text.replace(/\s/g, "").length;
      return ratio > 0.15 ? "ar" : "en";
    };

    const docTitle = title?.trim() || file.originalname.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
    const detectedLang = language ?? autoDetectLanguage(extractedContent);
    const [row] = await db.insert(ragDocumentsTable).values({
      title: docTitle,
      content: extractedContent,
      category: category ?? null,
      tags: tags ?? null,
      isActive: isActive !== "false",
      language: detectedLang,
    }).returning();

    res.status(201).json({
      ...row,
      charCount: extractedContent.length,
      createdAt: row.createdAt?.toISOString() ?? null,
      updatedAt: row.updatedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err, "RAG file upload failed");
    const msg = err instanceof Error ? err.message : "Upload failed";
    res.status(500).json({ error: msg });
  }
});

router.get("/admin/rag", adminAuth, async (req, res) => {
  const rows = await db.select().from(ragDocumentsTable).orderBy(desc(ragDocumentsTable.updatedAt));
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null, updatedAt: r.updatedAt?.toISOString() ?? null })));
});

router.post("/admin/rag", adminAuth, async (req, res) => {
  const { title, content, category, tags, isActive, language } = req.body;
  const [row] = await db.insert(ragDocumentsTable).values({ title, content, category, tags, isActive, language: language ?? "en" }).returning();
  res.status(201).json(row);
});

router.put("/admin/rag/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, content, category, tags, isActive, language } = req.body;
  const [row] = await db.update(ragDocumentsTable).set({ title, content, category, tags, isActive, language: language ?? "en", updatedAt: new Date() }).where(eq(ragDocumentsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/rag/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(ragDocumentsTable).where(eq(ragDocumentsTable.id, id));
  res.json({ ok: true });
});

/* ─── SUPPORT TICKETS ─── */

router.get("/admin/support", adminAuth, async (req, res) => {
  const rows = await db.select().from(supportTicketsTable).orderBy(desc(supportTicketsTable.createdAt));
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null, updatedAt: r.updatedAt?.toISOString() ?? null })));
});

router.patch("/admin/support/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status, response, assignedTo } = req.body;
  const [row] = await db.update(supportTicketsTable).set({ status, response, assignedTo, updatedAt: new Date() }).where(eq(supportTicketsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row, createdAt: row.createdAt?.toISOString() ?? null, updatedAt: row.updatedAt?.toISOString() ?? null });
});

router.delete("/admin/support/:id", adminAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await db.delete(supportTicketsTable).where(eq(supportTicketsTable.id, id));
  res.json({ ok: true });
});

/* ─── STUDENT ACCOUNTS (registered via campus assistant) ─── */

router.get("/admin/student-accounts", adminAuth, async (req, res) => {
  const rows = await db.select({
    id: studentAccountsTable.id,
    studentId: studentAccountsTable.studentId,
    name: studentAccountsTable.name,
    email: studentAccountsTable.email,
    isActive: studentAccountsTable.isActive,
    createdAt: studentAccountsTable.createdAt,
  }).from(studentAccountsTable).orderBy(desc(studentAccountsTable.createdAt));
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null })));
});

router.patch("/admin/student-accounts/:studentId/toggle", adminAuth, async (req, res) => {
  const { studentId } = req.params;
  const [existing] = await db.select().from(studentAccountsTable).where(eq(studentAccountsTable.studentId, studentId));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  const [row] = await db.update(studentAccountsTable).set({ isActive: !existing.isActive }).where(eq(studentAccountsTable.studentId, studentId)).returning();
  res.json({ ...row, createdAt: row.createdAt?.toISOString() ?? null });
});

router.delete("/admin/student-accounts/:studentId", adminAuth, async (req, res) => {
  const { studentId } = req.params;
  await db.delete(studentAccountsTable).where(eq(studentAccountsTable.studentId, studentId));
  res.json({ ok: true });
});

/* ─── STUDENT DATA MANAGEMENT ─── */

router.get("/admin/students", adminAuth, async (req, res) => {
  const rows = await db.select().from(studentProfilesTable).orderBy(studentProfilesTable.fullName);
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt?.toISOString() ?? null, updatedAt: r.updatedAt?.toISOString() ?? null })));
});

router.post("/admin/students", adminAuth, async (req, res) => {
  const existing = await db.select().from(studentProfilesTable).where(eq(studentProfilesTable.studentId, req.body.studentId));
  if (existing.length > 0) {
    const [row] = await db.update(studentProfilesTable).set({ ...req.body, updatedAt: new Date() }).where(eq(studentProfilesTable.studentId, req.body.studentId)).returning();
    res.json(row);
    return;
  }
  const [row] = await db.insert(studentProfilesTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/admin/students/:studentId", adminAuth, async (req, res) => {
  const { studentId } = req.params;
  const [row] = await db.update(studentProfilesTable).set({ ...req.body, updatedAt: new Date() }).where(eq(studentProfilesTable.studentId, studentId)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/admin/students/:studentId", adminAuth, async (req, res) => {
  const { studentId } = req.params;
  await db.delete(studentProfilesTable).where(eq(studentProfilesTable.studentId, studentId));
  res.json({ ok: true });
});

router.get("/admin/students/:studentId/grades", adminAuth, async (req, res) => {
  const rows = await db.select().from(gradesTable).where(eq(gradesTable.studentId, req.params.studentId));
  res.json(rows);
});

router.post("/admin/students/:studentId/grades", adminAuth, async (req, res) => {
  const [row] = await db.insert(gradesTable).values({ ...req.body, studentId: req.params.studentId }).returning();
  res.status(201).json(row);
});

router.delete("/admin/grades/:id", adminAuth, async (req, res) => {
  await db.delete(gradesTable).where(eq(gradesTable.id, parseInt(req.params.id, 10)));
  res.json({ ok: true });
});

router.get("/admin/students/:studentId/attendance", adminAuth, async (req, res) => {
  const rows = await db.select().from(attendanceTable).where(eq(attendanceTable.studentId, req.params.studentId));
  res.json(rows);
});

router.post("/admin/students/:studentId/attendance", adminAuth, async (req, res) => {
  const [row] = await db.insert(attendanceTable).values({ ...req.body, studentId: req.params.studentId }).returning();
  res.status(201).json(row);
});

router.delete("/admin/attendance/:id", adminAuth, async (req, res) => {
  await db.delete(attendanceTable).where(eq(attendanceTable.id, parseInt(req.params.id, 10)));
  res.json({ ok: true });
});

router.get("/admin/students/:studentId/exams", adminAuth, async (req, res) => {
  const rows = await db.select().from(examsTable).where(eq(examsTable.studentId, req.params.studentId));
  res.json(rows.map(r => ({ ...r, examDate: r.examDate?.toISOString() ?? null })));
});

router.post("/admin/students/:studentId/exams", adminAuth, async (req, res) => {
  const body = { ...req.body, studentId: req.params.studentId, examDate: req.body.examDate ? new Date(req.body.examDate) : null };
  const [row] = await db.insert(examsTable).values(body).returning();
  res.status(201).json({ ...row, examDate: row.examDate?.toISOString() ?? null });
});

router.delete("/admin/exams/:id", adminAuth, async (req, res) => {
  await db.delete(examsTable).where(eq(examsTable.id, parseInt(req.params.id, 10)));
  res.json({ ok: true });
});

router.get("/admin/students/:studentId/assignments", adminAuth, async (req, res) => {
  const rows = await db.select().from(assignmentsTable).where(eq(assignmentsTable.studentId, req.params.studentId));
  res.json(rows.map(r => ({ ...r, dueDate: r.dueDate?.toISOString() ?? null })));
});

router.post("/admin/students/:studentId/assignments", adminAuth, async (req, res) => {
  const body = { ...req.body, studentId: req.params.studentId, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null };
  const [row] = await db.insert(assignmentsTable).values(body).returning();
  res.status(201).json({ ...row, dueDate: row.dueDate?.toISOString() ?? null });
});

router.delete("/admin/assignments/:id", adminAuth, async (req, res) => {
  await db.delete(assignmentsTable).where(eq(assignmentsTable.id, parseInt(req.params.id, 10)));
  res.json({ ok: true });
});

export default router;
