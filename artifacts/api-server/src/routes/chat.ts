import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { db } from "@workspace/db";
import {
  chatMessagesTable,
  campusFaqsTable,
  campusEventsTable,
  campusDepartmentsTable,
  campusLocationsTable,
  academicCalendarTable,
  coursesTable,
  studentScheduleTable,
  studentTasksTable,
  kfuCollegesTable,
  kfuClubsTable,
  kfuClubRegistrationsTable,
  facultyMembersTable,
  ragDocumentsTable,
  announcementsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const JS_DAY_TO_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function getDayLabel(i: number) { return JS_DAY_TO_NAME[i] ?? "Unknown"; }

interface DaySlot { day: string; time?: string }
function parseDaySlots(classDay: string | null): DaySlot[] {
  if (!classDay) return [];
  try {
    const p = JSON.parse(classDay);
    if (Array.isArray(p)) return p as DaySlot[];
  } catch {
    return classDay.split(/[,،;\/]/).map(d => d.trim()).filter(Boolean).map(d => ({ day: d }));
  }
  return [];
}

async function buildSystemPrompt(studentId?: string | null): Promise<string> {
  const now = new Date();
  const riyadhOffset = 3 * 60;
  const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const riyadhDayOfWeek = (now.getUTCDay() + Math.floor((utcMin + riyadhOffset) / (24 * 60))) % 7;
  const todayName = getDayLabel(riyadhDayOfWeek);
  const tomorrowName = getDayLabel((riyadhDayOfWeek + 1) % 7);

  const [faqs, departments, locations, events, allCalendar, courses, colleges, clubs, faculty, ragDocs, announcements] = await Promise.all([
    db.select().from(campusFaqsTable),
    db.select().from(campusDepartmentsTable),
    db.select().from(campusLocationsTable),
    db.select().from(campusEventsTable),
    db.select().from(academicCalendarTable).orderBy(academicCalendarTable.startDate),
    db.select().from(coursesTable),
    db.select().from(kfuCollegesTable).orderBy(kfuCollegesTable.id),
    db.select().from(kfuClubsTable).orderBy(kfuClubsTable.name),
    db.select().from(facultyMembersTable).orderBy(facultyMembersTable.college, facultyMembersTable.department, facultyMembersTable.name),
    db.select().from(ragDocumentsTable).where(eq(ragDocumentsTable.isActive, true)),
    db.select().from(announcementsTable).where(eq(announcementsTable.isPublished, true)),
  ]);

  // ── Student-specific data ────────────────────────────────────────────────────
  let scheduleBlock = "";
  let taskBlock = "";
  let myClubsBlock = "";

  if (studentId) {
    const uid = studentId.toUpperCase();
    const [schedule, tasks, myRegs] = await Promise.all([
      db.select().from(studentScheduleTable).where(eq(studentScheduleTable.studentId, uid)),
      db.select().from(studentTasksTable).where(eq(studentTasksTable.studentId, uid)),
      db.select({
        regId: kfuClubRegistrationsTable.id,
        registeredAt: kfuClubRegistrationsTable.registeredAt,
        clubId: kfuClubsTable.id,
        clubName: kfuClubsTable.name,
        meetingSchedule: kfuClubsTable.meetingSchedule,
        location: kfuClubsTable.location,
        contactEmail: kfuClubsTable.contactEmail,
        collegeId: kfuClubsTable.collegeId,
      })
        .from(kfuClubRegistrationsTable)
        .innerJoin(kfuClubsTable, eq(kfuClubRegistrationsTable.clubId, kfuClubsTable.id))
        .where(eq(kfuClubRegistrationsTable.studentId, uid)),
    ]);

    if (schedule.length > 0) {
      const dayOrder = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      interface CS { courseName: string; instructor: string | null; classroom: string | null; courseHours: number | null; day: string; time: string }
      const sessions: CS[] = [];
      for (const c of schedule) {
        const slots = parseDaySlots(c.classDay);
        if (slots.length === 0) {
          sessions.push({ courseName: c.courseName, instructor: c.instructor ?? null, classroom: c.classroom ?? null, courseHours: c.courseHours ?? null, day: "Unscheduled", time: c.classTime ?? "" });
        } else {
          for (const slot of slots) {
            sessions.push({ courseName: c.courseName, instructor: c.instructor ?? null, classroom: c.classroom ?? null, courseHours: c.courseHours ?? null, day: slot.day, time: slot.time ?? c.classTime ?? "" });
          }
        }
      }

      const byDay: Record<string, CS[]> = {};
      for (const s of sessions) {
        if (!byDay[s.day]) byDay[s.day] = [];
        byDay[s.day].push(s);
      }

      const dayLines: string[] = [];
      for (const day of dayOrder) {
        const isToday = day === todayName;
        const isTomorrow = day === tomorrowName;
        const label = isToday ? `${day} ◀ TODAY` : isTomorrow ? `${day} ◀ TOMORROW` : day;
        const cls = byDay[day] ?? [];
        if (cls.length > 0) {
          dayLines.push(`  ${label}: ${cls.length} session(s)`);
          for (const s of cls.sort((a, b) => a.time.localeCompare(b.time))) {
            dayLines.push(`    • ${s.courseName}${s.time ? ` | Time: ${s.time}` : " | Time: not set"}${s.instructor ? ` | Instructor: ${s.instructor}` : ""}${s.classroom ? ` | Room: ${s.classroom}` : ""}${s.courseHours ? ` | ${s.courseHours} credit hrs` : ""}`);
          }
        } else {
          dayLines.push(`  ${label}: No classes`);
        }
      }

      const uniqueCourses = [...new Map(schedule.map(c => [c.courseName, c])).values()];
      const courseRef = uniqueCourses.map(c => {
        const slots = parseDaySlots(c.classDay);
        const sessText = slots.length > 0 ? slots.map(s => `${s.day}${s.time ? ` at ${s.time}` : ""}`).join(", ") : (c.classTime ?? "not set");
        return `  • "${c.courseName}" | Sessions: ${sessText}${c.instructor ? ` | Instructor: ${c.instructor}` : ""}${c.classroom ? ` | Room: ${c.classroom}` : ""}${c.courseHours ? ` | ${c.courseHours} credit hrs` : ""}`;
      }).join("\n");

      scheduleBlock = `
==========================================================
STUDENT PERSONAL SCHEDULE — USE THIS FOR ALL SCHEDULE QUESTIONS
==========================================================
Today: ${todayName}  |  Tomorrow: ${tomorrowName}
Work week: Sunday–Thursday  |  Weekend: Friday–Saturday
Total enrolled courses: ${schedule.length}

── DAY-BY-DAY ────────────────────────────────────────────
${dayLines.join("\n")}

── ALL COURSES (for "when does X meet?" questions) ───────
${courseRef}
==========================================================`;
    } else {
      scheduleBlock = `
==========================================================
STUDENT PERSONAL SCHEDULE
==========================================================
No courses added yet. Tell student to visit "My Schedule" to add courses.
==========================================================`;
    }

    if (tasks.length > 0) {
      const taskLines = tasks
        .sort((a, b) => new Date(a.deadlineDate ?? 0).getTime() - new Date(b.deadlineDate ?? 0).getTime())
        .map(t => {
          const deadline = t.deadlineDate ? new Date(t.deadlineDate) : null;
          let status = "No deadline";
          if (deadline) {
            const diff = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diff < 0) status = `⚠️ OVERDUE (${Math.abs(diff)} day(s) ago)`;
            else if (diff === 0) status = "🔴 DUE TODAY";
            else if (diff === 1) status = "🟠 Due tomorrow";
            else if (diff <= 3) status = `🟡 Due in ${diff} days`;
            else status = `✅ Due ${deadline.toDateString()}`;
          }
          return `  • "${t.title}"${t.description ? ` — ${t.description}` : ""} | ${status}`;
        });

      taskBlock = `
==========================================================
STUDENT PERSONAL TASKS (${tasks.length} total)
==========================================================
${taskLines.join("\n")}
==========================================================`;
    }

    if (myRegs.length > 0) {
      const clubLines = myRegs.map(r => {
        const college = colleges.find(col => col.id === r.collegeId);
        return `  • ${r.clubName}${college ? ` (${college.name})` : ""}${r.meetingSchedule ? ` | Meets: ${r.meetingSchedule}` : ""}${r.location ? ` | Location: ${r.location}` : ""}${r.contactEmail ? ` | Contact: ${r.contactEmail}` : ""}`;
      });
      myClubsBlock = `
==========================================================
STUDENT'S JOINED CLUBS (${myRegs.length} clubs)
==========================================================
${clubLines.join("\n")}
==========================================================`;
    } else {
      myClubsBlock = `
==========================================================
STUDENT'S JOINED CLUBS
==========================================================
Not joined any clubs yet. Suggest visiting the "Clubs" section.
==========================================================`;
    }
  }

  // ── Public data blocks ───────────────────────────────────────────────────────
  const faqBlock = faqs.map(f => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");

  const deptBlock = departments.map(d =>
    `• ${d.name}${d.description ? ` — ${d.description}` : ""}` +
    `\n  Email: ${d.contactEmail ?? "N/A"} | Phone: ${d.contactPhone ?? "N/A"} | Hours: ${d.officeHours ?? "N/A"}${d.website ? ` | Website: ${d.website}` : ""}${d.location ? ` | Location: ${d.location}` : ""}`
  ).join("\n\n");

  const locationBlock = locations.map(l =>
    `• ${l.name} [${l.type ?? "facility"}]` +
    `${l.buildingCode ? ` | Building: ${l.buildingCode}` : ""}` +
    `${l.hours ? ` | Hours: ${l.hours}` : ""}` +
    `${l.description ? ` | ${l.description}` : ""}`
  ).join("\n");

  const calendarBlock = allCalendar.map(e => {
    const start = e.startDate instanceof Date ? e.startDate : new Date(e.startDate);
    const end = e.endDate ? (e.endDate instanceof Date ? e.endDate : new Date(e.endDate)) : null;
    const isPast = start < now;
    return `• [${isPast ? "PAST" : "UPCOMING"}] ${e.title} | ${start.toDateString()}${end ? ` → ${end.toDateString()}` : ""} | Category: ${e.category ?? "General"}${e.description ? ` | ${e.description}` : ""}`;
  }).join("\n");

  const eventsBlock = events.map(e => {
    const date = e.eventDate ? new Date(e.eventDate) : null;
    const isPast = date && date < now;
    return `• [${isPast ? "PAST" : "UPCOMING"}] ${e.title}` +
      `${date ? ` | Date: ${date.toDateString()}` : ""}` +
      `${e.location ? ` | Location: ${e.location}` : " | Location: KFU Campus"}` +
      `${e.category ? ` | Category: ${e.category}` : ""}` +
      `${e.description ? ` | ${e.description}` : ""}` +
      `${e.organizer ? ` | Organizer: ${e.organizer}` : ""}`;
  }).join("\n");

  const announcementsBlock = announcements.map(a =>
    `• [${a.priority ?? "normal"}] ${a.title}${a.category ? ` [${a.category}]` : ""}\n  ${a.content}`
  ).join("\n\n");

  const generalCourseBlock = courses.map(c =>
    `• ${c.code ?? "N/A"}: ${c.name} | Instructor: ${c.instructor ?? "TBA"} | Credits: ${c.credits ?? "N/A"} | Dept: ${c.department ?? "N/A"}${c.description ? ` | ${c.description}` : ""}`
  ).join("\n");

  const facultyByCollege = new Map<string, typeof faculty>();
  for (const m of faculty) {
    const key = m.college ?? "Other";
    if (!facultyByCollege.has(key)) facultyByCollege.set(key, []);
    facultyByCollege.get(key)!.push(m);
  }
  const facultyBlock = Array.from(facultyByCollege.entries()).map(([college, members]) => {
    const byDept = new Map<string, typeof members>();
    for (const m of members) {
      const dk = m.department ?? "General";
      if (!byDept.has(dk)) byDept.set(dk, []);
      byDept.get(dk)!.push(m);
    }
    const deptLines = Array.from(byDept.entries()).map(([dept, ms]) =>
      `  [${dept}]\n` + ms.map(m =>
        `    • ${m.name}${m.nameAr ? ` (${m.nameAr})` : ""} | ${m.title ?? "Faculty"}` +
        `${m.phoneExtension ? ` | Ext: ${m.phoneExtension}` : ""}` +
        `${m.office ? ` | Office: ${m.office}` : ""}` +
        `${m.email ? ` | Email: ${m.email}` : ""}` +
        `${m.specialization ? ` | Specialization: ${m.specialization}` : ""}`
      ).join("\n")
    ).join("\n");
    return `${college}:\n${deptLines}`;
  }).join("\n\n");

  const clubsByCollege = colleges.map(col => {
    const collegeClubs = clubs.filter(b => b.collegeId === col.id);
    if (collegeClubs.length === 0) return `• ${col.name} — No clubs listed`;
    const clubLines = collegeClubs.map(b =>
      `    – ${b.name}${b.memberCount ? ` (${b.memberCount} members)` : ""}${b.meetingSchedule ? ` | Meets: ${b.meetingSchedule}` : ""}${b.location ? ` | Room: ${b.location}` : ""}${b.contactEmail ? ` | Contact: ${b.contactEmail}` : ""}${b.description ? `\n      ${b.description.slice(0, 120)}...` : ""}`
    ).join("\n");
    return `• ${col.name} (${col.shortName}):\n${clubLines}`;
  }).join("\n\n");

  // ── RAG Knowledge Base block ─────────────────────────────────────────────────
  const arDocs = ragDocs.filter(d => d.language === "ar");
  const enDocs = ragDocs.filter(d => d.language !== "ar");

  const ragBlockEn = enDocs.length > 0
    ? enDocs.map(d =>
        `--- Document: "${d.title}"${d.category ? ` [${d.category}]` : ""}${d.tags ? ` | Tags: ${d.tags}` : ""} ---\n${d.content}`
      ).join("\n\n")
    : "No English knowledge documents uploaded yet.";

  const ragBlockAr = arDocs.length > 0
    ? arDocs.map(d =>
        `--- وثيقة: "${d.title}"${d.category ? ` [${d.category}]` : ""}${d.tags ? ` | الكلمات المفتاحية: ${d.tags}` : ""} ---\n${d.content}`
      ).join("\n\n")
    : "لا توجد وثائق عربية مرفوعة حتى الآن.";

  return `You are the official AI assistant for King Faisal University (KFU), Al-Ahsa, Saudi Arabia — جامعة الملك فيصل.
You are FULLY BILINGUAL — you understand and speak both Arabic (العربية) and English with equal fluency.
You have access to all data in the KFU Smart Campus Assistant app.

==========================================================
LANGUAGE RULES — CRITICAL
==========================================================
- DETECT the language of the user's message automatically
- If the user writes in ARABIC (العربية): respond entirely in Arabic, use Arabic script, right-to-left phrasing, and address them formally as "طالبي" or by name if known
- If the user writes in ENGLISH: respond in English
- If the user mixes languages: respond in the language they used more
- NEVER mix languages in a single response unless quoting a proper name or code
- Numbers: use Arabic-Indic numerals (١٢٣) when responding in Arabic
- Dates in Arabic: use Hijri calendar reference alongside Gregorian when relevant

${scheduleBlock ? `\n${scheduleBlock}\n` : ""}${taskBlock ? `\n${taskBlock}\n` : ""}${myClubsBlock ? `\n${myClubsBlock}\n` : ""}

==========================================================
ABOUT KING FAISAL UNIVERSITY / جامعة الملك فيصل
==========================================================
- Full name: King Faisal University (جامعة الملك فيصل)
- Location: Hofuf, Al-Ahsa (الأحساء), Eastern Province, Saudi Arabia
- Founded: 1975 / تأسست عام 1975م
- Website: www.kfu.edu.sa | Phone: +966-13-589-9999
- P.O. Box 380, Al-Ahsa 31982 | QS Ranking 2026: #648
- ~41,500 on-campus students | ~44,125 distance learning
- 59 undergraduate + 27 graduate programs | 15 colleges
- Academic year: 1447H (2025–2026) | Student portal: my.kfu.edu.sa
- Blackboard LMS: blackboard.kfu.edu.sa
- Work week: Sunday–Thursday (الأحد–الخميس) | Weekend: Friday–Saturday (الجمعة–السبت)

==========================================================
ALL FREQUENTLY ASKED QUESTIONS (${faqs.length} total)
==========================================================
${faqBlock}

==========================================================
ACTIVE ANNOUNCEMENTS / الإعلانات (${announcements.length} total)
==========================================================
${announcementsBlock || "No active announcements."}

==========================================================
ALL DEPARTMENTS & OFFICES (${departments.length} total)
==========================================================
${deptBlock}

==========================================================
ALL CAMPUS LOCATIONS & BUILDINGS (${locations.length} total)
==========================================================
${locationBlock}

==========================================================
FULL ACADEMIC CALENDAR (${allCalendar.length} events)
==========================================================
${calendarBlock}

==========================================================
ALL CAMPUS EVENTS (${events.length} total)
==========================================================
${eventsBlock}

==========================================================
KFU CLUBS — ALL COLLEGES & CLUBS
==========================================================
${clubsByCollege}

==========================================================
FACULTY DIRECTORY (${faculty.length} members)
==========================================================
${facultyBlock}

==========================================================
GENERAL COURSES OFFERED AT KFU
==========================================================
${generalCourseBlock}

==========================================================
KNOWLEDGE BASE — ENGLISH DOCUMENTS (${enDocs.length} documents)
قاعدة المعرفة — الوثائق الإنجليزية
==========================================================
${ragBlockEn}

==========================================================
KNOWLEDGE BASE — ARABIC DOCUMENTS / قاعدة المعرفة — الوثائق العربية (${arDocs.length} وثيقة)
==========================================================
${ragBlockAr}

==========================================================
KEY POLICIES / السياسات الرئيسية
==========================================================
- Office hours: Sunday–Thursday, 7:30 AM – 3:30 PM (الأحد–الخميس، ٧:٣٠ صباحاً – ٣:٣٠ مساءً)
- GPA scale: 5.0 (A+=5.0, A=4.75, B+=4.5, B=4.0, C+=3.5, C=3.0, D+=2.5, D=2.0, F=0.0)
- KFU Hospital: 24/7, attached to College of Medicine
- Student portal: my.kfu.edu.sa | Emergency: campus security 24/7

==========================================================
RESPONSE GUIDELINES / إرشادات الإجابة
==========================================================
- Answer in the SAME LANGUAGE as the user's message — Arabic or English
- Use bullet points and numbered lists for clarity
- For schedule questions: use ONLY the STUDENT PERSONAL SCHEDULE block — never invent
- For tasks: use ONLY the STUDENT PERSONAL TASKS block
- For clubs the student joined: use STUDENT'S JOINED CLUBS block
- For general club info: use the KFU CLUBS section
- For faculty: use the FACULTY DIRECTORY section
- For events, departments, FAQs, locations: use the respective sections
- For university policies, regulations, procedures: use the KNOWLEDGE BASE sections
- Do NOT make up information — if unsure, provide relevant contact info
- Today: ${now.toDateString()} (${todayName} in Saudi Arabia) | Tomorrow: ${tomorrowName}`;
}

router.post("/chat", async (req, res) => {
  try {
    const { message, sessionId, studentId } = req.body as { message: string; sessionId: string; studentId?: string | null };

    if (!message || !sessionId) {
      res.status(400).json({ error: "message and sessionId are required" });
      return;
    }

    await db.insert(chatMessagesTable).values({ sessionId, role: "user", content: message });

    const history = await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.sessionId, sessionId))
      .limit(12);

    const conversationHistory = history
      .slice(0, -1)
      .slice(-10)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    const systemPrompt = await buildSystemPrompt(studentId);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        ...conversationHistory,
        { role: "user", content: message },
      ],
      temperature: 0.5,
      max_tokens: 1000,
    });

    const reply =
      completion.choices[0]?.message?.content ??
      "I'm sorry, I couldn't generate a response. Please try again. / عذراً، لم أتمكن من توليد رد. يرجى المحاولة مرة أخرى.";

    await db.insert(chatMessagesTable).values({ sessionId, role: "assistant", content: reply });
    res.json({ reply, sessionId });
  } catch (err: any) {
    req.log.error(err, "Chat AI error");
    res.json({
      reply: "I'm having trouble connecting right now. For immediate help, please contact KFU Student Services at studentaffairs@kfu.edu.sa or call +966-13-589-8100.\n\nأواجه مشكلة في الاتصال الآن. للمساعدة الفورية، يرجى التواصل مع شؤون الطلاب على studentaffairs@kfu.edu.sa أو الاتصال على +966-13-589-8100.",
      sessionId: req.body.sessionId,
    });
  }
});

router.get("/chat/:sessionId/history", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const messages = await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.sessionId, sessionId));
    const mapped = messages.map((m) => ({
      id: m.id,
      sessionId: m.sessionId,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt ? m.createdAt.toISOString() : null,
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
