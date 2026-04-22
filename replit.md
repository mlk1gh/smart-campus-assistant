# Smart University Campus Assistant — Campus Companion

## Overview

A full-stack Smart University Campus Assistant for King Faisal University. Students register/login with real database-backed accounts and access academic + campus features. A separate Admin Panel lets the supervising doctor manage all content, students, and data.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend (student)**: React + Vite (artifact: campus-assistant, preview path: /)
- **Frontend (admin)**: React + Vite (artifact: admin-panel, preview path: /admin-panel)
- **API framework**: Express 5 (artifact: api-server, preview path: /api)
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: JWT for both student and admin
- **AI Chatbot**: OpenAI gpt-4o, temp 0.5

## Authentication

### Student Auth
- Real DB-backed accounts in `student_accounts` table
- `POST /api/auth/register` — creates account + student profile
- `POST /api/auth/login` — returns JWT (30d expiry)
- `GET /api/auth/me` — validates token and returns student info
- JWT secret: `STUDENT_JWT_SECRET` env var (fallback: `kfu-student-secret-2024`)
- Token stored in `localStorage` key: `campus_student_token`

### Admin Auth
- `POST /api/auth/admin/login` — admin: `admin` / `admin123`
- JWT secret: `ADMIN_JWT_SECRET` env var (fallback: `kfu-admin-secret-2024`)
- Token stored in `localStorage` key: `admin_token`
- On 401 → redirect to `/admin-panel/login`

## Campus Assistant Pages (22 total)

**General**: Dashboard, Chatbot, Announcements, FAQs  
**Academics**: My Schedule, Grades, Attendance, Exams, Assignments, GPA Calculator  
**Campus Life**: Events, Clubs, Faculty Directory, Departments, Library, Campus Locations, Academic Calendar  
**Personal**: Tasks, Notes, Support Tickets, Feedback

## Admin Panel Pages (16 total)

**Content**: Dashboard, Events, FAQs, Departments, Locations, Calendar, Faculty, Clubs, Colleges  
**Academic**: Announcements, Library, Office Hours  
**Students**: Registered Accounts (toggle active/suspend, delete) + Academic Profiles  
**Support**: Support Tickets (view, respond), AI Knowledge Base  
**Settings**: Feedback

## Database Tables (26 total)

Core: campus_events, campus_faqs, campus_departments, campus_locations, academic_calendar, faculty_members, kfu_clubs, kfu_colleges, kfu_club_registrations, feedback, student_tasks, student_schedule, chat_messages, student_notes, courses

New (v2): student_accounts, student_profiles, attendance, grades, exams, assignments, announcements, library_resources, faculty_office_hours, support_tickets, rag_documents, admin_users

## API Routes (28 routers)

All routes under `/api/...`. Critical rule for admin panel: use `/api/...` hardcoded (NOT `${BASE_URL}/api/...`).

Student API route pattern: `/api/auth/*`, `/api/grades/:studentId`, `/api/attendance/:studentId`, `/api/exams/:studentId`, `/api/assignments/:studentId`, `/api/support/:studentId`, etc.

Admin API route pattern: `/api/admin/*` — all protected by `adminAuth` middleware (Bearer JWT).

## Key Technical Notes

- **Admin panel BASE_URL**: `/admin-panel/` — always hardcode `/api` not relative paths
- **DB push**: `cd lib/db && pnpm run push`
- **KFU work week**: Sun–Thu
- **No nested `<a>` tags in admin nav**: use plain `<a href={base+href}>` not wouter `<Link>`
