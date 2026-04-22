import { Router, type IRouter, type Request, type Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import {
  campusFaqsTable,
  campusEventsTable,
  campusDepartmentsTable,
  campusLocationsTable,
  academicCalendarTable,
  coursesTable,
  kfuCollegesTable,
  kfuClubsTable,
  facultyMembersTable,
  ragDocumentsTable,
  announcementsTable,
} from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

function createServer() {
  const server = new McpServer({
    name: "kfu-campus-companion",
    version: "1.0.0",
  });

  // ── Tool 1: Search Knowledge Base ──────────────────────────────────────────
  server.tool(
    "search_knowledge_base",
    "Search the KFU AI knowledge base (RAG documents) for university policies, regulations, and guides. Supports Arabic and English queries.",
    { query: z.string().describe("Search term or topic (Arabic or English)") },
    async ({ query }) => {
      const docs = await db.select().from(ragDocumentsTable).where(
        eq(ragDocumentsTable.isActive, true)
      );
      const q = query.toLowerCase();
      const matched = docs.filter(d =>
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        (d.tags ?? "").toLowerCase().includes(q) ||
        (d.category ?? "").toLowerCase().includes(q)
      );
      if (matched.length === 0) {
        return { content: [{ type: "text" as const, text: `No knowledge base documents found matching: "${query}"` }] };
      }
      const text = matched.map(d =>
        `## ${d.title} [${d.language ?? "en"}]${d.category ? ` — ${d.category}` : ""}\n${d.content}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: `Found ${matched.length} document(s):\n\n${text}` }] };
    }
  );

  // ── Tool 2: Get FAQs ───────────────────────────────────────────────────────
  server.tool(
    "get_faqs",
    "Get KFU frequently asked questions. Optionally filter by keyword.",
    { filter: z.string().optional().describe("Optional keyword to filter FAQs") },
    async ({ filter }) => {
      const faqs = await db.select().from(campusFaqsTable);
      const results = filter
        ? faqs.filter(f =>
            f.question.toLowerCase().includes(filter.toLowerCase()) ||
            f.answer.toLowerCase().includes(filter.toLowerCase())
          )
        : faqs;
      const text = results.map(f => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");
      return { content: [{ type: "text" as const, text: text || "No FAQs found." }] };
    }
  );

  // ── Tool 3: Get Announcements ──────────────────────────────────────────────
  server.tool(
    "get_announcements",
    "Get active published announcements from King Faisal University.",
    {},
    async () => {
      const announcements = await db.select().from(announcementsTable)
        .where(eq(announcementsTable.isPublished, true));
      if (announcements.length === 0) {
        return { content: [{ type: "text" as const, text: "No active announcements at this time." }] };
      }
      const text = announcements.map(a =>
        `[${a.priority ?? "normal"}] ${a.title}${a.category ? ` (${a.category})` : ""}\n${a.content}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: text }] };
    }
  );

  // ── Tool 4: Get Events ─────────────────────────────────────────────────────
  server.tool(
    "get_events",
    "Get KFU campus events. Optionally filter by category or show only upcoming events.",
    {
      category: z.string().optional().describe("Event category filter"),
      upcoming_only: z.boolean().optional().describe("If true, return only future events"),
    },
    async ({ category, upcoming_only }) => {
      const events = await db.select().from(campusEventsTable);
      const now = new Date();
      let results = events;
      if (upcoming_only) {
        results = results.filter(e => !e.eventDate || new Date(e.eventDate) >= now);
      }
      if (category) {
        results = results.filter(e => (e.category ?? "").toLowerCase().includes(category.toLowerCase()));
      }
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No events found matching the criteria." }] };
      }
      const text = results.map(e => {
        const date = e.eventDate ? new Date(e.eventDate).toDateString() : "TBD";
        const isPast = e.eventDate && new Date(e.eventDate) < now;
        return `[${isPast ? "PAST" : "UPCOMING"}] ${e.title}\nDate: ${date}${e.location ? ` | Location: ${e.location}` : ""}${e.category ? ` | Category: ${e.category}` : ""}${e.description ? `\n${e.description}` : ""}${e.organizer ? `\nOrganizer: ${e.organizer}` : ""}`;
      }).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: text }] };
    }
  );

  // ── Tool 5: Get Departments ────────────────────────────────────────────────
  server.tool(
    "get_departments",
    "Get KFU departments and offices with contact information (email, phone, hours, location).",
    { name: z.string().optional().describe("Department name or keyword to search") },
    async ({ name }) => {
      const departments = await db.select().from(campusDepartmentsTable);
      const results = name
        ? departments.filter(d => d.name.toLowerCase().includes(name.toLowerCase()))
        : departments;
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No departments found." }] };
      }
      const text = results.map(d =>
        `${d.name}${d.description ? `\n${d.description}` : ""}\nEmail: ${d.contactEmail ?? "N/A"} | Phone: ${d.contactPhone ?? "N/A"} | Hours: ${d.officeHours ?? "N/A"}${d.website ? ` | Website: ${d.website}` : ""}${d.location ? ` | Location: ${d.location}` : ""}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: text }] };
    }
  );

  // ── Tool 6: Get Academic Calendar ──────────────────────────────────────────
  server.tool(
    "get_academic_calendar",
    "Get KFU academic calendar events (semester dates, exam periods, holidays). Optionally filter by category.",
    {
      category: z.string().optional().describe("Category filter (e.g. 'exam', 'holiday', 'registration')"),
      upcoming_only: z.boolean().optional().describe("Show only future events"),
    },
    async ({ category, upcoming_only }) => {
      const events = await db.select().from(academicCalendarTable).orderBy(academicCalendarTable.startDate);
      const now = new Date();
      let results = events;
      if (upcoming_only) {
        results = results.filter(e => new Date(e.startDate) >= now);
      }
      if (category) {
        results = results.filter(e => (e.category ?? "").toLowerCase().includes(category.toLowerCase()));
      }
      const text = results.map(e => {
        const start = new Date(e.startDate);
        const end = e.endDate ? new Date(e.endDate) : null;
        const isPast = start < now;
        return `[${isPast ? "PAST" : "UPCOMING"}] ${e.title}\n${start.toDateString()}${end ? ` → ${end.toDateString()}` : ""}${e.category ? ` | ${e.category}` : ""}${e.description ? `\n${e.description}` : ""}`;
      }).join("\n\n");
      return { content: [{ type: "text" as const, text: text || "No calendar events found." }] };
    }
  );

  // ── Tool 7: Get Faculty ────────────────────────────────────────────────────
  server.tool(
    "get_faculty",
    "Search KFU faculty directory by name, department, college, or specialization.",
    {
      query: z.string().optional().describe("Name, department, college, or specialization to search"),
      college: z.string().optional().describe("College name filter"),
    },
    async ({ query, college }) => {
      const faculty = await db.select().from(facultyMembersTable);
      let results = faculty;
      if (college) {
        results = results.filter(m => (m.college ?? "").toLowerCase().includes(college.toLowerCase()));
      }
      if (query) {
        const q = query.toLowerCase();
        results = results.filter(m =>
          m.name.toLowerCase().includes(q) ||
          (m.nameAr ?? "").includes(query) ||
          (m.department ?? "").toLowerCase().includes(q) ||
          (m.specialization ?? "").toLowerCase().includes(q)
        );
      }
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No faculty members found matching the criteria." }] };
      }
      const text = results.map(m =>
        `${m.name}${m.nameAr ? ` (${m.nameAr})` : ""} | ${m.title ?? "Faculty"}\nCollege: ${m.college ?? "N/A"} | Dept: ${m.department ?? "N/A"}${m.office ? ` | Office: ${m.office}` : ""}${m.phoneExtension ? ` | Ext: ${m.phoneExtension}` : ""}${m.email ? ` | Email: ${m.email}` : ""}${m.specialization ? `\nSpecialization: ${m.specialization}` : ""}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: `Found ${results.length} faculty member(s):\n\n${text}` }] };
    }
  );

  // ── Tool 8: Get Clubs ──────────────────────────────────────────────────────
  server.tool(
    "get_clubs",
    "Get KFU student clubs and activities. Optionally filter by college or search by name.",
    {
      college: z.string().optional().describe("College name to filter clubs by"),
      name: z.string().optional().describe("Club name search term"),
    },
    async ({ college, name }) => {
      const clubs = await db.select().from(kfuClubsTable);
      const colleges = await db.select().from(kfuCollegesTable);
      let results = clubs;
      if (college) {
        const matchedCollege = colleges.find(c =>
          c.name.toLowerCase().includes(college.toLowerCase()) ||
          (c.shortName ?? "").toLowerCase().includes(college.toLowerCase())
        );
        if (matchedCollege) {
          results = results.filter(c => c.collegeId === matchedCollege.id);
        }
      }
      if (name) {
        results = results.filter(c => c.name.toLowerCase().includes(name.toLowerCase()));
      }
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No clubs found matching the criteria." }] };
      }
      const text = results.map(c => {
        const col = colleges.find(col => col.id === c.collegeId);
        return `${c.name}${col ? ` (${col.name})` : ""}${c.memberCount ? ` | ${c.memberCount} members` : ""}${c.meetingSchedule ? ` | Meets: ${c.meetingSchedule}` : ""}${c.location ? ` | Room: ${c.location}` : ""}${c.contactEmail ? ` | Contact: ${c.contactEmail}` : ""}${c.description ? `\n${c.description}` : ""}`;
      }).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: `Found ${results.length} club(s):\n\n${text}` }] };
    }
  );

  // ── Tool 9: Get Courses ────────────────────────────────────────────────────
  server.tool(
    "get_courses",
    "Get KFU course catalog. Search by course code, name, department, or instructor.",
    { query: z.string().optional().describe("Course code, name, department, or instructor") },
    async ({ query }) => {
      const courses = await db.select().from(coursesTable);
      const results = query
        ? courses.filter(c =>
            (c.code ?? "").toLowerCase().includes(query.toLowerCase()) ||
            c.name.toLowerCase().includes(query.toLowerCase()) ||
            (c.department ?? "").toLowerCase().includes(query.toLowerCase()) ||
            (c.instructor ?? "").toLowerCase().includes(query.toLowerCase())
          )
        : courses;
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No courses found matching the criteria." }] };
      }
      const text = results.map(c =>
        `${c.code ?? "N/A"}: ${c.name}\nInstructor: ${c.instructor ?? "TBA"} | Credits: ${c.credits ?? "N/A"} | Dept: ${c.department ?? "N/A"}${c.description ? `\n${c.description}` : ""}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: `Found ${results.length} course(s):\n\n${text}` }] };
    }
  );

  // ── Tool 10: Get Campus Locations ──────────────────────────────────────────
  server.tool(
    "get_campus_locations",
    "Get KFU campus buildings and facility locations with hours and descriptions.",
    {
      type: z.string().optional().describe("Facility type (e.g. 'library', 'cafeteria', 'clinic')"),
      name: z.string().optional().describe("Location name search term"),
    },
    async ({ type, name }) => {
      const locations = await db.select().from(campusLocationsTable);
      let results = locations;
      if (type) {
        results = results.filter(l => (l.type ?? "").toLowerCase().includes(type.toLowerCase()));
      }
      if (name) {
        results = results.filter(l => l.name.toLowerCase().includes(name.toLowerCase()));
      }
      if (results.length === 0) {
        return { content: [{ type: "text" as const, text: "No locations found matching the criteria." }] };
      }
      const text = results.map(l =>
        `${l.name} [${l.type ?? "facility"}]${l.buildingCode ? ` | Building: ${l.buildingCode}` : ""}${l.hours ? ` | Hours: ${l.hours}` : ""}${l.description ? `\n${l.description}` : ""}`
      ).join("\n\n---\n\n");
      return { content: [{ type: "text" as const, text: text }] };
    }
  );

  return server;
}

// ── HTTP handler ─────────────────────────────────────────────────────────────
async function mcpHandler(req: Request, res: Response) {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

router.post("/mcp", mcpHandler);
router.get("/mcp", mcpHandler);
router.delete("/mcp", (_req, res) => {
  res.status(405).json({ error: "Method not allowed" });
});

export default router;
