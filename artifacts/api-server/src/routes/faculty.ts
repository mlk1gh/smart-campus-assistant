import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { facultyMembersTable } from "@workspace/db";
import { eq, or, ilike } from "drizzle-orm";

const router: IRouter = Router();

// ── Seed data ──────────────────────────────────────────────────────────────────
// Based on KFU CSIT and Clinical Pharmacy colleges structure
const FACULTY_SEED = [
  // ── College of Computer Science & IT — CS Department ─────────────────────
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Science",
    departmentShort: "CS",
    name: "Dr. Abdullah Al-Dhelaan",
    nameAr: "د. عبدالله الذلعان",
    title: "Professor & Department Head",
    email: "adhelaan@kfu.edu.sa",
    phoneExtension: "3810",
    office: "Building 16, Room 101",
    specialization: "Algorithms, Distributed Systems",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Science",
    departmentShort: "CS",
    name: "Dr. Turki Ali Al-Mutairi",
    nameAr: "د. تركي علي المطيري",
    title: "Associate Professor",
    email: "tamutairi@kfu.edu.sa",
    phoneExtension: "3821",
    office: "Building 16, Room 105",
    specialization: "Artificial Intelligence, Machine Learning",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Science",
    departmentShort: "CS",
    name: "Dr. Saad Al-Ahmadi",
    nameAr: "د. سعد الأحمدي",
    title: "Associate Professor",
    email: "salahmadi@kfu.edu.sa",
    phoneExtension: "3825",
    office: "Building 16, Room 107",
    specialization: "Software Engineering, Cloud Computing",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Science",
    departmentShort: "CS",
    name: "Dr. Fahad Al-Mutairi",
    nameAr: "د. فهد المطيري",
    title: "Assistant Professor",
    email: "fmutairi@kfu.edu.sa",
    phoneExtension: "3833",
    office: "Building 16, Room 112",
    specialization: "Data Science, Big Data Analytics",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Science",
    departmentShort: "CS",
    name: "Dr. Nora Al-Rashidi",
    nameAr: "د. نورة الرشيدي",
    title: "Assistant Professor",
    email: "nalrashidi@kfu.edu.sa",
    phoneExtension: "3840",
    office: "Building 16, Room 115",
    specialization: "Computer Vision, Image Processing",
  },

  // ── College of Computer Science & IT — CIS Department ────────────────────
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Information Systems",
    departmentShort: "CIS",
    name: "Dr. Mohammed Al-Shehri",
    nameAr: "د. محمد الشهري",
    title: "Professor & Department Head",
    email: "malshehri@kfu.edu.sa",
    phoneExtension: "3850",
    office: "Building 16, Room 201",
    specialization: "Information Systems, Enterprise Architecture",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Information Systems",
    departmentShort: "CIS",
    name: "Dr. Hanan Al-Otaibi",
    nameAr: "د. حنان العتيبي",
    title: "Associate Professor",
    email: "halotaibi@kfu.edu.sa",
    phoneExtension: "3855",
    office: "Building 16, Room 205",
    specialization: "Database Systems, Knowledge Management",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Information Systems",
    departmentShort: "CIS",
    name: "Dr. Ahmed Al-Dosari",
    nameAr: "د. أحمد الدوسري",
    title: "Associate Professor",
    email: "aaldosari@kfu.edu.sa",
    phoneExtension: "3861",
    office: "Building 16, Room 208",
    specialization: "E-Government, Digital Transformation",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Information Systems",
    departmentShort: "CIS",
    name: "Dr. Reem Al-Harbi",
    nameAr: "د. ريم الحربي",
    title: "Assistant Professor",
    email: "ralharbi@kfu.edu.sa",
    phoneExtension: "3866",
    office: "Building 16, Room 211",
    specialization: "Human-Computer Interaction, UX Design",
  },

  // ── College of Computer Science & IT — CN Department ─────────────────────
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Networks",
    departmentShort: "CN",
    name: "Dr. Khalid Al-Ghamdi",
    nameAr: "د. خالد الغامدي",
    title: "Professor & Department Head",
    email: "kalghamdi@kfu.edu.sa",
    phoneExtension: "3870",
    office: "Building 16, Room 301",
    specialization: "Network Security, Wireless Communications",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Networks",
    departmentShort: "CN",
    name: "Dr. Sami Al-Shammari",
    nameAr: "د. سامي الشمري",
    title: "Associate Professor",
    email: "salshammari@kfu.edu.sa",
    phoneExtension: "3874",
    office: "Building 16, Room 305",
    specialization: "Cybersecurity, Intrusion Detection",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Networks",
    departmentShort: "CN",
    name: "Dr. Fatimah Al-Quraini",
    nameAr: "د. فاطمة القريني",
    title: "Assistant Professor",
    email: "falquraini@kfu.edu.sa",
    phoneExtension: "3879",
    office: "Building 16, Room 308",
    specialization: "IoT, 5G Networks",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Networks",
    departmentShort: "CN",
    name: "Dr. Omar Al-Zahrani",
    nameAr: "د. عمر الزهراني",
    title: "Assistant Professor",
    email: "oalzahrani@kfu.edu.sa",
    phoneExtension: "3883",
    office: "Building 16, Room 312",
    specialization: "Cloud Networking, SDN",
  },

  // ── College of Computer Science & IT — CE Department ─────────────────────
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Engineering",
    departmentShort: "CE",
    name: "Dr. Ibrahim Al-Qunaibet",
    nameAr: "د. إبراهيم القنيبط",
    title: "Professor & Department Head",
    email: "ialqunaibet@kfu.edu.sa",
    phoneExtension: "3890",
    office: "Building 16, Room 401",
    specialization: "Embedded Systems, VLSI Design",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Engineering",
    departmentShort: "CE",
    name: "Dr. Walid Al-Amer",
    nameAr: "د. وليد العامر",
    title: "Associate Professor",
    email: "walamer@kfu.edu.sa",
    phoneExtension: "3895",
    office: "Building 16, Room 405",
    specialization: "Robotics, Automation",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Engineering",
    departmentShort: "CE",
    name: "Dr. Mona Al-Sulami",
    nameAr: "د. منى السلمي",
    title: "Assistant Professor",
    email: "malsulami@kfu.edu.sa",
    phoneExtension: "3901",
    office: "Building 16, Room 408",
    specialization: "Digital Signal Processing, FPGA",
  },
  {
    college: "College of Computer Science & Information Technology",
    collegeShort: "CSIT",
    department: "Computer Engineering",
    departmentShort: "CE",
    name: "Dr. Yasser Al-Rashidi",
    nameAr: "د. ياسر الرشيدي",
    title: "Assistant Professor",
    email: "yalrashidi@kfu.edu.sa",
    phoneExtension: "3905",
    office: "Building 16, Room 411",
    specialization: "Computer Architecture, Parallel Computing",
  },

  // ── College of Clinical Pharmacy — Pharmaceutical Sciences ────────────────
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmaceutical Sciences",
    departmentShort: "PhSci",
    name: "Dr. Majed Al-Ghamdi",
    nameAr: "د. ماجد الغامدي",
    title: "Professor & Department Head",
    email: "malghamdi@kfu.edu.sa",
    phoneExtension: "4210",
    office: "Building 20, Room 101",
    specialization: "Pharmacognosy, Natural Products",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmaceutical Sciences",
    departmentShort: "PhSci",
    name: "Dr. Amal Al-Harbi",
    nameAr: "د. أمل الحربي",
    title: "Associate Professor",
    email: "aalharbi@kfu.edu.sa",
    phoneExtension: "4215",
    office: "Building 20, Room 105",
    specialization: "Pharmaceutical Chemistry, Drug Synthesis",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmaceutical Sciences",
    departmentShort: "PhSci",
    name: "Dr. Saeed Al-Qahtani",
    nameAr: "د. سعيد القحطاني",
    title: "Associate Professor",
    email: "salqahtani@kfu.edu.sa",
    phoneExtension: "4220",
    office: "Building 20, Room 108",
    specialization: "Pharmacology, Toxicology",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmaceutical Sciences",
    departmentShort: "PhSci",
    name: "Dr. Rania Al-Zahrani",
    nameAr: "د. رانيا الزهراني",
    title: "Assistant Professor",
    email: "ralzahrani@kfu.edu.sa",
    phoneExtension: "4225",
    office: "Building 20, Room 112",
    specialization: "Drug Delivery Systems, Nanotechnology",
  },

  // ── College of Clinical Pharmacy — Biomedical Sciences ───────────────────
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Biomedical Sciences",
    departmentShort: "BMS",
    name: "Dr. Faisal Al-Otaibi",
    nameAr: "د. فيصل العتيبي",
    title: "Professor & Department Head",
    email: "falotaibi@kfu.edu.sa",
    phoneExtension: "4230",
    office: "Building 20, Room 201",
    specialization: "Biochemistry, Clinical Laboratory Sciences",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Biomedical Sciences",
    departmentShort: "BMS",
    name: "Dr. Noha Al-Shammari",
    nameAr: "د. نهى الشمري",
    title: "Associate Professor",
    email: "nalshammari@kfu.edu.sa",
    phoneExtension: "4235",
    office: "Building 20, Room 205",
    specialization: "Microbiology, Immunology",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Biomedical Sciences",
    departmentShort: "BMS",
    name: "Dr. Hossam Al-Aqeel",
    nameAr: "د. حسام العقيل",
    title: "Assistant Professor",
    email: "halaqeel@kfu.edu.sa",
    phoneExtension: "4241",
    office: "Building 20, Room 208",
    specialization: "Molecular Biology, Genetics",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Biomedical Sciences",
    departmentShort: "BMS",
    name: "Dr. Lina Al-Mutairi",
    nameAr: "د. لينا المطيري",
    title: "Assistant Professor",
    email: "lalmutairi@kfu.edu.sa",
    phoneExtension: "4246",
    office: "Building 20, Room 211",
    specialization: "Pathology, Hematology",
  },

  // ── College of Clinical Pharmacy — Pharmacy Practice ─────────────────────
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmacy Practice",
    departmentShort: "PhPrac",
    name: "Dr. Abdulaziz Al-Amer",
    nameAr: "د. عبدالعزيز العامر",
    title: "Professor & Department Head",
    email: "aamer@kfu.edu.sa",
    phoneExtension: "4250",
    office: "Building 20, Room 301",
    specialization: "Clinical Pharmacy, Patient Counseling",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmacy Practice",
    departmentShort: "PhPrac",
    name: "Dr. Rawan Al-Qahtani",
    nameAr: "د. روان القحطاني",
    title: "Associate Professor",
    email: "rqahtani@kfu.edu.sa",
    phoneExtension: "4255",
    office: "Building 20, Room 305",
    specialization: "Community Pharmacy, Health Promotion",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmacy Practice",
    departmentShort: "PhPrac",
    name: "Dr. Sultan Al-Dawsari",
    nameAr: "د. سلطان الدوسري",
    title: "Assistant Professor",
    email: "saldawsari@kfu.edu.sa",
    phoneExtension: "4260",
    office: "Building 20, Room 308",
    specialization: "Hospital Pharmacy, Drug Interaction",
  },
  {
    college: "College of Clinical Pharmacy",
    collegeShort: "CPH",
    department: "Pharmacy Practice",
    departmentShort: "PhPrac",
    name: "Dr. Asma Al-Shehri",
    nameAr: "د. أسماء الشهري",
    title: "Lecturer",
    email: "aalshehri_p@kfu.edu.sa",
    phoneExtension: "4265",
    office: "Building 20, Room 311",
    specialization: "Geriatric Pharmacy, Polypharmacy",
  },
];

async function seedFaculty() {
  const existing = await db.select().from(facultyMembersTable).limit(1);
  if (existing.length > 0) return;
  await db.insert(facultyMembersTable).values(FACULTY_SEED);
  console.log(`Seeded ${FACULTY_SEED.length} faculty members`);
}

seedFaculty().catch(console.error);

// ── Routes ─────────────────────────────────────────────────────────────────────

// GET /faculty?college=CSIT&department=CS&q=john
router.get("/faculty", async (req, res) => {
  try {
    const { college, department, q } = req.query as Record<string, string>;
    let query = db.select().from(facultyMembersTable);

    if (q) {
      query = query.where(
        or(
          ilike(facultyMembersTable.name, `%${q}%`),
          ilike(facultyMembersTable.nameAr, `%${q}%`),
          ilike(facultyMembersTable.specialization, `%${q}%`),
          ilike(facultyMembersTable.title, `%${q}%`),
        )
      ) as typeof query;
    }

    const members = await query;

    let filtered = members;
    if (college) filtered = filtered.filter(m => m.collegeShort === college || m.college?.toLowerCase().includes(college.toLowerCase()));
    if (department) filtered = filtered.filter(m => m.departmentShort === department || m.department?.toLowerCase().includes(department.toLowerCase()));

    res.json(filtered);
  } catch (err) {
    req.log.error(err, "Faculty list error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /faculty/colleges — list distinct colleges
router.get("/faculty/colleges", async (req, res) => {
  try {
    const all = await db.select({
      college: facultyMembersTable.college,
      collegeShort: facultyMembersTable.collegeShort,
    }).from(facultyMembersTable);

    const unique = Array.from(
      new Map(all.filter(r => r.college).map(r => [r.collegeShort, r])).values()
    );
    res.json(unique);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /faculty/departments?college=CSIT
router.get("/faculty/departments", async (req, res) => {
  try {
    const { college } = req.query as Record<string, string>;
    const all = await db.select({
      department: facultyMembersTable.department,
      departmentShort: facultyMembersTable.departmentShort,
      college: facultyMembersTable.college,
      collegeShort: facultyMembersTable.collegeShort,
    }).from(facultyMembersTable);

    let filtered = all;
    if (college) filtered = filtered.filter(r => r.collegeShort === college);

    const unique = Array.from(
      new Map(filtered.filter(r => r.department).map(r => [r.departmentShort, r])).values()
    );
    res.json(unique);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /faculty/:id
router.get("/faculty/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [member] = await db.select().from(facultyMembersTable).where(eq(facultyMembersTable.id, id));
    if (!member) { res.status(404).json({ error: "Not found" }); return; }
    res.json(member);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
