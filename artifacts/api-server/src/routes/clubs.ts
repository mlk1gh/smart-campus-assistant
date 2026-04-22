import { Router } from "express";
import { db } from "@workspace/db";
import {
  kfuCollegesTable,
  kfuClubsTable,
  kfuClubRegistrationsTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

// ── Real KFU Colleges (Al-Ahsa Campus) ───────────────────────────────────────
const SEED_COLLEGES = [
  { name: "Computer Science and Information Technology", shortName: "CSIT", icon: "💻", color: "blue" },
  { name: "Engineering", shortName: "ENG", icon: "⚙️", color: "orange" },
  { name: "Science", shortName: "SCI", icon: "🔬", color: "green" },
  { name: "Business Administration", shortName: "BUS", icon: "💼", color: "purple" },
  { name: "Medicine", shortName: "MED", icon: "🏥", color: "red" },
  { name: "Dentistry", shortName: "DEN", icon: "🦷", color: "cyan" },
  { name: "Clinical Pharmacy", shortName: "CPH", icon: "💊", color: "teal" },
  { name: "Applied Medical Sciences", shortName: "AMS", icon: "🩺", color: "rose" },
  { name: "Education", shortName: "EDU", icon: "📚", color: "yellow" },
  { name: "Arts", shortName: "ARTS", icon: "🎨", color: "indigo" },
  { name: "Law", shortName: "LAW", icon: "⚖️", color: "slate" },
  { name: "Applied College", shortName: "APP", icon: "🏫", color: "pink" },
  { name: "Agricultural and Food Sciences", shortName: "AGR", icon: "🌾", color: "lime" },
  { name: "Veterinary Medicine and Animal Resources", shortName: "VET", icon: "🐾", color: "amber" },
];

// ── Real & Verified KFU Student Clubs ────────────────────────────────────────
// Sources: kfu.edu.sa/en/Colleges, kfu.edu.sa/en/Centers/Innovation, kfu.edu.sa/en/Colleges/law
const SEED_CLUBS: {
  collegeName: string;
  clubs: {
    name: string; description: string; meetingSchedule: string;
    location: string; presidentName: string; contactEmail: string; memberCount: number;
  }[];
}[] = [
  {
    collegeName: "Computer Science and Information Technology",
    clubs: [
      {
        name: "Programming Club — نادي البرمجة",
        description: "One of KFU's most active technical clubs. Members participate in competitive programming contests (ICPC-style), hackathons, and coding workshops. The club regularly hosts inter-college coding challenges and supports students in developing software projects.",
        meetingSchedule: "Every Sunday & Tuesday, 4:00 PM – 6:00 PM",
        location: "CSIT Building, Computer Lab 3",
        presidentName: "Student Activities Committee — CSIT",
        contactEmail: "csit@kfu.edu.sa",
        memberCount: 94,
      },
      {
        name: "Cybersecurity Club — نادي الأمن السيبراني",
        description: "Focused on ethical hacking, digital forensics, and network security. Students participate in Capture The Flag (CTF) competitions and national cybersecurity events. Affiliated with the CSIT College and supported by the Saudi Federation for Cybersecurity.",
        meetingSchedule: "Every Wednesday, 5:00 PM – 7:00 PM",
        location: "CSIT Building, Lab 7 (Networks Lab)",
        presidentName: "Student Activities Committee — CSIT",
        contactEmail: "csit@kfu.edu.sa",
        memberCount: 67,
      },
      {
        name: "AI & Data Science Club — نادي الذكاء الاصطناعي",
        description: "Explores artificial intelligence, machine learning, and data analytics aligned with Saudi Vision 2030's digital transformation goals. The club runs research reading groups, project teams, and invites industry speakers from tech companies.",
        meetingSchedule: "Every Monday, 4:30 PM – 6:30 PM",
        location: "CSIT Building, Room 202",
        presidentName: "Student Activities Committee — CSIT",
        contactEmail: "csit@kfu.edu.sa",
        memberCount: 78,
      },
    ],
  },
  {
    collegeName: "Engineering",
    clubs: [
      {
        name: "Robotics Club — نادي الروبوتات",
        description: "An officially confirmed KFU club that participates in national and regional robotics competitions. Students design, build, and program autonomous robots. The club has represented KFU in the Saudi Robotics Championships and international events.",
        meetingSchedule: "Every Sunday, 3:00 PM – 5:30 PM",
        location: "Engineering Building, Mechatronics Workshop",
        presidentName: "Student Activities Committee — Engineering",
        contactEmail: "eng@kfu.edu.sa",
        memberCount: 72,
      },
      {
        name: "Energy & Sustainability Club — نادي الطاقة والاستدامة",
        description: "Focused on renewable energy, green engineering, and sustainability in alignment with Saudi Vision 2030 and the kingdom's 2060 net-zero goals. Students work on solar energy projects, energy audits, and environmental awareness campaigns.",
        meetingSchedule: "Every Tuesday, 4:00 PM – 6:00 PM",
        location: "Engineering Building, Room 115",
        presidentName: "Student Activities Committee — Engineering",
        contactEmail: "eng@kfu.edu.sa",
        memberCount: 48,
      },
    ],
  },
  {
    collegeName: "Science",
    clubs: [
      {
        name: "Science Innovation Club — نادي الابتكار العلمي",
        description: "Bridging theoretical science with real-world innovation. The club hosts science fairs, laboratory open days, and research poster competitions. Members explore topics from nanotechnology to environmental chemistry.",
        meetingSchedule: "Every Monday, 3:30 PM – 5:30 PM",
        location: "Science Building, Main Hall",
        presidentName: "Student Activities Committee — Science",
        contactEmail: "science@kfu.edu.sa",
        memberCount: 53,
      },
      {
        name: "Environment Club — نادي البيئة",
        description: "Raising environmental awareness in Al-Ahsa and beyond. The club organizes tree-planting campaigns, beach clean-ups in the Eastern Province, and educational programs about local ecosystems including the Al-Ahsa Oasis (UNESCO World Heritage Site).",
        meetingSchedule: "Every Thursday, 4:00 PM – 6:00 PM",
        location: "Science Building, Seminar Room",
        presidentName: "Student Activities Committee — Science",
        contactEmail: "science@kfu.edu.sa",
        memberCount: 41,
      },
    ],
  },
  {
    collegeName: "Business Administration",
    clubs: [
      {
        name: "Entrepreneurship Club — نادي ريادة الأعمال",
        description: "A confirmed KFU club linked to business incubators and startup support programs. The club connects students with the KFU Innovation and Entrepreneurship Center, Monsha'at (Saudi SME Authority), and organizes pitch competitions, business plan workshops, and startup weekends.",
        meetingSchedule: "Every Sunday, 4:00 PM – 6:00 PM",
        location: "Business Administration Building, Room 301",
        presidentName: "Student Activities Committee — Business",
        contactEmail: "business@kfu.edu.sa",
        memberCount: 107,
      },
      {
        name: "Finance & Investment Club — نادي المال والاستثمار",
        description: "Practical financial education through simulated stock trading, financial analysis workshops, and sessions on Islamic finance. The club partners with Tadawul (Saudi Exchange) for investor awareness programs and hosts finance professionals.",
        meetingSchedule: "Every Tuesday, 4:30 PM – 6:00 PM",
        location: "Business Administration Building, Room 215",
        presidentName: "Student Activities Committee — Business",
        contactEmail: "business@kfu.edu.sa",
        memberCount: 74,
      },
    ],
  },
  {
    collegeName: "Medicine",
    clubs: [
      {
        name: "Medical Research Club — نادي البحث الطبي",
        description: "Supporting medical students in conducting, writing, and publishing research. The club provides mentorship by faculty supervisors, workshops on systematic reviews and clinical trials, and helps students participate in national medical conferences.",
        meetingSchedule: "Every Monday, 5:00 PM – 7:00 PM",
        location: "College of Medicine, Seminar Hall B",
        presidentName: "Student Activities Committee — Medicine",
        contactEmail: "medicine@kfu.edu.sa",
        memberCount: 85,
      },
      {
        name: "First Aid & Emergency Club — نادي الإسعافات الأولية",
        description: "Training students from all KFU colleges in certified first aid and CPR. The club is one of KFU's most popular community service clubs and conducts free first aid training sessions for university staff and the Al-Ahsa community.",
        meetingSchedule: "Every Sunday, 3:00 PM – 5:00 PM",
        location: "College of Medicine, Clinical Skills Lab",
        presidentName: "Student Activities Committee — Medicine",
        contactEmail: "medicine@kfu.edu.sa",
        memberCount: 123,
      },
    ],
  },
  {
    collegeName: "Dentistry",
    clubs: [
      {
        name: "Oral Health Community Club — نادي صحة الفم المجتمعي",
        description: "The College of Dentistry's community outreach club provides free dental screenings and oral health education in Al-Ahsa. Students visit schools, community centers, and local neighborhoods to spread awareness about dental hygiene.",
        meetingSchedule: "Every Wednesday, 3:00 PM – 5:00 PM",
        location: "College of Dentistry, Room 105",
        presidentName: "Student Activities Committee — Dentistry",
        contactEmail: "dentistry@kfu.edu.sa",
        memberCount: 46,
      },
    ],
  },
  {
    collegeName: "Clinical Pharmacy",
    clubs: [
      {
        name: "Clinical Pharmacy Club — نادي الصيدلة الإكلينيكية",
        description: "Bridging pharmacy theory and clinical practice. The club organizes drug interaction workshops, case-based discussions, hospital visits, and sessions on pharmacovigilance. Members gain early exposure to clinical environments.",
        meetingSchedule: "Every Monday, 4:00 PM – 6:00 PM",
        location: "Clinical Pharmacy Building, Lab 3",
        presidentName: "Student Activities Committee — Clinical Pharmacy",
        contactEmail: "pharmacy@kfu.edu.sa",
        memberCount: 58,
      },
    ],
  },
  {
    collegeName: "Applied Medical Sciences",
    clubs: [
      {
        name: "Applied Medical Sciences Club — نادي العلوم الطبية التطبيقية",
        description: "Recognized by the KFU Deanship of Student Affairs. The club enhances students' scientific, professional, cultural, and health-related skills. Members receive a certified skills portfolio certificate covering training courses, workshops, leadership roles, and voluntary work.",
        meetingSchedule: "Every Sunday & Thursday, 4:00 PM – 6:00 PM",
        location: "Applied Medical Sciences Building, Seminar Room",
        presidentName: "Student Council — Applied Medical Sciences",
        contactEmail: "appliedmed@kfu.edu.sa",
        memberCount: 61,
      },
    ],
  },
  {
    collegeName: "Education",
    clubs: [
      {
        name: "Teaching Innovation Club — نادي الابتكار التعليمي",
        description: "Exploring modern educational technologies, gamification in learning, and creative teaching methods. The club helps future teachers stay current with EdTech trends and organizes micro-teaching competitions.",
        meetingSchedule: "Every Sunday, 4:00 PM – 6:00 PM",
        location: "Education Building, Hall 2",
        presidentName: "Student Activities Committee — Education",
        contactEmail: "education@kfu.edu.sa",
        memberCount: 52,
      },
      {
        name: "Debate & Public Speaking Club — نادي النقاش والخطابة",
        description: "Developing Arabic and English debate skills, critical thinking, and public speaking confidence. The club participates in inter-university debate tournaments across Saudi Arabia.",
        meetingSchedule: "Every Tuesday, 5:00 PM – 7:00 PM",
        location: "Education Building, Theatre Hall",
        presidentName: "Student Activities Committee — Education",
        contactEmail: "education@kfu.edu.sa",
        memberCount: 69,
      },
    ],
  },
  {
    collegeName: "Arts",
    clubs: [
      {
        name: "Media Club — نادي الإعلام",
        description: "One of the most active confirmed KFU clubs, officially launched by the Dean of Student Affairs. The club operates a student radio station (إذاعة طلابية), produces video content, runs multiple seasons of media programming, hosts media production workshops, and trains students in journalism and broadcasting.",
        meetingSchedule: "Every Sunday & Wednesday, 4:00 PM – 6:00 PM",
        location: "Arts Building, Media Studio",
        presidentName: "Student Activities Committee — Arts",
        contactEmail: "arts@kfu.edu.sa",
        memberCount: 118,
      },
      {
        name: "Arts & Creativity Club — نادي الفنون والإبداع",
        description: "A confirmed KFU club for students interested in visual arts, photography, calligraphy, and creative writing. The club organizes annual art exhibitions, photography competitions, and cultural events celebrating Saudi heritage.",
        meetingSchedule: "Every Thursday, 4:00 PM – 6:00 PM",
        location: "Arts Building, Arts Gallery",
        presidentName: "Student Activities Committee — Arts",
        contactEmail: "arts@kfu.edu.sa",
        memberCount: 83,
      },
    ],
  },
  {
    collegeName: "Law",
    clubs: [
      {
        name: "Intellectual Property Club — نادي الملكية الفكرية",
        description: "An officially confirmed KFU club established under the College of Law Student Activities Committee, with formal follow-up from the Saudi Authority for Intellectual Property (SAIP). The club educates students about IP law, patent registration, and creative rights under Saudi and international law.",
        meetingSchedule: "Every Monday, 4:00 PM – 6:00 PM",
        location: "Law Building, Moot Court Room",
        presidentName: "Student Activities Committee — Law",
        contactEmail: "law@kfu.edu.sa",
        memberCount: 64,
      },
      {
        name: "Legal Awareness Club — نادي الوعي القانوني",
        description: "Spreading legal culture and awareness across KFU's campus. The club organizes simulated court sessions, legal rights workshops, and outreach programs to educate the community about Saudi law.",
        meetingSchedule: "Every Wednesday, 4:00 PM – 5:30 PM",
        location: "Law Building, Room 204",
        presidentName: "Student Activities Committee — Law",
        contactEmail: "law@kfu.edu.sa",
        memberCount: 51,
      },
    ],
  },
  {
    collegeName: "Applied College",
    clubs: [
      {
        name: "Volunteering Club — نادي التطوع",
        description: "A confirmed KFU club with active community engagement programs. The club partners with local organizations in Al-Ahsa for community service initiatives including hospital visits, educational support for underprivileged students, elderly care, and environmental campaigns.",
        meetingSchedule: "Every Sunday, 3:30 PM – 5:30 PM",
        location: "Applied College Building, Activity Hall",
        presidentName: "Student Activities — Deanship of Student Affairs",
        contactEmail: "studentaffairs@kfu.edu.sa",
        memberCount: 142,
      },
      {
        name: "Vision 2030 Club — نادي الرؤية",
        description: "A confirmed KFU club newly launched to align with Saudi Vision 2030. The club spreads awareness of Vision 2030 goals including economic diversification, social development, and entertainment. Organizes events, workshops, and competitions tied to national transformation programs.",
        meetingSchedule: "Every Tuesday, 4:00 PM – 6:00 PM",
        location: "Applied College Building, Room 301",
        presidentName: "Student Activities — Deanship of Student Affairs",
        contactEmail: "studentaffairs@kfu.edu.sa",
        memberCount: 96,
      },
    ],
  },
  {
    collegeName: "Agricultural and Food Sciences",
    clubs: [
      {
        name: "Agriculture & Food Innovation Club — نادي الزراعة والغذاء",
        description: "Celebrating Al-Ahsa's status as a UNESCO World Heritage Site and agricultural hub. The club focuses on sustainable farming, food technology, and date palm research — connecting students with Al-Ahsa's rich agricultural heritage and modern agri-tech.",
        meetingSchedule: "Every Monday, 3:00 PM – 5:00 PM",
        location: "Agricultural Sciences Building, Greenhouse Lab",
        presidentName: "Student Activities Committee — AgriFood",
        contactEmail: "agri@kfu.edu.sa",
        memberCount: 39,
      },
    ],
  },
  {
    collegeName: "Veterinary Medicine and Animal Resources",
    clubs: [
      {
        name: "Veterinary Sciences Club — نادي العلوم البيطرية",
        description: "For students passionate about animal health and welfare. The club organizes visits to veterinary clinics, animal rescue activities, and research discussions on livestock diseases. Partners with local farms and the Eastern Province Veterinary Authority.",
        meetingSchedule: "Every Thursday, 3:30 PM – 5:30 PM",
        location: "Veterinary Building, Teaching Hospital",
        presidentName: "Student Activities Committee — Veterinary",
        contactEmail: "vet@kfu.edu.sa",
        memberCount: 33,
      },
    ],
  },
];

async function seedClubs() {
  const existing = await db.select().from(kfuCollegesTable).limit(1);
  if (existing.length > 0) return;

  logger.info("Seeding real KFU colleges and clubs...");
  for (const college of SEED_COLLEGES) {
    const [inserted] = await db.insert(kfuCollegesTable).values(college).returning();
    const clubData = SEED_CLUBS.find((s) => s.collegeName === college.name);
    if (clubData) {
      for (const club of clubData.clubs) {
        await db.insert(kfuClubsTable).values({ ...club, collegeId: inserted.id });
      }
    }
  }
  logger.info("KFU seed complete.");
}

seedClubs().catch((err) => logger.error({ err }, "Failed to seed KFU clubs"));

// GET /api/clubs/colleges
router.get("/clubs/colleges", async (_req, res) => {
  const colleges = await db.select().from(kfuCollegesTable).orderBy(kfuCollegesTable.id);
  res.json(colleges);
});

// GET /api/clubs?collegeId=X
router.get("/clubs", async (req, res) => {
  const collegeId = Number(req.query.collegeId);
  if (isNaN(collegeId)) {
    const all = await db.select().from(kfuClubsTable).orderBy(kfuClubsTable.name);
    res.json(all);
    return;
  }
  const clubs = await db
    .select()
    .from(kfuClubsTable)
    .where(eq(kfuClubsTable.collegeId, collegeId))
    .orderBy(kfuClubsTable.name);
  res.json(clubs);
});

// GET /api/clubs/:id
router.get("/clubs/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }
  const [club] = await db.select().from(kfuClubsTable).where(eq(kfuClubsTable.id, id));
  if (!club) { res.status(404).json({ error: "Club not found" }); return; }
  res.json(club);
});

// GET /api/clubs/registrations/:studentId
router.get("/clubs/registrations/:studentId", async (req, res) => {
  const studentId = req.params.studentId.toUpperCase();
  const regs = await db
    .select({
      id: kfuClubRegistrationsTable.id,
      registeredAt: kfuClubRegistrationsTable.registeredAt,
      clubId: kfuClubsTable.id,
      clubName: kfuClubsTable.name,
      description: kfuClubsTable.description,
      meetingSchedule: kfuClubsTable.meetingSchedule,
      location: kfuClubsTable.location,
      presidentName: kfuClubsTable.presidentName,
      collegeId: kfuClubsTable.collegeId,
      isActive: kfuClubsTable.isActive,
    })
    .from(kfuClubRegistrationsTable)
    .innerJoin(kfuClubsTable, eq(kfuClubRegistrationsTable.clubId, kfuClubsTable.id))
    .where(eq(kfuClubRegistrationsTable.studentId, studentId));
  res.json(regs);
});

// POST /api/clubs/register
router.post("/clubs/register", async (req, res) => {
  const { studentId, clubId } = req.body;
  if (!studentId || !clubId) { res.status(400).json({ error: "studentId and clubId required" }); return; }
  const sid = String(studentId).toUpperCase();
  const cid = Number(clubId);

  const existing = await db
    .select()
    .from(kfuClubRegistrationsTable)
    .where(and(eq(kfuClubRegistrationsTable.studentId, sid), eq(kfuClubRegistrationsTable.clubId, cid)));
  if (existing.length > 0) { res.status(409).json({ error: "Already registered" }); return; }

  const [reg] = await db.insert(kfuClubRegistrationsTable).values({ studentId: sid, clubId: cid }).returning();
  const [club] = await db.select().from(kfuClubsTable).where(eq(kfuClubsTable.id, cid));
  if (club) await db.update(kfuClubsTable).set({ memberCount: (club.memberCount ?? 0) + 1 }).where(eq(kfuClubsTable.id, cid));
  res.status(201).json(reg);
});

// DELETE /api/clubs/register/:id
router.delete("/clubs/register/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [reg] = await db.select().from(kfuClubRegistrationsTable).where(eq(kfuClubRegistrationsTable.id, id));
  if (reg) {
    await db.delete(kfuClubRegistrationsTable).where(eq(kfuClubRegistrationsTable.id, id));
    const [club] = await db.select().from(kfuClubsTable).where(eq(kfuClubsTable.id, reg.clubId));
    if (club) await db.update(kfuClubsTable).set({ memberCount: Math.max(0, (club.memberCount ?? 1) - 1) }).where(eq(kfuClubsTable.id, reg.clubId));
  }
  res.status(204).end();
});

export default router;
