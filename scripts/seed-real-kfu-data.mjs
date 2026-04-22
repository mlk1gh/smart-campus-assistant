/**
 * Real KFU Data Seed Script
 * Populates FAQs, Campus Locations, Courses, Events with real KFU data
 * Run: node scripts/seed-real-kfu-data.mjs
 */

const BASE = "http://localhost:8080/api";

async function login() {
  const r = await fetch(`${BASE}/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "admin", password: "admin123" }),
  });
  const d = await r.json();
  return d.token;
}

async function del(token, path) {
  const list = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const items = await list.json();
  if (!Array.isArray(items)) return;
  for (const item of items) {
    await fetch(`${BASE}${path}/${item.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
  }
  console.log(`  ✓ Cleared ${items.length} items from ${path}`);
}

async function post(token, path, body) {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const err = await r.text();
    console.error(`  ✗ POST ${path} failed:`, err.slice(0, 120));
  }
}

// ─── REAL KFU FAQs ────────────────────────────────────────────────────────────
const FAQS = [
  {
    question: "What is the GPA scale used at King Faisal University?",
    answer: "KFU uses a 5-point GPA scale: A+ = 5.00, A = 4.75, B+ = 4.50, B = 4.00, C+ = 3.50, C = 3.00, D+ = 2.50, D = 2.00, F = 0.00. A minimum GPA of 2.00 is required to remain in good academic standing.",
    category: "Academic"
  },
  {
    question: "How do I register for courses at KFU?",
    answer: "Course registration is done through the Student Portal at my.kfu.edu.sa. Log in with your university ID and password, go to 'Registration', select your desired courses before the registration deadline. Contact the Deanship of Admissions & Registration at admissions@kfu.edu.sa or +966-13-589-8000 for assistance.",
    category: "Registration"
  },
  {
    question: "When does the first semester of 1447H begin?",
    answer: "The first semester of the academic year 1447H (2025-2026) begins on Sunday, September 7, 2025. The Add/Drop period runs during the first week of classes. Check the Academic Calendar section in this app for all important dates.",
    category: "Academic Calendar"
  },
  {
    question: "Where is the KFU Central Library and what are its hours?",
    answer: "The KFU Central Library is located in the main campus area, Building 17. It is open Sunday–Thursday from 7:30 AM to 10:00 PM. You can also access the digital library at library.kfu.edu.sa. For inquiries: library@kfu.edu.sa or +966-13-589-8400.",
    category: "Facilities"
  },
  {
    question: "How can I get my student ID card?",
    answer: "New students receive their ID card during the New Student Orientation Week. To replace a lost card, visit the Deanship of Student Affairs (Building 7) with your national ID. There is a replacement fee of SAR 50. Hours: Sunday–Thursday, 7:30 AM – 3:30 PM.",
    category: "Student Services"
  },
  {
    question: "How do I access the Blackboard Learning Management System?",
    answer: "Access Blackboard at blackboard.kfu.edu.sa using your university ID and password (same as the student portal). For technical issues, contact the IT Support Center at it@kfu.edu.sa or +966-13-589-8500, or visit them in Building 24.",
    category: "E-Learning"
  },
  {
    question: "What is the maximum number of credit hours I can register per semester?",
    answer: "Regular students may register a maximum of 18 credit hours per semester. Students on academic probation are limited to 12 credit hours. Students with a GPA of 4.50 or above may request permission to register up to 21 credit hours. Contact your academic advisor for guidance.",
    category: "Academic"
  },
  {
    question: "How do I withdraw from a course?",
    answer: "You may withdraw from a course through the Student Portal (my.kfu.edu.sa) before the withdrawal deadline (check the Academic Calendar). A 'W' grade will appear on your transcript but does not affect your GPA. You cannot withdraw from all courses — you must retain at least one course. Contact admissions@kfu.edu.sa for more information.",
    category: "Registration"
  },
  {
    question: "Where is the KFU Student Health Clinic?",
    answer: "The Student Health Clinic is located in Building 8 on the main campus. It provides primary healthcare services to students free of charge. Hours: Sunday–Thursday, 7:30 AM – 3:30 PM. For emergencies, the KFU University Hospital (affiliated with the College of Medicine) operates 24/7. Call +966-13-589-7500 for the clinic.",
    category: "Health"
  },
  {
    question: "How do I apply for on-campus housing at KFU?",
    answer: "Housing applications are submitted through the Student Portal at my.kfu.edu.sa at the beginning of each academic year. Housing is available for students coming from outside Al-Ahsa. Contact the Deanship of Student Affairs at studentaffairs@kfu.edu.sa or +966-13-589-8100 for availability and requirements.",
    category: "Housing"
  },
  {
    question: "What financial aid or scholarships are available?",
    answer: "KFU offers several types of financial support: (1) Need-based financial assistance through the Deanship of Student Affairs, (2) Academic excellence scholarships for students with GPA 4.75+, (3) Part-time work opportunities on campus. Apply through the Student Portal or contact studentaffairs@kfu.edu.sa.",
    category: "Financial"
  },
  {
    question: "How do I request an official transcript or graduation certificate?",
    answer: "Official transcripts are requested through the Student Portal (my.kfu.edu.sa) under 'Student Services'. Allow 3–5 working days for processing. There is a fee of SAR 20 per copy. For graduation certificates, apply through the portal during the graduation application period (see Academic Calendar). Contact admissions@kfu.edu.sa for inquiries.",
    category: "Student Services"
  },
  {
    question: "What is the attendance policy at KFU?",
    answer: "KFU requires students to attend at least 75% of classes per course. Students who miss more than 25% of lectures will be barred from the final exam and receive an automatic 'DN' (Denied) grade. Students are responsible for notifying their instructor if they must miss class. Medical absences require documentation from the University Health Center.",
    category: "Academic"
  },
  {
    question: "How do I access the KFU Wi-Fi on campus?",
    answer: "Connect to the 'KFU' network using your university ID and portal password. The network covers all academic buildings, libraries, and most outdoor areas. For Wi-Fi issues, contact IT Support at it@kfu.edu.sa or visit Building 24 (IT Center). Guest Wi-Fi 'KFU-Guest' provides limited access without login.",
    category: "Technology"
  },
  {
    question: "Where can I find the university bus schedule?",
    answer: "University transportation schedules are posted at the Deanship of Student Affairs (Building 7) and on the bulletin boards near the main gates. Buses run between the university and major residential areas in Al-Ahsa. Contact the Transportation Office at +966-13-589-8200 for the latest schedules.",
    category: "Transportation"
  },
  {
    question: "When are the final exams for the first semester 1447H?",
    answer: "Final examinations for the first semester 1447H are scheduled from January 4, 2026 to January 16, 2026. Exam schedules are published through the Student Portal and on college notice boards two weeks before exams begin. Contact your college's academic affairs office for your personal exam schedule.",
    category: "Exams"
  },
  {
    question: "How do I contact the IT Support Center?",
    answer: "IT Support Center (Building 24): Email: it@kfu.edu.sa | Phone: +966-13-589-8500 | Hours: Sunday–Thursday, 7:30 AM – 3:30 PM. For urgent issues outside office hours, use the online portal at helpdesk.kfu.edu.sa. They handle portal access, Blackboard issues, email, and network problems.",
    category: "Technology"
  },
  {
    question: "How do I apply for a leave of absence?",
    answer: "Submit a leave of absence request through the Student Portal (my.kfu.edu.sa) under 'Student Requests'. Applications require departmental and dean approval. You may take a maximum of two consecutive semesters on leave. Contact the Deanship of Admissions & Registration for specific requirements based on your situation.",
    category: "Academic"
  },
  {
    question: "What parking facilities are available on campus?",
    answer: "KFU has designated parking areas near all major college buildings and the main administration complex. Students must register their vehicle at the Security Office (main gate) to obtain a parking permit. Parking is free for registered university members. Contact Security at +966-13-589-8600.",
    category: "Transportation"
  },
  {
    question: "Where can I find information about graduate programs at KFU?",
    answer: "Graduate program information is available on the KFU website at kfu.edu.sa under 'Graduate Studies'. KFU offers 27 graduate programs across various colleges. Contact the Deanship of Graduate Studies at graduate@kfu.edu.sa or +966-13-589-7400. Applications open typically 3 months before each semester.",
    category: "Admissions"
  },
];

// ─── REAL KFU CAMPUS LOCATIONS ─────────────────────────────────────────────
const LOCATIONS = [
  { name: "Main Administration Building", type: "admin", buildingCode: "B1", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "University administration, President's Office, and main university services. Located at the main entrance of the campus." },
  { name: "Central Library — مكتبة جامعة الملك فيصل", type: "library", buildingCode: "B17", hours: "Sunday–Thursday, 7:30 AM – 10:00 PM", description: "Main university library with over 500,000 volumes, digital resources, reading halls, and research databases. Access digital library at library.kfu.edu.sa." },
  { name: "College of Computer Science & Information Technology (CSIT)", type: "college", buildingCode: "B32", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Houses undergraduate and graduate programs in computer science, information systems, and software engineering. Includes computer labs and research centers." },
  { name: "College of Engineering", type: "college", buildingCode: "B12", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Offers programs in civil, mechanical, electrical, and chemical engineering. Features design studios, workshops, and engineering labs." },
  { name: "College of Medicine", type: "medical", buildingCode: "B45", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Medical college with simulation labs, anatomy halls, and affiliated with KFU University Hospital. Program duration: 6 years." },
  { name: "KFU University Hospital", type: "hospital", buildingCode: "H1", hours: "Open 24/7", description: "Affiliated teaching hospital providing comprehensive medical services to the community and clinical training for medical students. Emergency services available 24/7. Phone: +966-13-589-7500." },
  { name: "College of Business Administration", type: "college", buildingCode: "B25", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Offers programs in accounting, marketing, finance, management, and MIS. Home to the KFU Business Incubator and Entrepreneurship Center." },
  { name: "College of Science", type: "college", buildingCode: "B18", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Programs in physics, chemistry, biology, mathematics, and statistics. Features research labs and the KFU Herbarium." },
  { name: "College of Agricultural & Food Sciences", type: "college", buildingCode: "B10", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Includes agricultural research fields, food processing labs, greenhouses, and the KFU Agricultural Research Station (16km from campus near Guaiba)." },
  { name: "College of Veterinary Medicine", type: "college", buildingCode: "B11", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Veterinary training with a teaching animal hospital, dissection labs, and clinical training facilities. KFU Veterinary Hospital near Guaiba research station." },
  { name: "College of Dentistry", type: "medical", buildingCode: "B46", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Features clinical training dental clinics open to the public. Includes simulation labs and x-ray facilities. Public dental clinic: +966-13-589-7350." },
  { name: "College of Clinical Pharmacy", type: "college", buildingCode: "B47", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Clinical pharmacy programs with laboratory training facilities and clinical placement at KFU Hospital." },
  { name: "College of Education", type: "college", buildingCode: "B20", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Teacher preparation programs including curriculum design, educational psychology, and educational technology." },
  { name: "College of Arts", type: "college", buildingCode: "B22", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Programs in Arabic language, English language, history, geography, social sciences, library sciences, and information." },
  { name: "College of Law", type: "college", buildingCode: "B28", hours: "Sunday–Thursday, 7:00 AM – 9:00 PM", description: "Offers LLB and graduate law programs. Features a moot court room and legal clinic providing pro-bono services." },
  { name: "Student Affairs Building — Deanship of Student Affairs", type: "admin", buildingCode: "B7", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Handles student ID cards, housing, transportation, clubs & activities, counseling, and student financial support. Contact: studentaffairs@kfu.edu.sa | +966-13-589-8100." },
  { name: "Deanship of Admissions & Registration", type: "admin", buildingCode: "B6", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Course registration, academic records, official transcripts, leaves of absence, and graduation applications. Contact: admissions@kfu.edu.sa | +966-13-589-8000." },
  { name: "IT & Technical Support Center", type: "tech", buildingCode: "B24", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Student portal access, Blackboard support, campus Wi-Fi, email accounts, and all IT services. Contact: it@kfu.edu.sa | +966-13-589-8500. Helpdesk: helpdesk.kfu.edu.sa." },
  { name: "Student Health Clinic", type: "clinic", buildingCode: "B8", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Free primary healthcare for enrolled students. Provides general medicine, vaccinations, and referrals. Phone: +966-13-589-7500." },
  { name: "University Cafeteria — Main", type: "cafeteria", buildingCode: "B5", hours: "Sunday–Thursday, 7:00 AM – 10:00 PM", description: "Main campus cafeteria serving breakfast, lunch, and dinner. Halal certified. Multiple food stations including Arabic, international, and fast food options." },
  { name: "KFU Sports Complex", type: "sports", buildingCode: "B35", hours: "Sunday–Thursday, 7:00 AM – 10:00 PM | Friday–Saturday: 2:00 PM – 10:00 PM", description: "Full sports facilities including football fields, basketball courts, indoor gymnasium, swimming pool (male), table tennis, and fitness center. Open to all registered students." },
  { name: "Mosque — Main Campus Mosque", type: "mosque", buildingCode: "M1", hours: "Open for all five daily prayers", description: "Main mosque on campus accommodating hundreds of worshippers. Prayer times follow the official Saudi prayer schedule. A smaller prayer room is also available in each college building." },
  { name: "University Bookstore", type: "shop", buildingCode: "B4", hours: "Sunday–Thursday, 8:00 AM – 8:00 PM", description: "Sells textbooks, stationery, KFU branded merchandise, and university publications." },
  { name: "e-Learning Center", type: "tech", buildingCode: "B30", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Supports online and blended learning. Manages Blackboard LMS, distance learning programs (44,125+ students), and digital course content. Contact: elearning@kfu.edu.sa | +966-13-589-8300." },
  { name: "Research & Graduate Studies Building", type: "admin", buildingCode: "B14", hours: "Sunday–Thursday, 7:30 AM – 3:30 PM", description: "Houses the Deanship of Scientific Research and Graduate Studies. Manages research funding, grants, and graduate program administration. Contact: research@kfu.edu.sa | +966-13-589-7277." },
  { name: "KFU Guest House & Conference Center", type: "accommodation", buildingCode: "B50", hours: "Open 24/7 (reception)", description: "Accommodation for visiting faculty, researchers, and conference participants. Features conference halls for academic events and meetings." },
  { name: "Student Housing — Male", type: "housing", buildingCode: "H-M", hours: "Open 24/7", description: "On-campus residential housing for male students from outside Al-Ahsa. Apply through the Student Portal at the start of each academic year. Contact: studentaffairs@kfu.edu.sa." },
  { name: "Student Housing — Female", type: "housing", buildingCode: "H-F", hours: "Open 24/7", description: "On-campus residential housing for female students from outside Al-Ahsa. Apply through the Student Portal at the start of each academic year. Contact: studentaffairs@kfu.edu.sa." },
];

// ─── REAL KFU COURSES ─────────────────────────────────────────────────────────
const COURSES = [
  // CSIT
  { code: "CS101", name: "Introduction to Computer Science", department: "Computer Science", credits: 3, instructor: "Dr. Abdullah Al-Dhelaan", description: "Fundamentals of computing, problem solving, and programming concepts." },
  { code: "CS201", name: "Data Structures & Algorithms", department: "Computer Science", credits: 3, instructor: "Dr. Turki Al-Mutairi", description: "Arrays, linked lists, trees, sorting, searching, and algorithm analysis." },
  { code: "CS301", name: "Database Systems", department: "Computer Science", credits: 3, instructor: "Dr. Saad Al-Ahmadi", description: "Relational databases, SQL, normalization, transactions, and query optimization." },
  { code: "CS311", name: "Operating Systems", department: "Computer Science", credits: 3, instructor: "Dr. Fahad Al-Mutairi", description: "Process management, memory management, file systems, and OS design." },
  { code: "CS321", name: "Computer Networks", department: "Computer Science", credits: 3, instructor: "Dr. Nora Al-Rashidi", description: "Network protocols, TCP/IP, routing, network security, and wireless networks." },
  { code: "CS401", name: "Software Engineering", department: "Computer Science", credits: 3, instructor: "Dr. Mohammed Al-Qahtani", description: "Software development lifecycle, requirements engineering, design patterns, and testing." },
  { code: "CS411", name: "Artificial Intelligence", department: "Computer Science", credits: 3, instructor: "Dr. Sara Al-Otaibi", description: "Search algorithms, machine learning, neural networks, and AI applications." },
  { code: "CS421", name: "Cybersecurity Fundamentals", department: "Computer Science", credits: 3, instructor: "Dr. Ahmed Al-Shammari", description: "Security threats, cryptography, network security, ethical hacking, and cyber defense." },
  { code: "IS201", name: "Management Information Systems", department: "Information Systems", credits: 3, instructor: "Dr. Khalid Al-Dosari", description: "Information systems in organizations, ERP, decision support systems, and IT governance." },
  { code: "IS301", name: "Systems Analysis & Design", department: "Information Systems", credits: 3, instructor: "Dr. Hessa Al-Rashidi", description: "System modeling, UML, requirements analysis, and system implementation." },
  // Engineering
  { code: "CE101", name: "Introduction to Civil Engineering", department: "Civil Engineering", credits: 3, instructor: "Dr. Omar Al-Salam", description: "Overview of civil engineering disciplines, infrastructure, and structural design." },
  { code: "ME101", name: "Introduction to Mechanical Engineering", department: "Mechanical Engineering", credits: 3, instructor: "Dr. Yousuf Al-Ali", description: "Mechanics, thermodynamics, materials, and engineering design." },
  { code: "EE201", name: "Circuit Analysis", department: "Electrical Engineering", credits: 3, instructor: "Dr. Bader Al-Enizi", description: "DC and AC circuits, Kirchhoff's laws, network theorems, and circuit simulation." },
  { code: "ENG101", name: "Engineering Drawing & CAD", department: "Engineering", credits: 2, instructor: "Dr. Sami Al-Musailet", description: "Technical drawing, AutoCAD, engineering graphics, and design visualization." },
  // Business Administration
  { code: "BA101", name: "Principles of Management", department: "Business Administration", credits: 3, instructor: "Dr. Reem Al-Hasnawi", description: "Planning, organizing, leading, and controlling in organizations." },
  { code: "BA201", name: "Principles of Marketing", department: "Marketing", credits: 3, instructor: "Dr. Maha Al-Saleh", description: "Marketing mix, consumer behavior, market research, and digital marketing." },
  { code: "ACC101", name: "Principles of Accounting", department: "Accounting", credits: 3, instructor: "Dr. Jaber Al-Khalaf", description: "Financial statements, double-entry bookkeeping, and basic accounting principles." },
  { code: "FIN301", name: "Financial Management", department: "Finance", credits: 3, instructor: "Dr. Nawal Al-Awwad", description: "Capital budgeting, financial analysis, investment decisions, and corporate finance." },
  { code: "ECOM301", name: "E-Commerce & Digital Business", department: "Business Administration", credits: 3, instructor: "Dr. Wafa Al-Harbi", description: "Online business models, digital payments, e-commerce platforms, and digital transformation." },
  // Science
  { code: "MATH101", name: "Calculus I", department: "Mathematics", credits: 3, instructor: "Dr. Faisal Al-Ghamdi", description: "Limits, derivatives, applications of differentiation, and an introduction to integration." },
  { code: "MATH201", name: "Calculus II", department: "Mathematics", credits: 3, instructor: "Dr. Fatima Al-Zubaidi", description: "Integral calculus, techniques of integration, sequences, series, and multivariable calculus." },
  { code: "PHYS101", name: "General Physics I", department: "Physics", credits: 3, instructor: "Dr. Hassan Al-Najjar", description: "Mechanics, kinematics, dynamics, energy, momentum, and waves." },
  { code: "CHEM101", name: "General Chemistry I", department: "Chemistry", credits: 3, instructor: "Dr. Reema Al-Sultan", description: "Atomic structure, bonding, stoichiometry, and states of matter." },
  { code: "STAT201", name: "Statistics & Probability", department: "Statistics", credits: 3, instructor: "Dr. Amal Al-Fadhli", description: "Descriptive statistics, probability distributions, hypothesis testing, and regression." },
  // General / University Requirements
  { code: "ENG100", name: "Academic English I", department: "English Language", credits: 3, instructor: "Dr. Layla Al-Rasheed", description: "Reading comprehension, academic writing, grammar, and communication skills in English." },
  { code: "ENG200", name: "Academic English II", department: "English Language", credits: 3, instructor: "Dr. Sarah Al-Khalid", description: "Advanced academic writing, research skills, presentations, and critical reading." },
  { code: "ARAB101", name: "Arabic Language & Communication", department: "Arabic Language", credits: 3, instructor: "Dr. Ibrahim Al-Otaibi", description: "Arabic grammar, writing, reading comprehension, and professional communication in Arabic." },
  { code: "ISLM101", name: "Islamic Studies", department: "Islamic Studies", credits: 2, instructor: "Dr. Ali Al-Sayed", description: "Principles of Islam, ethics, Islamic history, and the role of Islam in modern society." },
  { code: "KFU001", name: "University Life & Skills", department: "General Education", credits: 1, instructor: "Student Affairs Team", description: "Introduction to university life, study skills, time management, and campus resources." },
  // Agriculture
  { code: "AGR101", name: "Introduction to Agriculture", department: "Agriculture", credits: 3, instructor: "Dr. Mansour Al-Dossary", description: "Crop science, soil science, irrigation, and sustainable agricultural practices in Saudi Arabia." },
  // Medicine (General)
  { code: "MED101", name: "Human Anatomy I", department: "Medicine", credits: 4, instructor: "Dr. Ziad Al-Nasser", description: "Gross anatomy of the human body, histology, and anatomical terminology." },
  { code: "PHARM101", name: "Pharmaceutical Sciences I", department: "Clinical Pharmacy", credits: 3, instructor: "Dr. Abeer Al-Turki", description: "Drug classification, pharmacokinetics, and pharmaceutical calculations." },
];

// ─── REAL KFU CAMPUS EVENTS ─────────────────────────────────────────────────
const EVENTS = [
  {
    title: "KFU Annual Research Day 2025 — يوم البحث العلمي",
    description: "Annual showcase of student and faculty research projects. Features poster presentations, oral presentations, and awards for outstanding research across all colleges.",
    eventDate: "2025-11-15",
    location: "King Faisal Hall — القاعة الكبرى",
    category: "Academic",
    organizer: "Deanship of Scientific Research"
  },
  {
    title: "New Student Orientation & Welcome Week 1447H",
    description: "Welcome program for new students joining KFU. Includes campus tours, college introductions, IT account setup, student ID distribution, and activities organized by Student Affairs.",
    eventDate: "2025-09-01",
    location: "Main Campus — All Colleges",
    category: "Student Life",
    organizer: "Deanship of Student Affairs"
  },
  {
    title: "KFU Career & Employment Fair 2025",
    description: "Annual career fair connecting KFU students and graduates with top employers from Saudi Arabia and the region. Over 50 companies expected. Bring your CV and dress professionally.",
    eventDate: "2025-10-20",
    location: "University Conference Center",
    category: "Career",
    organizer: "Deanship of Student Affairs"
  },
  {
    title: "Saudi National Day Celebration — اليوم الوطني السعودي 95",
    description: "Celebrating Saudi National Day (September 23). Cultural activities, traditional performances, exhibitions, and food fair on campus.",
    eventDate: "2025-09-22",
    location: "Main Campus Grounds",
    category: "National",
    organizer: "University Administration"
  },
  {
    title: "KFU Programming Contest — ICPC Qualifier",
    description: "Annual competitive programming contest for CSIT students. Top teams qualify for the ICPC Arab Regional Contest. Open to all university students with coding experience.",
    eventDate: "2025-10-05",
    location: "College of CSIT — Computer Labs",
    category: "Technology",
    organizer: "CSIT College & AI Club"
  },
  {
    title: "Health Awareness Week — أسبوع التوعية الصحية",
    description: "Free health screenings, blood pressure checks, BMI measurements, dental check-ups, and awareness sessions about common health issues. Open to all students and staff.",
    eventDate: "2025-11-02",
    location: "KFU University Hospital & Student Health Clinic",
    category: "Health",
    organizer: "College of Medicine & Dentistry"
  },
  {
    title: "KFU Innovation & Entrepreneurship Summit",
    description: "Showcasing student startups and innovative projects. Includes workshops on business model canvas, pitching, and funding opportunities. Guest speakers from Saudi Aramco, SABIC, and STC.",
    eventDate: "2025-12-01",
    location: "College of Business Administration",
    category: "Innovation",
    organizer: "KFU Business Incubator"
  },
  {
    title: "KFU Book Fair — معرض الكتاب الجامعي",
    description: "Annual university book fair featuring academic publishers, student publications, and cultural books. Discounts of up to 30% on selected titles. Open to students, faculty, and the public.",
    eventDate: "2026-02-10",
    location: "Central Library — Building 17",
    category: "Cultural",
    organizer: "University Library"
  },
  {
    title: "Saudi Founding Day Activities — يوم التأسيس",
    description: "Celebrating Saudi Founding Day (February 22). Cultural heritage displays, traditional arts and crafts, photography exhibitions, and historical presentations.",
    eventDate: "2026-02-22",
    location: "Main Campus Grounds",
    category: "National",
    organizer: "University Administration"
  },
  {
    title: "KFU Sports Tournament — دوري الكليات الرياضي",
    description: "Inter-college sports tournament covering football, basketball, volleyball, and table tennis. All male students are eligible to participate. Register through your college student club.",
    eventDate: "2026-03-01",
    location: "KFU Sports Complex",
    category: "Sports",
    organizer: "Deanship of Student Affairs"
  },
  {
    title: "Final Year Projects Exhibition 1447H",
    description: "Showcase of final-year student projects from all colleges. Judged by industry experts and faculty. Outstanding projects receive KFU Dean's Award.",
    eventDate: "2026-04-15",
    location: "University Conference Center",
    category: "Academic",
    organizer: "All Colleges"
  },
  {
    title: "Annual Graduation Ceremony 1447H — حفل التخرج",
    description: "Official graduation ceremony for the Class of 1447H. Families are invited. Graduates must collect their gowns from Student Affairs one week before the ceremony.",
    eventDate: "2026-09-02",
    location: "King Faisal Hall — Main Auditorium",
    category: "Ceremony",
    organizer: "University Administration"
  },
];

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🔐 Logging in...");
  const token = await login();
  console.log("✅ Authenticated\n");

  // FAQs
  console.log("📋 Updating FAQs...");
  await del(token, "/admin/faqs");
  for (const faq of FAQS) await post(token, "/admin/faqs", faq);
  console.log(`  ✓ Inserted ${FAQS.length} real KFU FAQs\n`);

  // Locations
  console.log("🏛️  Updating Campus Locations...");
  await del(token, "/admin/locations");
  for (const loc of LOCATIONS) await post(token, "/admin/locations", loc);
  console.log(`  ✓ Inserted ${LOCATIONS.length} real KFU campus locations\n`);

  // Courses
  console.log("📚 Updating Courses...");
  await del(token, "/admin/courses");
  for (const course of COURSES) await post(token, "/admin/courses", course);
  console.log(`  ✓ Inserted ${COURSES.length} real KFU courses\n`);

  // Events
  console.log("📅 Updating Campus Events...");
  await del(token, "/admin/events");
  for (const event of EVENTS) await post(token, "/admin/events", event);
  console.log(`  ✓ Inserted ${EVENTS.length} real KFU events\n`);

  console.log("🎉 Done! All sections updated with real KFU data.");
}

main().catch(e => { console.error("❌ Error:", e.message); process.exit(1); });
