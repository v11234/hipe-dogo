# University Management System (UMS) — Master Task Plan

> Transformation of `lama-dev-next-dashboard` into an enterprise University Management System (Next.js 14, Prisma + Neon PostgreSQL, Clerk 3-Role RBAC, Tailwind + shadcn/ui, Cloudinary, `@react-pdf/renderer`, MTN MoMo & Orange Money in XAF).

## Phase Checklist

- [x] **Phase 1: Project Foundation, UI Design System & Workspace Hygiene**
  - [x] Configure `next.config.mjs` (Cloudinary, Clerk images, `@react-pdf/renderer` external)
  - [x] Configure `tailwind.config.ts` & `src/app/globals.css` (semantic tokens + dark mode)
  - [x] Configure `vitest.config.ts` & `src/lib/cn.ts`
  - [x] Install UI (`shadcn/ui` primitives, `lucide-react`, `next-themes`), PDF, and Vitest packages
  - [x] Build reusable `src/components/ui/*` primitives & `ThemeProvider`
  - [x] Delete legacy mock data (`src/lib/data.ts`)
- [x] **Phase 2: University Database Schema, Neon Migration & Seed**
  - [x] Redesign `prisma/schema.prisma` for full university academic, grading, finance & audit model
  - [x] Generate Prisma client & validate schema (ready for `npx prisma db push` / `npx prisma migrate dev` + `npx prisma db seed` once Neon `DATABASE_URL` is added to `.env`)
  - [x] Rewrite `prisma/seed.ts` with university faculties, departments, programmes, levels, sessions, courses, grading policy (20-pt / 4.0 GPA), fees & users
- [x] **Phase 3: Authentication, Strict 3-Role RBAC, Shell & Audit Logging**
  - [x] Fix `src/middleware.ts` & update `src/lib/settings.ts` for `ADMIN`, `LECTURER`, `STUDENT`
  - [x] Implement `src/lib/auth.ts` (server-side RBAC + granular Admin permissions + ownership guards)
  - [x] Implement `src/lib/audit.ts` & `src/lib/notifications.ts`
  - [x] Redesign dashboard shell (`Menu`, `Navbar`, `MobileNav`, `/profile`, theme toggle, live notification bell)
  - [x] Remove legacy primary-school routes (`/parent`, `/teacher`, `/list/*`)
- [x] **Phase 4: Core University Academic Structure, People & Admissions**
  - [x] Faculties, Departments, Programmes, Academic Levels, Academic Years & Semesters CRUD
  - [x] Courses, Prerequisites & Lecturer Course Allocations
  - [x] Admins (with permission flags), Lecturers, Students & Admin-managed Admissions (auto-matricule + fee account init)
- [x] **Phase 5: Course Registration, Timetables, Attendance, Materials & Assignments**
  - [x] Student self-service Course Registration engine (prereqs, credit caps, carryovers, fee-hold toggle) + Admin overview
  - [x] Class & Examination Timetables
  - [x] Attendance sessions & records
  - [x] Learning Materials & Assignments / Submissions with grading & feedback
- [x] **Phase 6: Configurable Grading, Results Approval, GPA/CGPA, Progression & Transcripts**
  - [x] Pure `src/lib/grading.ts` engine (20-pt default, 30/70 split, 4.0 GPA, repeat-course best/latest CGPA, progression) + Vitest suite
  - [x] Grading Policy UI, Lecturer Mark Entry, `DRAFT -> SUBMITTED -> APPROVED/REJECTED -> PUBLISHED` workflow
  - [x] Admin end-of-year batch Progression UI
  - [x] Server-generated verifiable PDF Transcripts (`/api/pdf/transcript/[studentId]`)
- [x] **Phase 7: University Finance, MTN MoMo & Orange Money Payments & Receipts**
  - [x] Fee Structures, Student Fee Accounts & Scholarships/Discounts
  - [x] Pluggable Payment Provider (`fapshi` + `sandbox`) for MTN MoMo & Orange Money in XAF
  - [x] Verified Webhook handler (`/api/webhooks/payments`) with HMAC + server-side status check + idempotency + Vitest suite
  - [x] Server-generated verifiable PDF Receipts (`/api/pdf/receipt/[paymentId]`)
- [x] **Phase 8: Role Dashboards, Notifications, Reports, Settings & Final Verification**
  - [x] Live Admin, Lecturer, and Student dashboards with Recharts analytics
  - [x] Announcements, Notifications, Academic & Financial Reports, System Settings & Audit Logs UI
  - [x] Final `vitest`, `tsc --noEmit`, `npm run lint`, and `npm run build` verification
