import { pgTable, serial, text, varchar, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const campusEventsTable = pgTable("campus_events", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  eventDate: timestamp("event_date"),
  category: varchar("category", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCampusEventSchema = createInsertSchema(campusEventsTable).omit({ id: true, createdAt: true });
export type InsertCampusEvent = z.infer<typeof insertCampusEventSchema>;
export type CampusEvent = typeof campusEventsTable.$inferSelect;

export const campusFaqsTable = pgTable("campus_faqs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: varchar("category", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCampusFaqSchema = createInsertSchema(campusFaqsTable).omit({ id: true, createdAt: true });
export type InsertCampusFaq = z.infer<typeof insertCampusFaqSchema>;
export type CampusFaq = typeof campusFaqsTable.$inferSelect;

export const campusDepartmentsTable = pgTable("campus_departments", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  location: varchar("location", { length: 255 }),
  officeHours: varchar("office_hours", { length: 255 }),
  website: varchar("website", { length: 500 }),
  category: varchar("category", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCampusDepartmentSchema = createInsertSchema(campusDepartmentsTable).omit({ id: true, createdAt: true });
export type InsertCampusDepartment = z.infer<typeof insertCampusDepartmentSchema>;
export type CampusDepartment = typeof campusDepartmentsTable.$inferSelect;

export const chatMessagesTable = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 255 }).notNull(),
  role: varchar("role", { length: 20 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessagesTable).omit({ id: true, createdAt: true });
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessagesTable.$inferSelect;

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  instructor: varchar("instructor", { length: 255 }),
  credits: integer("credits"),
  schedule: varchar("schedule", { length: 255 }),
  location: varchar("location", { length: 255 }),
  department: varchar("department", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;

export const academicCalendarTable = pgTable("academic_calendar", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  category: varchar("category", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAcademicCalendarSchema = createInsertSchema(academicCalendarTable).omit({ id: true, createdAt: true });
export type InsertAcademicCalendar = z.infer<typeof insertAcademicCalendarSchema>;
export type AcademicCalendar = typeof academicCalendarTable.$inferSelect;

export const campusLocationsTable = pgTable("campus_locations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  buildingCode: varchar("building_code", { length: 20 }),
  type: varchar("type", { length: 100 }),
  floor: varchar("floor", { length: 50 }),
  hours: varchar("hours", { length: 255 }),
  latitude: varchar("latitude", { length: 30 }),
  longitude: varchar("longitude", { length: 30 }),
  address: varchar("address", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCampusLocationSchema = createInsertSchema(campusLocationsTable).omit({ id: true, createdAt: true });
export type InsertCampusLocation = z.infer<typeof insertCampusLocationSchema>;
export type CampusLocation = typeof campusLocationsTable.$inferSelect;

export const studentScheduleTable = pgTable("student_schedule", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  courseName: varchar("course_name", { length: 255 }).notNull(),
  instructor: varchar("instructor", { length: 255 }),
  courseHours: integer("course_hours"),
  classDay: text("class_day"),
  classTime: varchar("class_time", { length: 50 }),
  classroom: varchar("classroom", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStudentScheduleSchema = createInsertSchema(studentScheduleTable).omit({ id: true, createdAt: true });
export type InsertStudentSchedule = z.infer<typeof insertStudentScheduleSchema>;
export type StudentSchedule = typeof studentScheduleTable.$inferSelect;

export const feedbackTable = pgTable("feedback", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  category: varchar("category", { length: 100 }),
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const insertFeedbackSchema = createInsertSchema(feedbackTable).omit({ id: true, submittedAt: true });
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Feedback = typeof feedbackTable.$inferSelect;

export const studentTasksTable = pgTable("student_tasks", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  studentEmail: varchar("student_email", { length: 255 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  deadlineDate: varchar("deadline_date", { length: 10 }).notNull(),
  reminderDate: varchar("reminder_date", { length: 10 }).notNull(),
  reminderSent: boolean("reminder_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStudentTaskSchema = createInsertSchema(studentTasksTable).omit({ id: true, createdAt: true, reminderSent: true });
export type InsertStudentTask = z.infer<typeof insertStudentTaskSchema>;
export type StudentTask = typeof studentTasksTable.$inferSelect;

export const kfuCollegesTable = pgTable("kfu_colleges", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  shortName: varchar("short_name", { length: 100 }),
  icon: varchar("icon", { length: 10 }),
  color: varchar("color", { length: 50 }),
});

export const kfuClubsTable = pgTable("kfu_clubs", {
  id: serial("id").primaryKey(),
  collegeId: integer("college_id").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  meetingSchedule: varchar("meeting_schedule", { length: 255 }),
  location: varchar("location", { length: 255 }),
  presidentName: varchar("president_name", { length: 255 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  memberCount: integer("member_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const kfuClubRegistrationsTable = pgTable("kfu_club_registrations", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  clubId: integer("club_id").notNull(),
  registeredAt: timestamp("registered_at").defaultNow(),
});

export const noteSubjectsTable = pgTable("note_subjects", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  color: varchar("color", { length: 50 }).default("blue"),
  icon: varchar("icon", { length: 10 }).default("📁"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const studentNotesTable = pgTable("student_notes", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  subjectId: integer("subject_id"),
  title: varchar("title", { length: 255 }).notNull(),
  noteType: varchar("note_type", { length: 20 }).notNull().default("text"),
  content: text("content"),
  canvasData: text("canvas_data"),
  mainPoints: text("main_points"),
  definitions: text("definitions"),
  examples: text("examples"),
  summary: text("summary"),
  fileName: varchar("file_name", { length: 255 }),
  fileType: varchar("file_type", { length: 50 }),
  fileData: text("file_data"),
  isFavorite: boolean("is_favorite").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type NoteSubject = typeof noteSubjectsTable.$inferSelect;
export type StudentNote = typeof studentNotesTable.$inferSelect;

export const facultyMembersTable = pgTable("faculty_members", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAr: varchar("name_ar", { length: 255 }),
  title: varchar("title", { length: 255 }),
  department: varchar("department", { length: 255 }),
  departmentShort: varchar("department_short", { length: 50 }),
  college: varchar("college", { length: 255 }),
  collegeShort: varchar("college_short", { length: 50 }),
  email: varchar("email", { length: 255 }),
  phoneExtension: varchar("phone_extension", { length: 20 }),
  office: varchar("office", { length: 100 }),
  specialization: varchar("specialization", { length: 500 }),
  profileUrl: varchar("profile_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type FacultyMember = typeof facultyMembersTable.$inferSelect;

export type KfuCollege = typeof kfuCollegesTable.$inferSelect;
export type KfuClub = typeof kfuClubsTable.$inferSelect;
export type KfuClubRegistration = typeof kfuClubRegistrationsTable.$inferSelect;

export const adminUsersTable = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type AdminUser = typeof adminUsersTable.$inferSelect;

export const studentAccountsTable = pgTable("student_accounts", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export type StudentAccount = typeof studentAccountsTable.$inferSelect;

// ─── NEW TABLES ───────────────────────────────────────────────────────────────

export const studentProfilesTable = pgTable("student_profiles", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull().unique(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  major: varchar("major", { length: 255 }),
  college: varchar("college", { length: 255 }),
  level: varchar("level", { length: 50 }),
  gpa: varchar("gpa", { length: 10 }),
  totalCredits: integer("total_credits").default(0),
  status: varchar("status", { length: 50 }).default("active"),
  advisorName: varchar("advisor_name", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  avatarUrl: varchar("avatar_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type StudentProfile = typeof studentProfilesTable.$inferSelect;

export const attendanceTable = pgTable("attendance", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }).notNull(),
  totalClasses: integer("total_classes").default(0),
  attendedClasses: integer("attended_classes").default(0),
  attendancePercentage: varchar("attendance_percentage", { length: 10 }),
  semester: varchar("semester", { length: 50 }),
  academicYear: varchar("academic_year", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Attendance = typeof attendanceTable.$inferSelect;

export const gradesTable = pgTable("grades", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }).notNull(),
  credits: integer("credits").default(3),
  grade: varchar("grade", { length: 10 }),
  gradePoints: varchar("grade_points", { length: 10 }),
  midtermScore: varchar("midterm_score", { length: 10 }),
  finalScore: varchar("final_score", { length: 10 }),
  semester: varchar("semester", { length: 50 }),
  academicYear: varchar("academic_year", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Grade = typeof gradesTable.$inferSelect;

export const examsTable = pgTable("exams", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }).notNull(),
  examType: varchar("exam_type", { length: 100 }),
  examDate: timestamp("exam_date"),
  examTime: varchar("exam_time", { length: 50 }),
  hall: varchar("hall", { length: 100 }),
  duration: varchar("duration", { length: 50 }),
  notes: text("notes"),
  semester: varchar("semester", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Exam = typeof examsTable.$inferSelect;

export const assignmentsTable = pgTable("assignments", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  status: varchar("status", { length: 50 }).default("pending"),
  grade: varchar("grade", { length: 10 }),
  maxGrade: varchar("max_grade", { length: 10 }),
  semester: varchar("semester", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Assignment = typeof assignmentsTable.$inferSelect;

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }),
  targetAudience: varchar("target_audience", { length: 100 }).default("all"),
  isPublished: boolean("is_published").default(true),
  publishedAt: timestamp("published_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Announcement = typeof announcementsTable.$inferSelect;

export const libraryResourcesTable = pgTable("library_resources", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  author: varchar("author", { length: 255 }),
  isbn: varchar("isbn", { length: 50 }),
  category: varchar("category", { length: 100 }),
  subject: varchar("subject", { length: 255 }),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  availableCopies: integer("available_copies").default(1),
  totalCopies: integer("total_copies").default(1),
  publishYear: varchar("publish_year", { length: 10 }),
  resourceType: varchar("resource_type", { length: 50 }).default("book"),
  accessUrl: varchar("access_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export type LibraryResource = typeof libraryResourcesTable.$inferSelect;

export const facultyOfficeHoursTable = pgTable("faculty_office_hours", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id"),
  facultyName: varchar("faculty_name", { length: 255 }).notNull(),
  department: varchar("department", { length: 255 }),
  office: varchar("office", { length: 100 }),
  dayOfWeek: varchar("day_of_week", { length: 50 }).notNull(),
  startTime: varchar("start_time", { length: 20 }).notNull(),
  endTime: varchar("end_time", { length: 20 }).notNull(),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export type FacultyOfficeHour = typeof facultyOfficeHoursTable.$inferSelect;

export const supportTicketsTable = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  studentEmail: varchar("student_email", { length: 255 }),
  subject: varchar("subject", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 100 }),
  priority: varchar("priority", { length: 20 }).default("normal"),
  status: varchar("status", { length: 50 }).default("open"),
  assignedTo: varchar("assigned_to", { length: 255 }),
  response: text("response"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type SupportTicket = typeof supportTicketsTable.$inferSelect;

export const ragDocumentsTable = pgTable("rag_documents", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }),
  tags: text("tags"),
  language: varchar("language", { length: 10 }).default("en"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type RagDocument = typeof ragDocumentsTable.$inferSelect;

/* ─── INSTRUCTOR PANEL ─── */

export const instructorAccountsTable = pgTable("instructor_accounts", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  department: varchar("department", { length: 255 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InstructorAccount = typeof instructorAccountsTable.$inferSelect;

export const quizzesTable = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  instructorId: integer("instructor_id").notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").default(30),
  totalMarks: integer("total_marks").default(0),
  openAt: timestamp("open_at"),
  closeAt: timestamp("close_at"),
  isPublished: boolean("is_published").default(false),
  shuffleQuestions: boolean("shuffle_questions").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Quiz = typeof quizzesTable.$inferSelect;

export const quizQuestionsTable = pgTable("quiz_questions", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull(),
  type: varchar("type", { length: 30 }).notNull(),
  question: text("question").notNull(),
  options: jsonb("options"),
  correctAnswer: text("correct_answer"),
  marks: integer("marks").default(1),
  orderIndex: integer("order_index").default(0),
});

export type QuizQuestion = typeof quizQuestionsTable.$inferSelect;

export const quizAssignmentsTable = pgTable("quiz_assignments", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow(),
});

export type QuizAssignment = typeof quizAssignmentsTable.$inferSelect;

export const quizSubmissionsTable = pgTable("quiz_submissions", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  answers: jsonb("answers"),
  score: integer("score"),
  totalMarks: integer("total_marks"),
  feedback: text("feedback"),
  startedAt: timestamp("started_at"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  gradedAt: timestamp("graded_at"),
  status: varchar("status", { length: 30 }).default("submitted"),
});

export type QuizSubmission = typeof quizSubmissionsTable.$inferSelect;

export const instructorAssignmentsTable = pgTable("instructor_assignments", {
  id: serial("id").primaryKey(),
  instructorId: integer("instructor_id").notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  totalMarks: integer("total_marks").default(100),
  isPublished: boolean("is_published").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InstructorAssignment = typeof instructorAssignmentsTable.$inferSelect;

export const instructorAssignmentTargetsTable = pgTable("instructor_assignment_targets", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id").notNull(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  submissionText: text("submission_text"),
  submissionFileName: varchar("submission_file_name", { length: 255 }),
  submissionFileType: varchar("submission_file_type", { length: 100 }),
  submissionFileData: text("submission_file_data"),
  submittedAt: timestamp("submitted_at"),
  score: integer("score"),
  feedback: text("feedback"),
  gradedAt: timestamp("graded_at"),
  status: varchar("status", { length: 30 }).default("assigned"),
});

export type InstructorAssignmentTarget = typeof instructorAssignmentTargetsTable.$inferSelect;

export const attendanceSessionsTable = pgTable("attendance_sessions", {
  id: serial("id").primaryKey(),
  instructorId: integer("instructor_id").notNull(),
  courseCode: varchar("course_code", { length: 50 }).notNull(),
  courseName: varchar("course_name", { length: 255 }),
  sessionDate: timestamp("session_date").notNull(),
  topic: varchar("topic", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type AttendanceSession = typeof attendanceSessionsTable.$inferSelect;

export const attendanceRecordsTable = pgTable("attendance_records", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  studentId: varchar("student_id", { length: 100 }).notNull(),
  status: varchar("status", { length: 20 }).default("present"),
  notes: text("notes"),
});

export type AttendanceRecord = typeof attendanceRecordsTable.$inferSelect;
