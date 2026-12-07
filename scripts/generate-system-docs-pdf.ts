import fs from "fs";
import path from "path";
import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from "pdf-lib";

const HIPE_GREEN = rgb(0.075, 0.275, 0.169); // #13462B
const HIPE_GREEN_SOFT = rgb(0.93, 0.97, 0.95);
const HIPE_GOLD = rgb(0.957, 0.655, 0.114); // #F4A71D
const HIPE_GOLD_SOFT = rgb(0.996, 0.965, 0.9);
const TEXT_DARK = rgb(0.09, 0.12, 0.14);
const TEXT_MUTED = rgb(0.38, 0.44, 0.48);
const BORDER = rgb(0.8, 0.84, 0.82);
const WHITE = rgb(1, 1, 1);
const BG_LIGHT = rgb(0.97, 0.98, 0.975);
const RED = rgb(0.78, 0.16, 0.16);

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;

class DocBuilder {
  doc!: PDFDocument;
  font!: PDFFont;
  bold!: PDFFont;
  italic!: PDFFont;
  page!: PDFPage;
  y = PAGE_H - MARGIN;
  pageNum = 0;

  async init() {
    this.doc = await PDFDocument.create();
    this.doc.setTitle("HIPE University Management System — System Documentation");
    this.doc.setAuthor("HIPE Engineering Team");
    this.doc.setSubject("UML Diagrams, Architecture, Functional & Non-Functional Requirements");
    this.font = await this.doc.embedFont(StandardFonts.Helvetica);
    this.bold = await this.doc.embedFont(StandardFonts.HelveticaBold);
    this.italic = await this.doc.embedFont(StandardFonts.HelveticaOblique);
  }

  addPage(withRunningHeader = true) {
    this.page = this.doc.addPage([PAGE_W, PAGE_H]);
    this.pageNum++;
    this.y = PAGE_H - MARGIN;
    if (withRunningHeader) {
      this.page.drawText("HIPE University Management System (UMS) — Technical Documentation", {
        x: MARGIN,
        y: PAGE_H - 26,
        size: 8,
        font: this.font,
        color: TEXT_MUTED,
      });
      this.page.drawLine({
        start: { x: MARGIN, y: PAGE_H - 32 },
        end: { x: PAGE_W - MARGIN, y: PAGE_H - 32 },
        thickness: 0.6,
        color: BORDER,
      });
      // Footer
      this.page.drawLine({
        start: { x: MARGIN, y: 36 },
        end: { x: PAGE_W - MARGIN, y: 36 },
        thickness: 0.6,
        color: BORDER,
      });
      this.page.drawText("HIPE — The Career Builder | Confidential Academic Documentation", {
        x: MARGIN,
        y: 22,
        size: 8,
        font: this.font,
        color: TEXT_MUTED,
      });
      const pLabel = `Page ${this.pageNum}`;
      const pw = this.font.widthOfTextAtSize(pLabel, 8);
      this.page.drawText(pLabel, {
        x: PAGE_W - MARGIN - pw,
        y: 22,
        size: 8,
        font: this.bold,
        color: HIPE_GREEN,
      });
      this.y = PAGE_H - 52;
    }
  }

  ensureSpace(needed: number) {
    if (this.y - needed < 54) {
      this.addPage(true);
    }
  }

  wrapText(text: string, size: number, font: PDFFont, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  sectionHeading(num: string, title: string) {
    this.ensureSpace(46);
    this.y -= 6;
    this.page.drawRectangle({
      x: MARGIN,
      y: this.y - 22,
      width: CONTENT_W,
      height: 24,
      color: HIPE_GREEN,
    });
    this.page.drawRectangle({
      x: MARGIN,
      y: this.y - 22,
      width: 5,
      height: 24,
      color: HIPE_GOLD,
    });
    this.page.drawText(`${num}. ${title.toUpperCase()}`, {
      x: MARGIN + 14,
      y: this.y - 14,
      size: 11,
      font: this.bold,
      color: WHITE,
    });
    this.y -= 36;
  }

  subHeading(title: string) {
    this.ensureSpace(26);
    this.y -= 4;
    this.page.drawText(title, {
      x: MARGIN,
      y: this.y,
      size: 10.5,
      font: this.bold,
      color: HIPE_GREEN,
    });
    this.y -= 5;
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: MARGIN + 160, y: this.y },
      thickness: 1.2,
      color: HIPE_GOLD,
    });
    this.y -= 13;
  }

  paragraph(text: string, size = 9.5) {
    const lines = this.wrapText(text, size, this.font, CONTENT_W);
    for (const line of lines) {
      this.ensureSpace(14);
      this.page.drawText(line, {
        x: MARGIN,
        y: this.y,
        size,
        font: this.font,
        color: TEXT_DARK,
      });
      this.y -= 13.5;
    }
    this.y -= 4;
  }

  bullet(lead: string, body: string) {
    const full = `${lead}: ${body}`;
    const lines = this.wrapText(full, 9.2, this.font, CONTENT_W - 14);
    this.ensureSpace(lines.length * 13 + 4);
    this.page.drawCircle({
      x: MARGIN + 4,
      y: this.y + 3,
      size: 2.2,
      color: HIPE_GREEN,
    });
    lines.forEach((line, idx) => {
      if (idx === 0 && line.startsWith(`${lead}:`)) {
        const prefix = `${lead}: `;
        const rest = line.slice(`${lead}:`.length).trimStart();
        this.page.drawText(prefix, {
          x: MARGIN + 12,
          y: this.y,
          size: 9.2,
          font: this.bold,
          color: TEXT_DARK,
        });
        const pw = this.bold.widthOfTextAtSize(prefix, 9.2);
        this.page.drawText(rest, {
          x: MARGIN + 12 + pw,
          y: this.y,
          size: 9.2,
          font: this.font,
          color: TEXT_DARK,
        });
      } else {
        this.page.drawText(line, {
          x: MARGIN + 12,
          y: this.y,
          size: 9.2,
          font: this.font,
          color: TEXT_DARK,
        });
      }
      this.y -= 12.4;
    });
    this.y -= 1.5;
  }

  drawTable(headers: string[], colWidths: number[], rows: string[][]) {
    const rowPad = 4.5;
    const drawHeader = () => {
      this.ensureSpace(26);
      this.page.drawRectangle({
        x: MARGIN,
        y: this.y - 19,
        width: CONTENT_W,
        height: 19,
        color: HIPE_GREEN_SOFT,
        borderColor: BORDER,
        borderWidth: 0.7,
      });
      let cx = MARGIN + 6;
      headers.forEach((h, i) => {
        this.page.drawText(h, {
          x: cx,
          y: this.y - 12.5,
          size: 8.4,
          font: this.bold,
          color: HIPE_GREEN,
        });
        cx += colWidths[i];
      });
      this.y -= 19;
    };

    drawHeader();

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      const wrappedCols = row.map((cell, i) =>
        this.wrapText(cell, 8.2, i === 0 ? this.bold : this.font, colWidths[i] - 10)
      );
      const maxLines = Math.max(1, ...wrappedCols.map((c) => c.length));
      const rowH = maxLines * 10.6 + rowPad * 2;

      if (this.y - rowH < 50) {
        this.addPage(true);
        drawHeader();
      }

      if (rIdx % 2 === 1) {
        this.page.drawRectangle({
          x: MARGIN,
          y: this.y - rowH,
          width: CONTENT_W,
          height: rowH,
          color: BG_LIGHT,
        });
      }
      this.page.drawRectangle({
        x: MARGIN,
        y: this.y - rowH,
        width: CONTENT_W,
        height: rowH,
        borderColor: BORDER,
        borderWidth: 0.4,
      });

      let cx = MARGIN + 6;
      wrappedCols.forEach((lines, i) => {
        let ly = this.y - rowPad - 7.5;
        for (const l of lines) {
          this.page.drawText(l, {
            x: cx,
            y: ly,
            size: 8.2,
            font: i === 0 ? this.bold : this.font,
            color: i === 0 ? HIPE_GREEN : TEXT_DARK,
          });
          ly -= 10.6;
        }
        cx += colWidths[i];
      });
      this.y -= rowH;
    }
    this.y -= 8;
  }

  // Helper to draw arrow between two points
  drawArrow(x1: number, y1: number, x2: number, y2: number, color = HIPE_GREEN, dashed = false) {
    this.page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: 1,
      color,
      dashArray: dashed ? [4, 3] : undefined,
    });
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = 6;
    const ax1 = x2 - len * Math.cos(angle - Math.PI / 6);
    const ay1 = y2 - len * Math.sin(angle - Math.PI / 6);
    const ax2 = x2 - len * Math.cos(angle + Math.PI / 6);
    const ay2 = y2 - len * Math.sin(angle + Math.PI / 6);
    this.page.drawLine({ start: { x: x2, y: y2 }, end: { x: ax1, y: ay1 }, thickness: 1, color });
    this.page.drawLine({ start: { x: x2, y: y2 }, end: { x: ax2, y: ay2 }, thickness: 1, color });
  }

  drawStickActor(cx: number, topY: number, label: string) {
    // Head
    this.page.drawCircle({ x: cx, y: topY - 7, size: 6, borderColor: HIPE_GREEN, borderWidth: 1.3 });
    // Body
    this.page.drawLine({ start: { x: cx, y: topY - 13 }, end: { x: cx, y: topY - 28 }, thickness: 1.3, color: HIPE_GREEN });
    // Arms
    this.page.drawLine({ start: { x: cx - 9, y: topY - 19 }, end: { x: cx + 9, y: topY - 19 }, thickness: 1.3, color: HIPE_GREEN });
    // Legs
    this.page.drawLine({ start: { x: cx, y: topY - 28 }, end: { x: cx - 7, y: topY - 38 }, thickness: 1.3, color: HIPE_GREEN });
    this.page.drawLine({ start: { x: cx, y: topY - 28 }, end: { x: cx + 7, y: topY - 38 }, thickness: 1.3, color: HIPE_GREEN });
    const lw = this.bold.widthOfTextAtSize(label, 8.5);
    this.page.drawText(label, { x: cx - lw / 2, y: topY - 50, size: 8.5, font: this.bold, color: TEXT_DARK });
  }
}

async function generateDocumentationPdf() {
  const b = new DocBuilder();
  await b.init();

  // =========================================================================
  // PAGE 1: COVER PAGE
  // =========================================================================
  b.addPage(false);

  // Top decorative HIPE Green & Gold banner
  b.page.drawRectangle({ x: 0, y: PAGE_H - 18, width: PAGE_W, height: 18, color: HIPE_GREEN });
  b.page.drawRectangle({ x: 0, y: PAGE_H - 23, width: PAGE_W, height: 5, color: HIPE_GOLD });
  b.page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: 14, color: HIPE_GREEN });
  b.page.drawRectangle({ x: 0, y: 14, width: PAGE_W, height: 4, color: HIPE_GOLD });

  // Embed centered HIPE Logo
  const logoPath = path.resolve(process.cwd(), "public", "hipe-logo.jpg");
  let cy = PAGE_H - 110;
  if (fs.existsSync(logoPath)) {
    const logoBytes = Uint8Array.from(fs.readFileSync(logoPath));
    const logo = await b.doc.embedJpg(logoBytes);
    const dims = logo.scaleToFit(240, 84);
    b.page.drawImage(logo, {
      x: (PAGE_W - dims.width) / 2,
      y: cy - dims.height,
      width: dims.width,
      height: dims.height,
    });
    cy -= dims.height + 42;
  }

  const drawCentered = (text: string, y: number, size: number, font: PDFFont, color = TEXT_DARK) => {
    const w = font.widthOfTextAtSize(text, size);
    b.page.drawText(text, { x: (PAGE_W - w) / 2, y, size, font, color });
  };

  drawCentered("SYSTEM ARCHITECTURE & SOFTWARE DOCUMENTATION", cy, 11, b.bold, HIPE_GOLD);
  cy -= 32;
  drawCentered("HIPE University Management System", cy, 24, b.bold, HIPE_GREEN);
  cy -= 26;
  drawCentered("(HIPE UMS — Enterprise Higher Education ERP)", cy, 13, b.italic, TEXT_MUTED);
  cy -= 34;

  b.page.drawLine({
    start: { x: PAGE_W / 2 - 90, y: cy },
    end: { x: PAGE_W / 2 + 90, y: cy },
    thickness: 2,
    color: HIPE_GOLD,
  });
  cy -= 34;

  // Cover Metadata Card
  b.page.drawRectangle({
    x: MARGIN + 20,
    y: cy - 185,
    width: CONTENT_W - 40,
    height: 185,
    color: HIPE_GREEN_SOFT,
    borderColor: HIPE_GREEN,
    borderWidth: 1,
  });

  const tocItems = [
    "1. Executive Overview & Educational Impact",
    "2. System Architecture & Technology Stack",
    "3. Functional Requirements (Admin, Lecturer, Student)",
    "4. Non-Functional Requirements (Security, Scale, Reliability)",
    "5. UML Use Case Diagram (3-Actor Governance Model)",
    "6. UML Class / Entity-Relationship Domain Diagram",
    "7. UML Sequence Diagram (Mobile Money Payment Verification)",
    "8. UML State Machine Diagram (Results Approval Workflow)",
    "9. Key System Modules & Verification Strategy",
  ];
  b.page.drawText("CONTENTS", {
    x: MARGIN + 38,
    y: cy - 24,
    size: 10,
    font: b.bold,
    color: HIPE_GREEN,
  });
  let ty = cy - 44;
  for (const item of tocItems) {
    b.page.drawText(item, {
      x: MARGIN + 38,
      y: ty,
      size: 9.5,
      font: b.font,
      color: TEXT_DARK,
    });
    ty -= 15.5;
  }

  // Bottom cover metadata
  const today = new Date().toISOString().slice(0, 10);
  drawCentered("Institution: HIPE — The Career Builder / Le Batisseur des Carrieres", 112, 10, b.bold, HIPE_GREEN);
  drawCentered("Version 1.0  |  Next.js 15 + Prisma + Neon PostgreSQL + Clerk Production", 95, 9, b.font, TEXT_MUTED);
  drawCentered(`Document Generated: ${today}`, 78, 9, b.font, TEXT_MUTED);

  // =========================================================================
  // PAGE 2: EXECUTIVE OVERVIEW & TECHNOLOGY STACK
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("1", "Executive Overview & Educational Value");
  b.paragraph(
    "The HIPE University Management System (HIPE UMS) is a full-stack, cloud-native Higher Education Enterprise Resource Planning (ERP) platform engineered to digitize and unify academic administration, teaching operations, assessment grading, and tuition finance. Built around strictly three core actors — Administrator, Lecturer, and Student — the system replaces fragmented spreadsheets and manual paper processes with a single source of truth."
  );

  b.subHeading("Why HIPE UMS Strengthens Modern Higher Education");
  b.bullet(
    "Structured Academic Governance",
    "Models real university hierarchies (Faculties -> Departments -> Programmes -> Academic Levels 100-500+ -> Academic Years -> Semesters -> Courses) without hardcoding any institutional structure."
  );
  b.bullet(
    "Transparent 100-Point / 4.0 GPA Assessment",
    "Automates Continuous Assessment (CA /30) + Final Examination (/70) scoring, letter grading (A through F), credit-weighted Semester GPA, Cumulative GPA (with repeat-course replacement), probation flags, and official PDF transcripts."
  );
  b.bullet(
    "Self-Service Student Empowerment",
    "Students register for courses online within open windows (with automatic prerequisite, credit-cap, carryover, and optional fee-clearance checks), access lecture materials, submit assignments, and track GPA progression."
  );
  b.bullet(
    "Verified Mobile Money Tuition Collection (XAF)",
    "Supports MTN Mobile Money and Orange Money payments verified cryptographically server-side via HMAC webhooks, preventing forged confirmations and generating instant PDF receipts."
  );
  b.bullet(
    "Accountability & Auditability",
    "Every sensitive administrative operation (admissions, result approvals, fee changes, password resets, progression) is recorded in an immutable Audit Log and protected by backend Role-Based Access Control (RBAC)."
  );

  b.sectionHeading("2", "System Architecture & Technology Stack");
  b.paragraph(
    "HIPE UMS follows a modular, serverless-first full-stack architecture built on the Next.js 15 App Router. Server Components stream live relational data directly from Neon PostgreSQL via Prisma ORM, while Zod-validated Server Actions handle mutations with strict RBAC guards. Dedicated Node.js API Route Handlers power cryptographic payment webhooks, live global search, and server-side PDF generation."
  );

  b.drawTable(
    ["Layer", "Technology", "Version / Role in HIPE UMS"],
    [95, 130, CONTENT_W - 225],
    [
      ["Frontend & SSR", "Next.js App Router + React", "Next.js 15.5, React 18, TypeScript 5 — Server Components, Server Actions, Route Handlers."],
      ["Styling & UI", "Tailwind CSS + Radix UI", "Tailwind 3.4, shadcn/ui primitives, Lucide icons, next-themes light/dark mode, HIPE Forest Green & Gold design system."],
      ["Data Visualization", "Custom Responsive SVG Charts", "Zero-delay native SVG Bar, Area, Donut, and Stacked Bar charts for Admin, Lecturer, and Student analytics."],
      ["Database & ORM", "Neon PostgreSQL + Prisma", "Serverless PostgreSQL with connection pooling (30s cold-start timeout), Prisma 5.19 ORM with 30+ relational models."],
      ["Authentication", "Clerk Production (Core 3)", "@clerk/nextjs v7 — Production auth, 3-role RBAC, Client Trust MFA, self-service & Admin password reset."],
      ["Validation", "Zod + React Hook Form", "Strict schema validation on all Server Actions and interactive forms."],
      ["PDF Generation", "pdf-lib (Node.js Runtime)", "Server-generated verifiable Official Transcripts, Payment Receipts, and Executive Reports embedding the HIPE logo."],
      ["Payments (XAF)", "Pluggable Provider Adapter", "MTN Mobile Money & Orange Money via Fapshi adapter + Sandbox mode with HMAC webhook & server status verification."],
      ["Media & Storage", "Cloudinary", "Avatar hosting and validated document/learning-material storage."],
      ["Testing & Hosting", "Vitest + Vercel", "Unit tests for grading/GPA, registration rules, RBAC, and payment webhooks; deployed on Vercel + Neon."],
    ]
  );

  // =========================================================================
  // PAGE 3: FUNCTIONAL & NON-FUNCTIONAL REQUIREMENTS
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("3", "Functional Requirements");

  b.drawTable(
    ["ID", "Module / Actor", "Functional Requirement Specification"],
    [46, 118, CONTENT_W - 164],
    [
      ["FR-01", "Auth & 3-Role RBAC", "Authenticate strictly ADMIN, LECTURER, and STUDENT via Clerk Production. Enforce backend role and granular Admin permission flags (SUPER_ADMIN, MANAGE_ACADEMICS, APPROVE_RESULTS, MANAGE_FINANCE, MANAGE_USERS, etc.). Support Forgot Password & Admin Reset Password."],
      ["FR-02", "Academic Hierarchy", "Admin CRUD for Faculties, Departments, Programmes (degree type, duration, graduation credits), Academic Levels (100-500+), Academic Years, and Semesters (active toggle, registration window, min/max credit caps)."],
      ["FR-03", "Courses & Allocation", "Admin CRUD for Courses (unique code, credit units, compulsory/elective, prerequisites) and Semester Course Allocations assigning Lecturers to Courses with duplicate-allocation guards."],
      ["FR-04", "Student Admissions", "Admin records applicants and approves/rejects admissions. Approval atomically creates Clerk user (default password Hipe@2026), generates unique matricule (HIPE-{YEAR}-{DEPT}-{SEQ}), creates Student record, and initializes StudentFeeAccount."],
      ["FR-05", "People 360 Profiles", "Directory with search, inline Edit modals, and 360-degree detail pages for Students (academic + finance + attendance) and Lecturers (courses + timetable + materials)."],
      ["FR-06", "Course Registration", "Students self-register/drop courses during open windows. System validates prerequisites, min/max credit caps, duplicate prevention, carryover flags, and optional unpaid-fee holds."],
      ["FR-07", "Timetables & Attendance", "Admin schedules weekly Lecture and Examination Timetables. Lecturers record session attendance (Present/Absent/Late/Excused); Students view attendance rates."],
      ["FR-08", "Materials & Assignments", "Lecturers upload learning materials and create assignments for assigned courses only. Students download materials, submit work, and view grades/feedback."],
      ["FR-09", "Grading & GPA Engine", "Configurable grading policies (default CA /30 + Exam /70 = 100, pass mark 50, 4.0 GPA scale). Automatic total score, letter grade, Semester GPA, and CGPA (best/latest passing attempt replaces failed repeat)."],
      ["FR-10", "Results Approval", "Course-level workflow: DRAFT -> SUBMITTED (locks lecturer edits) -> APPROVED / REJECTED (with feedback) -> PUBLISHED (recomputes GPA/CGPA & notifies students)."],
      ["FR-11", "Progression & PDF", "Admin end-of-year batch progression (PROMOTED, PROBATION, REPEAT_LEVEL, GRADUATED). Server-generated verifiable PDF Transcripts with centered HIPE logo."],
      ["FR-12", "Finance & Mobile Money", "Configurable Fee Structures (Tuition, Registration, Exam, Other in XAF), Scholarships/Discounts, Student Fee Accounts, MTN MoMo & Orange Money payment initiation, server-verified webhooks, and PDF Receipts."],
      ["FR-13", "Dashboards & Search", "Dedicated Admin, Lecturer, and Student dashboards with live SVG statistical charts, Global Ctrl+K Search, Announcements, and In-App Notifications."],
      ["FR-14", "Reports & Audit Logs", "Executive Academic & Financial Reports (with PDF download), System Settings UI, and immutable Audit Log trail for all sensitive operations."],
    ]
  );

  b.addPage(true);
  b.sectionHeading("4", "Non-Functional Requirements");
  b.drawTable(
    ["ID", "Quality Attribute", "Requirement & Architectural Enforcement"],
    [50, 115, CONTENT_W - 165],
    [
      ["NFR-01", "Security & Isolation", "Backend RBAC enforced in every Server Action & API route (`requireRole`, `assertLecturerOwnsAllocation`, `assertStudentSelfOrAdmin`). Public self-registration disabled."],
      ["NFR-02", "Payment Integrity", "Payments are never credited from frontend confirmation. Webhooks require HMAC-SHA256 signature verification, server-to-server status checks, and idempotency keys."],
      ["NFR-03", "Data Integrity", "PostgreSQL relational foreign keys, unique constraints (matricule, course code, receipt number), and atomic Prisma `$transaction` blocks prevent partial state."],
      ["NFR-04", "Performance", "Slim Prisma `select` projections, `groupBy` aggregations, zero-delay native SVG charts, and instant route loading skeletons."],
      ["NFR-05", "Reliability & Resilience", "30-second Neon cold-start connection/pool timeout, graceful error boundaries (`error.tsx`, `global-error.tsx`), and fallback navbar error handling."],
      ["NFR-06", "Responsive UX", "Full desktop, tablet, and mobile responsiveness (`100dvh` viewport shell, portal slide-out mobile nav drawer, 1-column mobile modal forms, scrollable tables, light/dark mode)."],
      ["NFR-07", "Auditability", "Immutable `AuditLog` entries capturing actor ID, action type, target entity, metadata, and timestamp for admissions, results, finance, and password resets."],
      ["NFR-08", "Testability", "Pure domain engines (`grading.ts`, `registration.ts`, `payments/`) covered by automated Vitest test suites alongside TypeScript (`tsc --noEmit`) and ESLint checks."],
    ]
  );

  // =========================================================================
  // PAGE 4: UML USE CASE DIAGRAM + SYSTEM ARCHITECTURE DIAGRAM
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("5", "UML Use Case Diagram (3-Actor Governance Model)");
  b.paragraph(
    "Figure 1 illustrates the strict three-actor access boundary of HIPE UMS. Administrative duties (Admissions, Finance, Registrar, Exams Approval) are consolidated under the Admin actor using granular database permissions, while Lecturer and Student interactions are strictly scoped to their own courses and records."
  );

  // Draw Use Case Diagram Box
  const ucTop = b.y - 6;
  const ucH = 310;
  b.page.drawRectangle({
    x: MARGIN + 82,
    y: ucTop - ucH,
    width: CONTENT_W - 164,
    height: ucH,
    color: BG_LIGHT,
    borderColor: HIPE_GREEN,
    borderWidth: 1.4,
  });
  b.page.drawText("<<System>> HIPE University Management System", {
    x: MARGIN + 150,
    y: ucTop - 16,
    size: 9.5,
    font: b.bold,
    color: HIPE_GREEN,
  });

  // Left Actor: ADMIN
  b.drawStickActor(MARGIN + 34, ucTop - 60, "ADMIN");
  // Left Actor: LECTURER
  b.drawStickActor(MARGIN + 34, ucTop - 205, "LECTURER");
  // Right Actor: STUDENT
  b.drawStickActor(PAGE_W - MARGIN - 34, ucTop - 135, "STUDENT");

  const useCases: { label: string; y: number; actors: ("A" | "L" | "S")[] }[] = [
    { label: "Manage Academic Structure & Courses", y: ucTop - 44, actors: ["A"] },
    { label: "Process Admissions & Auto-Matricule", y: ucTop - 78, actors: ["A"] },
    { label: "Configure Fees, Scholarships & Reports", y: ucTop - 112, actors: ["A"] },
    { label: "Approve, Publish Results & Progression", y: ucTop - 146, actors: ["A"] },
    { label: "Upload Materials, Assignments & Attendance", y: ucTop - 184, actors: ["L", "S"] },
    { label: "Enter CA (/30) & Exam (/70) Marks", y: ucTop - 218, actors: ["L"] },
    { label: "Self-Register Courses & View Timetables", y: ucTop - 252, actors: ["S"] },
    { label: "Pay Tuition (MoMo / OM) & Download PDFs", y: ucTop - 286, actors: ["S", "A"] },
  ];

  const ovalCx = PAGE_W / 2;
  const ovalRx = 132;
  const ovalRy = 13;

  for (const uc of useCases) {
    b.page.drawEllipse({
      x: ovalCx,
      y: uc.y,
      xScale: ovalRx,
      yScale: ovalRy,
      color: WHITE,
      borderColor: HIPE_GREEN,
      borderWidth: 1,
    });
    const tw = b.font.widthOfTextAtSize(uc.label, 8.2);
    b.page.drawText(uc.label, {
      x: ovalCx - tw / 2,
      y: uc.y - 3,
      size: 8.2,
      font: b.font,
      color: TEXT_DARK,
    });

    if (uc.actors.includes("A")) {
      b.page.drawLine({
        start: { x: MARGIN + 52, y: ucTop - 84 },
        end: { x: ovalCx - ovalRx, y: uc.y },
        thickness: 0.8,
        color: HIPE_GREEN,
      });
    }
    if (uc.actors.includes("L")) {
      b.page.drawLine({
        start: { x: MARGIN + 52, y: ucTop - 228 },
        end: { x: ovalCx - ovalRx, y: uc.y },
        thickness: 0.8,
        color: HIPE_GOLD,
      });
    }
    if (uc.actors.includes("S")) {
      b.page.drawLine({
        start: { x: PAGE_W - MARGIN - 52, y: ucTop - 158 },
        end: { x: ovalCx + ovalRx, y: uc.y },
        thickness: 0.8,
        color: TEXT_MUTED,
      });
    }
  }

  b.y = ucTop - ucH - 22;

  // Deployment / Layered Architecture Diagram
  b.subHeading("Figure 2 — Cloud-Native System Architecture Diagram");
  const archTop = b.y - 6;
  const box = (x: number, y: number, w: number, h: number, title: string, sub: string, fill = WHITE, border = HIPE_GREEN) => {
    b.page.drawRectangle({ x, y, width: w, height: h, color: fill, borderColor: border, borderWidth: 1.1 });
    b.page.drawText(title, { x: x + 8, y: y + h - 15, size: 8.5, font: b.bold, color: HIPE_GREEN });
    const lines = b.wrapText(sub, 7.5, b.font, w - 16);
    lines.forEach((l, i) => {
      b.page.drawText(l, { x: x + 8, y: y + h - 27 - i * 10, size: 7.5, font: b.font, color: TEXT_MUTED });
    });
  };

  // Tier 1: Clients
  box(MARGIN, archTop - 48, 150, 48, "Web & Mobile Clients", "Admin, Lecturer & Student Portals (Responsive UI + SVG Charts)", HIPE_GREEN_SOFT);
  // Tier 2: Next.js App on Vercel
  box(MARGIN + 180, archTop - 60, 150, 60, "Next.js 15 on Vercel", "Middleware, Server Components, Server Actions, Webhook & PDF APIs", HIPE_GOLD_SOFT, HIPE_GOLD);
  // Tier 3: External & Data Services
  box(MARGIN + 360, archTop - 38, 147, 38, "Neon PostgreSQL", "Prisma 5.19 ORM (30+ Models)", WHITE);
  box(MARGIN + 360, archTop - 84, 147, 38, "Clerk Production", "Auth, 3-Role RBAC, MFA & Reset", WHITE);
  box(MARGIN + 360, archTop - 130, 147, 38, "Fapshi / MoMo & OM", "XAF Mobile Money + Webhooks", WHITE);
  box(MARGIN + 180, archTop - 130, 150, 48, "pdf-lib & Cloudinary", "HIPE PDF Transcripts/Receipts & Course Materials", WHITE);

  b.drawArrow(MARGIN + 150, archTop - 24, MARGIN + 180, archTop - 24);
  b.drawArrow(MARGIN + 330, archTop - 20, MARGIN + 360, archTop - 20);
  b.drawArrow(MARGIN + 330, archTop - 42, MARGIN + 360, archTop - 65);
  b.drawArrow(MARGIN + 330, archTop - 54, MARGIN + 360, archTop - 110);
  b.drawArrow(MARGIN + 255, archTop - 60, MARGIN + 255, archTop - 82);

  // =========================================================================
  // PAGE 5: UML CLASS / DOMAIN ER DIAGRAM
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("6", "UML Class / Domain Entity-Relationship Diagram");
  b.paragraph(
    "Figure 3 models the core relational domain classes implemented in prisma/schema.prisma on Neon PostgreSQL, showing primary identifiers, key attributes, and cardinalities across Identity, Academic Structure, Assessment, and Finance."
  );

  const drawUmlClass = (
    x: number,
    topY: number,
    w: number,
    name: string,
    attrs: string[],
    headerColor = HIPE_GREEN
  ) => {
    const headerH = 18;
    const bodyH = attrs.length * 10.5 + 10;
    const totalH = headerH + bodyH;
    b.page.drawRectangle({ x, y: topY - headerH, width: w, height: headerH, color: headerColor });
    b.page.drawText(name, { x: x + 6, y: topY - 12.5, size: 8.5, font: b.bold, color: WHITE });
    b.page.drawRectangle({
      x,
      y: topY - totalH,
      width: w,
      height: bodyH,
      color: WHITE,
      borderColor: headerColor,
      borderWidth: 0.9,
    });
    attrs.forEach((a, i) => {
      b.page.drawText(a, {
        x: x + 6,
        y: topY - headerH - 11 - i * 10.5,
        size: 7.4,
        font: b.font,
        color: TEXT_DARK,
      });
    });
    return { x, y: topY - totalH, w, h: totalH, topY };
  };

  const cTop = b.y - 10;
  // Row 1: Academic Hierarchy
  const cFac = drawUmlClass(MARGIN, cTop, 114, "Faculty", ["+ id: String (PK)", "+ code: String (UQ)", "+ name: String", "+ deanName: String?"]);
  const cDept = drawUmlClass(MARGIN + 132, cTop, 118, "Department", ["+ id: String (PK)", "+ code: String (UQ)", "+ name: String", "+ facultyId: String (FK)"]);
  const cProg = drawUmlClass(MARGIN + 268, cTop, 118, "Programme", ["+ id: String (PK)", "+ code: String (UQ)", "+ degreeType: String", "+ minCredits: Int", "+ departmentId (FK)"]);
  const cYear = drawUmlClass(MARGIN + 402, cTop, 105, "AcademicYear", ["+ id: String (PK)", "+ name: String", "+ isCurrent: Bool", "-> Semester (1..*)"]);

  b.drawArrow(cFac.x + cFac.w, cTop - 26, cDept.x, cTop - 26);
  b.drawArrow(cDept.x + cDept.w, cTop - 26, cProg.x, cTop - 26);

  // Row 2: Identity & People
  const r2Top = cTop - 118;
  const cUser = drawUmlClass(MARGIN, r2Top, 114, "User (Clerk ID)", ["+ id: String (PK)", "+ username: String", "+ email: String (UQ)", "+ role: Role", "+ isActive: Bool"], HIPE_GOLD);
  const cLec = drawUmlClass(MARGIN + 132, r2Top, 118, "Lecturer", ["+ id: String (PK)", "+ staffId: String (UQ)", "+ title, specialization", "+ departmentId (FK)", "+ userId (UQ FK)"]);
  const cStu = drawUmlClass(MARGIN + 268, r2Top, 118, "Student", ["+ id: String (PK)", "+ matricule (UQ)", "+ programmeId (FK)", "+ currentLevelId (FK)", "+ academicStatus"]);
  const cCourse = drawUmlClass(MARGIN + 402, r2Top, 105, "Course", ["+ id: String (PK)", "+ code: String (UQ)", "+ creditUnits: Int", "+ courseType", "+ prerequisites[]"]);

  b.drawArrow(cUser.x + cUser.w, r2Top - 25, cLec.x, r2Top - 25);
  b.drawArrow(cProg.x + 55, cProg.y, cStu.x + 55, r2Top);
  b.drawArrow(cDept.x + 55, cDept.y, cLec.x + 55, r2Top);

  // Row 3: Registrations, Grading & Finance
  const r3Top = r2Top - 135;
  const cAlloc = drawUmlClass(MARGIN, r3Top, 118, "CourseAllocation", ["+ id: String (PK)", "+ courseId (FK)", "+ lecturerId (FK)", "+ semesterId (FK)", "-> Timetable, Material"]);
  const cReg = drawUmlClass(MARGIN + 134, r3Top, 118, "CourseRegistration", ["+ id: String (PK)", "+ studentId (FK)", "+ courseId (FK)", "+ semesterId (FK)", "+ isCarryover: Bool"]);
  const cRes = drawUmlClass(MARGIN + 268, r3Top, 118, "CourseResult", ["+ caScore (/30)", "+ examScore (/70)", "+ totalScore (/100)", "+ letterGrade, GP", "+ status: ResultStatus"]);
  const cFee = drawUmlClass(MARGIN + 402, r3Top, 105, "FeeAccount & Pay", ["+ totalBilled: Int", "+ totalDiscount: Int", "+ totalPaid, balance", "-> Payment (MoMo/OM)", "+ receiptNumber"]);

  b.drawArrow(cLec.x + 30, cLec.y, cAlloc.x + 60, r3Top);
  b.drawArrow(cStu.x + 30, cStu.y, cReg.x + 80, r3Top);
  b.drawArrow(cReg.x + cReg.w, r3Top - 32, cRes.x, r3Top - 32);
  b.drawArrow(cStu.x + cStu.w, r2Top - 50, cFee.x, r3Top - 18);

  b.y = r3Top - 115;
  b.subHeading("Key Relational Constraints & Integrity Rules");
  b.bullet("Composite Uniqueness", "(courseId, lecturerId, semesterId) on CourseAllocation; (studentId, courseId, semesterId) on CourseRegistration; (studentId, semesterId) on SemesterSummary.");
  b.bullet("Idempotency & Audit", "Payment enforces unique idempotencyKey, providerRef, and receiptNumber; AuditLog indexes actorId, entityType, and createdAt.");
  b.bullet("Cascade Safety", "User.id updates cascade across AdminProfile, Lecturer, and Student (enabling seamless Clerk Dev -> Production migration without data loss).");

  // =========================================================================
  // PAGE 6: UML SEQUENCE DIAGRAM + UML STATE MACHINE DIAGRAM
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("7", "UML Sequence Diagram — Verified Mobile Money Payment");
  b.paragraph(
    "Figure 4 details the end-to-end MTN Mobile Money & Orange Money payment verification sequence. Crucially, the system never credits a student's fee balance from frontend callbacks; settlement occurs only after HMAC webhook signature validation and server-to-server provider confirmation."
  );

  const seqTop = b.y - 8;
  const lifelines = [
    { name: "Student UI", x: MARGIN + 42 },
    { name: "Server Action", x: MARGIN + 150 },
    { name: "Neon DB", x: MARGIN + 258 },
    { name: "MoMo / OM API", x: MARGIN + 366 },
    { name: "Webhook API", x: MARGIN + 468 },
  ];
  const seqBottom = seqTop - 228;

  for (const lf of lifelines) {
    b.page.drawRectangle({
      x: lf.x - 40,
      y: seqTop - 22,
      width: 80,
      height: 22,
      color: HIPE_GREEN,
    });
    const tw = b.bold.widthOfTextAtSize(lf.name, 7.8);
    b.page.drawText(lf.name, {
      x: lf.x - tw / 2,
      y: seqTop - 14,
      size: 7.8,
      font: b.bold,
      color: WHITE,
    });
    b.page.drawLine({
      start: { x: lf.x, y: seqTop - 22 },
      end: { x: lf.x, y: seqBottom },
      thickness: 0.8,
      color: BORDER,
      dashArray: [4, 3],
    });
  }

  const msgs: { from: number; to: number; y: number; text: string; dashed?: boolean }[] = [
    { from: 0, to: 1, y: seqTop - 44, text: "1. initiatePayment(XAF, MTN/OM, phone)" },
    { from: 1, to: 3, y: seqTop - 68, text: "2. POST /direct-pay (idempotencyKey)" },
    { from: 3, to: 1, y: seqTop - 90, text: "3. providerRef + USSD prompt sent", dashed: true },
    { from: 1, to: 2, y: seqTop - 112, text: "4. Insert Payment (status = PENDING)" },
    { from: 3, to: 4, y: seqTop - 140, text: "5. POST /api/webhooks/payments (HMAC)" },
    { from: 4, to: 3, y: seqTop - 164, text: "6. GET /payment-status (Server Verify)" },
    { from: 4, to: 2, y: seqTop - 188, text: "7. Tx: SUCCESS + Credit Balance + Receipt" },
    { from: 0, to: 2, y: seqTop - 212, text: "8. Download Verifiable HIPE PDF Receipt", dashed: true },
  ];

  for (const m of msgs) {
    const x1 = lifelines[m.from].x;
    const x2 = lifelines[m.to].x;
    b.drawArrow(x1, m.y, x2, m.y, m.dashed ? TEXT_MUTED : HIPE_GREEN, Boolean(m.dashed));
    const lx = Math.min(x1, x2) + 6;
    b.page.drawText(m.text, {
      x: lx,
      y: m.y + 4,
      size: 7.4,
      font: b.font,
      color: TEXT_DARK,
    });
  }

  b.y = seqBottom - 26;

  // UML State Machine Diagram: Results Approval
  b.sectionHeading("8", "UML State Machine — Examination Results Workflow");
  b.paragraph(
    "Figure 5 shows the enforced state machine for CourseResult records. Lecturers cannot edit marks once SUBMITTED, and students only see grades, updated GPA/CGPA, and official transcript entries once an authorized Admin transitions the course to PUBLISHED."
  );

  const stY = b.y - 46;
  const drawState = (x: number, y: number, w: number, h: number, title: string, sub: string, fill = WHITE, border = HIPE_GREEN) => {
    b.page.drawRectangle({ x, y, width: w, height: h, color: fill, borderColor: border, borderWidth: 1.3 });
    const tw = b.bold.widthOfTextAtSize(title, 8.5);
    b.page.drawText(title, { x: x + (w - tw) / 2, y: y + h - 15, size: 8.5, font: b.bold, color: border });
    const sw = b.font.widthOfTextAtSize(sub, 7);
    b.page.drawText(sub, { x: x + (w - sw) / 2, y: y + 8, size: 7, font: b.font, color: TEXT_MUTED });
  };

  // Start node
  b.page.drawCircle({ x: MARGIN + 10, y: stY + 20, size: 6, color: HIPE_GREEN });
  b.drawArrow(MARGIN + 16, stY + 20, MARGIN + 34, stY + 20);

  drawState(MARGIN + 34, stY, 92, 40, "DRAFT", "Lecturer enters /100", BG_LIGHT);
  b.drawArrow(MARGIN + 126, stY + 20, MARGIN + 158, stY + 20);
  b.page.drawText("Submit", { x: MARGIN + 130, y: stY + 25, size: 7, font: b.bold, color: HIPE_GREEN });

  drawState(MARGIN + 158, stY, 98, 40, "SUBMITTED", "Locked from Lecturer", HIPE_GOLD_SOFT, HIPE_GOLD);
  b.drawArrow(MARGIN + 256, stY + 20, MARGIN + 290, stY + 20);
  b.page.drawText("Approve", { x: MARGIN + 259, y: stY + 25, size: 7, font: b.bold, color: HIPE_GREEN });

  drawState(MARGIN + 290, stY, 92, 40, "APPROVED", "Admin Verified", HIPE_GREEN_SOFT);
  b.drawArrow(MARGIN + 382, stY + 20, MARGIN + 412, stY + 20);
  b.page.drawText("Publish", { x: MARGIN + 384, y: stY + 25, size: 7, font: b.bold, color: HIPE_GREEN });

  drawState(MARGIN + 412, stY, 94, 40, "PUBLISHED", "GPA & Transcript Live", HIPE_GREEN, HIPE_GREEN);
  // Overwrite white text on solid green PUBLISHED box
  const pubW = b.bold.widthOfTextAtSize("PUBLISHED", 8.5);
  b.page.drawText("PUBLISHED", { x: MARGIN + 412 + (94 - pubW) / 2, y: stY + 25, size: 8.5, font: b.bold, color: WHITE });
  const pubSubW = b.font.widthOfTextAtSize("GPA & Transcript Live", 7);
  b.page.drawText("GPA & Transcript Live", { x: MARGIN + 412 + (94 - pubSubW) / 2, y: stY + 8, size: 7, font: b.font, color: HIPE_GOLD });

  // REJECTED branch below
  const rejY = stY - 68;
  drawState(MARGIN + 158, rejY, 98, 36, "REJECTED", "Admin sends reason", WHITE, RED);
  b.drawArrow(MARGIN + 207, stY, MARGIN + 207, rejY + 36, RED);
  b.page.drawText("Reject", { x: MARGIN + 212, y: stY - 18, size: 7, font: b.bold, color: RED });
  // Loop back from REJECTED -> DRAFT
  b.drawArrow(MARGIN + 158, rejY + 18, MARGIN + 80, rejY + 18, HIPE_GREEN, true);
  b.drawArrow(MARGIN + 80, rejY + 18, MARGIN + 80, stY, HIPE_GREEN, true);
  b.page.drawText("Lecturer revises", { x: MARGIN + 88, y: rejY + 22, size: 7, font: b.italic, color: TEXT_MUTED });

  // =========================================================================
  // PAGE 7: KEY MODULES WALKTHROUGH & VERIFICATION
  // =========================================================================
  b.addPage(true);
  b.sectionHeading("9", "Key System Modules & Verification Strategy");

  b.subHeading("Core Subsystems Implemented");
  b.bullet(
    "1. Authentication, 3-Role RBAC & Audit Trail",
    "Powered by Clerk Production (v7 Core 3) with self-service Forgot Password, Client Trust email verification, Admin Reset Password, granular AdminPermission flags, and immutable AuditLog records."
  );
  b.bullet(
    "2. Configurable Academic Hierarchy & Course Catalogue",
    "Supports unlimited Faculties, Departments, Programmes, Levels (100-500+), Academic Years, Semesters, Courses with Prerequisites, and Duplicate-Safe Lecturer Allocations."
  );
  b.bullet(
    "3. Automated Admissions & 360-Degree Profiles",
    "One-click admission approval provisions Clerk accounts (default password Hipe@2026), auto-generates unique matriculation numbers, initializes tuition accounts, and unlocks full 360-degree Student and Lecturer profile views."
  );
  b.bullet(
    "4. Course Registration, Timetables & Coursework",
    "Rule-validated student self-registration (window, prerequisites, credit limits, carryovers, fee-hold toggle), Lecture & Exam Timetables, Attendance tracking, Learning Materials, and Assignment submissions with grading."
  );
  b.bullet(
    "5. 100-Point / 4.0 GPA Grading, Progression & PDF Transcripts",
    "Pure domain grading engine (CA /30 + Exam /70 = Total /100, pass mark 50, A-F boundaries), repeat-course CGPA replacement, end-of-year level progression, and HIPE-branded verifiable PDF Transcripts."
  );
  b.bullet(
    "6. University Finance & Mobile Money (XAF)",
    "Fee Structures, Scholarships/Discounts, Student Fee Ledgers, MTN MoMo & Orange Money adapter (Fapshi + Sandbox), HMAC webhook verification, and HIPE-branded PDF Payment Receipts."
  );
  b.bullet(
    "7. Statistical Analytics, Global Search & Responsive UX",
    "Instant native SVG charts on all three role dashboards, Global Ctrl+K Search bar, table search filters, light/dark mode, and mobile/tablet slide-out navigation drawer."
  );

  b.subHeading("Quality Assurance & Verification Summary");
  b.drawTable(
    ["Verification Layer", "Tool / Method", "Coverage & Result"],
    [120, 120, CONTENT_W - 240],
    [
      ["Domain Unit Tests", "Vitest (`npm test`)", "17 automated tests covering grading/GPA/carryover logic, registration rules, 3-role RBAC guards, and HMAC payment webhook verification."],
      ["Static Type Safety", "TypeScript (`tsc --noEmit`)", "Strict type checking across all Server Actions, Prisma queries, API routes, and UI components (0 errors)."],
      ["Schema Validation", "Prisma CLI", "Relational integrity, composite unique keys, and Neon PostgreSQL synchronization verified."],
      ["Production Build", "Next.js 15 + Vercel", "Optimized production bundle with force-dynamic dashboard routes and live Clerk Production authentication."],
    ]
  );

  const bytes = await b.doc.save();
  const outPath = path.resolve(process.cwd(), "HIPE_UMS_System_Documentation.pdf");
  fs.writeFileSync(outPath, bytes);
  console.log(`DOCUMENTATION_PDF_OK path=${outPath} pages=${b.pageNum} bytes=${bytes.byteLength}`);
}

generateDocumentationPdf().catch((err) => {
  console.error(err);
  process.exit(1);
});
