/**
 * Fast, Batched, Non-Destructive Demo & Presentation Enrichment Seed for HIPE UMS.
 *
 * Preserves ALL existing users, students, lecturers, departments, and courses.
 * Uses batched createMany({ skipDuplicates: true }) for fast remote Neon execution.
 *
 * Run: npx ts-node -P prisma/tsconfig.seed.json prisma/seed-demo-rich.ts
 */

import fs from "fs";
import path from "path";
import {
  PrismaClient,
  Role,
  UserSex,
  SemesterType,
  CourseType,
  RegistrationStatus,
  DayOfWeek,
  AttendanceStatus,
  ResultStatus,
  AcademicStatus,
  PaymentMethod,
  PaymentStatus,
  NotificationType,
} from "@prisma/client";

function loadEnvFile() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnvFile();

function buildNeonUrl() {
  const raw = process.env.DATABASE_URL || "";
  if (!raw) return undefined;
  const sep = raw.includes("?") ? "&" : "?";
  const extras: string[] = [];
  if (!raw.includes("connect_timeout=")) extras.push("connect_timeout=60");
  if (!raw.includes("pool_timeout=")) extras.push("pool_timeout=60");
  return extras.length ? `${raw}${sep}${extras.join("&")}` : raw;
}

const prisma = new PrismaClient({
  datasources: { db: { url: buildNeonUrl() } },
});

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9999.13) * 10000;
  return x - Math.floor(x);
}

const FIRST_NAMES_MALE = [
  "Emmanuel", "Jean-Paul", "Samuel", "Patrick", "Christian", "Alain", "Serge",
  "Olivier", "Francis", "Eric", "Hervé", "Benoît", "Thierry", "Michel", "Gérard",
  "Armand", "Didier", "Fabrice", "Rodrigue", "Valery", "Lionel", "Cedric", "Boris",
  "Stéphane", "Luc", "Blaise", "Martial", "Félix", "Raymond", "Joseph",
];

const FIRST_NAMES_FEMALE = [
  "Marie-Claire", "Sandrine", "Chantal", "Nadine", "Sylvie", "Estelle", "Béatrice",
  "Clarisse", "Mireille", "Carine", "Solange", "Viviane", "Odette", "Hélène", "Aline",
  "Gisèle", "Josiane", "Céline", "Patricia", "Monique", "Lydie", "Florence", "Brigitte",
  "Pauline", "Evelyne", "Nathalie", "Valérie", "Bernadette", "Angèle", "Thérèse",
];

const LAST_NAMES = [
  "Nkou", "Tchoua", "Mbarga", "Nkem", "Kamga", "Fotsing", "Ndongo", "Atangana",
  "Biyong", "Etoa", "Meka", "Nguema", "Tagne", "Kouam", "Simen", "Nana",
  "Tchatchoua", "Foning", "Wamba", "Kengne", "Djoumessi", "Ndzana", "Olinga",
  "Mballa", "Eyenga", "Onana", "Ngono", "Abega", "Belinga", "Moukoko",
  "Essomba", "Mvondo", "Nkolo", "Zambo", "Kamdoum", "Simo", "Talla", "Njoya",
  "Fokou", "Lontsi", "Kenfack", "Dongmo", "Ymele", "Tsafack", "Nguefack",
];

const TITLES = ["Prof.", "Dr.", "Dr.", "Dr.", "Engr.", "Mr.", "Mrs."];

const SPECIALIZATIONS: Record<string, string[]> = {
  CSC: [
    "Artificial Intelligence & Machine Learning",
    "Software Engineering & Architecture",
    "Cybersecurity & Network Defense",
    "Distributed Systems & Cloud Computing",
    "Database Systems & Big Data",
    "Operating Systems & Compilers",
    "Computer Vision & Robotics",
    "Web & Mobile Application Engineering",
    "Human-Computer Interaction",
    "Algorithms & Computational Theory",
  ],
  EEE: [
    "Power Systems & Smart Grids",
    "Embedded Systems & IoT",
    "Control Systems Engineering",
    "Telecommunications & Signal Processing",
    "Renewable Energy Systems",
    "VLSI & Microelectronics",
    "High Voltage Engineering",
    "Electromagnetics & RF Design",
    "Industrial Automation & Robotics",
    "Digital Electronics & FPGA",
  ],
  ACC: [
    "Corporate Finance & Valuation",
    "Financial Accounting & IFRS",
    "Auditing & Assurance Services",
    "Taxation & Fiscal Policy",
    "Management & Cost Accounting",
    "Banking & Financial Markets",
    "Risk Management & Derivatives",
    "Public Sector Accounting",
    "Investment & Portfolio Management",
    "Forensic Accounting & Compliance",
  ],
};

interface CourseTemplate {
  code: string;
  title: string;
  creditUnits: number;
  levelCode: string;
  deptCode: string;
  courseType: CourseType;
}

const COURSE_CATALOGUE: CourseTemplate[] = [
  // CSC Level 100
  { code: "CSC101", title: "Introduction to Computer Science & Programming", creditUnits: 6, levelCode: "100", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC103", title: "Discrete Mathematics", creditUnits: 6, levelCode: "100", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC105", title: "Computer Architecture & Digital Logic", creditUnits: 4, levelCode: "100", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC107", title: "Web Development Fundamentals", creditUnits: 4, levelCode: "100", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC109", title: "Communication Skills & Technical Writing", creditUnits: 3, levelCode: "100", deptCode: "CSC", courseType: CourseType.ELECTIVE },
  // CSC Level 200
  { code: "CSC201", title: "Data Structures & Algorithms", creditUnits: 6, levelCode: "200", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC203", title: "Database Management Systems", creditUnits: 5, levelCode: "200", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC205", title: "Object-Oriented Programming (Java/TypeScript)", creditUnits: 5, levelCode: "200", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC207", title: "Computer Networks & Protocols", creditUnits: 4, levelCode: "200", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC209", title: "Probability & Statistics for Computing", creditUnits: 4, levelCode: "200", deptCode: "CSC", courseType: CourseType.ELECTIVE },
  // CSC Level 300
  { code: "CSC301", title: "Software Engineering & Agile Systems", creditUnits: 6, levelCode: "300", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC303", title: "Operating Systems & Concurrency", creditUnits: 5, levelCode: "300", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC305", title: "Artificial Intelligence & Machine Learning", creditUnits: 5, levelCode: "300", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC307", title: "Information Security & Cryptography", creditUnits: 4, levelCode: "300", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC309", title: "Cloud Computing & DevOps Engineering", creditUnits: 4, levelCode: "300", deptCode: "CSC", courseType: CourseType.COMPULSORY },
  { code: "CSC311", title: "Mobile Application Development", creditUnits: 3, levelCode: "300", deptCode: "CSC", courseType: CourseType.ELECTIVE },

  // EEE Level 100
  { code: "EEE101", title: "Circuit Theory & Electrical Fundamentals", creditUnits: 6, levelCode: "100", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE103", title: "Engineering Mathematics I", creditUnits: 5, levelCode: "100", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE105", title: "Applied Physics for Engineers", creditUnits: 5, levelCode: "100", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE107", title: "Engineering Drawing & CAD", creditUnits: 4, levelCode: "100", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE109", title: "Workshop Practice & Electrical Safety", creditUnits: 3, levelCode: "100", deptCode: "EEE", courseType: CourseType.ELECTIVE },
  // EEE Level 200
  { code: "EEE201", title: "Analog Electronics & Amplifiers", creditUnits: 5, levelCode: "200", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE203", title: "Digital Logic & Microprocessors", creditUnits: 5, levelCode: "200", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE205", title: "Electromagnetic Fields & Waves", creditUnits: 5, levelCode: "200", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE207", title: "Signals & Linear Systems", creditUnits: 4, levelCode: "200", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE209", title: "Electrical Machines I", creditUnits: 4, levelCode: "200", deptCode: "EEE", courseType: CourseType.ELECTIVE },
  // EEE Level 300
  { code: "EEE301", title: "Power Systems Analysis & Protection", creditUnits: 6, levelCode: "300", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE303", title: "Control Systems Engineering", creditUnits: 5, levelCode: "300", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE305", title: "Embedded Systems & IoT Design", creditUnits: 5, levelCode: "300", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE307", title: "Telecommunications Engineering", creditUnits: 4, levelCode: "300", deptCode: "EEE", courseType: CourseType.COMPULSORY },
  { code: "EEE309", title: "Renewable Energy & Solar Microgrids", creditUnits: 4, levelCode: "300", deptCode: "EEE", courseType: CourseType.ELECTIVE },

  // ACC Level 100
  { code: "ACC101", title: "Principles of Financial Accounting", creditUnits: 6, levelCode: "100", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC103", title: "Microeconomics & Market Analysis", creditUnits: 5, levelCode: "100", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC105", title: "Business Mathematics & Statistics", creditUnits: 5, levelCode: "100", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC107", title: "Commercial & Corporate Law", creditUnits: 4, levelCode: "100", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC109", title: "Introduction to Business Management", creditUnits: 3, levelCode: "100", deptCode: "ACC", courseType: CourseType.ELECTIVE },
  // ACC Level 200
  { code: "ACC201", title: "Intermediate Financial Reporting (IFRS)", creditUnits: 6, levelCode: "200", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC203", title: "Cost & Management Accounting", creditUnits: 5, levelCode: "200", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC205", title: "Corporate Finance & Capital Budgeting", creditUnits: 5, levelCode: "200", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC207", title: "Taxation & Fiscal Compliance (OHADA)", creditUnits: 4, levelCode: "200", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC209", title: "Accounting Information Systems", creditUnits: 4, levelCode: "200", deptCode: "ACC", courseType: CourseType.ELECTIVE },
  // ACC Level 300
  { code: "ACC301", title: "Advanced Financial Accounting & Consolidation", creditUnits: 6, levelCode: "300", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC303", title: "Auditing, Assurance & Internal Control", creditUnits: 5, levelCode: "300", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC305", title: "Financial Markets & Portfolio Management", creditUnits: 5, levelCode: "300", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC307", title: "Strategic Financial Management", creditUnits: 4, levelCode: "300", deptCode: "ACC", courseType: CourseType.COMPULSORY },
  { code: "ACC309", title: "Corporate Governance & Professional Ethics", creditUnits: 4, levelCode: "300", deptCode: "ACC", courseType: CourseType.ELECTIVE },
];

const DAYS: DayOfWeek[] = [
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
];

const TIME_SLOTS = [
  { start: "08:00", end: "10:00" },
  { start: "10:15", end: "12:15" },
  { start: "13:30", end: "15:30" },
  { start: "15:45", end: "17:45" },
];

const VENUES: Record<string, string[]> = {
  CSC: ["Amphi A (Tech)", "Lab CS-101", "Lab CS-204", "Room B201", "Innovation Hub"],
  EEE: ["Eng Hall 1", "Electronics Lab E-102", "Power Lab E-205", "Room E108", "Amphi B"],
  ACC: ["Business Hall 1", "Finance Seminar F-104", "Room C202", "Amphi C", "Executive Room 2"],
};

const ATTENDANCE_TOPICS = [
  "Week 1: Course Overview, Syllabus & Core Foundations",
  "Week 2: Theoretical Frameworks & Key Principles",
  "Week 3: Practical Case Study & Guided Lab",
  "Week 4: Applied Problem Solving & Group Workshop",
  "Week 5: Mid-Semester Review & Continuous Assessment",
  "Week 6: Advanced Topics & Real-World Applications",
];

function computeGrade100(total: number): { letter: string; gp: number; passed: boolean } {
  if (total >= 80) return { letter: "A", gp: 4.0, passed: true };
  if (total >= 70) return { letter: "B+", gp: 3.5, passed: true };
  if (total >= 60) return { letter: "B", gp: 3.0, passed: true };
  if (total >= 55) return { letter: "C+", gp: 2.5, passed: true };
  if (total >= 50) return { letter: "C", gp: 2.0, passed: true };
  return { letter: "F", gp: 0.0, passed: false };
}

async function main() {
  const t0 = Date.now();
  console.log("=== Fast Batched HIPE UMS Presentation Enrichment Seed ===");

  // 1. Ensure 100-point Grading Policy is default
  await prisma.gradingPolicy.updateMany({ data: { isDefault: false } });
  let policy = await prisma.gradingPolicy.findFirst({ where: { maxMark: 100 } });
  if (!policy) {
    policy = await prisma.gradingPolicy.create({
      data: {
        name: "HIPE Standard 100-Point / 4.0 GPA (CA 30 + Exam 70)",
        isDefault: true,
        maxMark: 100,
        caWeight: 30,
        examWeight: 70,
        passMark: 50,
        gpaScale: 4.0,
        probationGpaThreshold: 2.0,
        boundaries: {
          create: [
            { letter: "A", minScore: 80, maxScore: 100, gradePoint: 4.0, remark: "Excellent" },
            { letter: "B+", minScore: 70, maxScore: 79.99, gradePoint: 3.5, remark: "Very Good" },
            { letter: "B", minScore: 60, maxScore: 69.99, gradePoint: 3.0, remark: "Good" },
            { letter: "C+", minScore: 55, maxScore: 59.99, gradePoint: 2.5, remark: "Fair" },
            { letter: "C", minScore: 50, maxScore: 54.99, gradePoint: 2.0, remark: "Pass" },
            { letter: "F", minScore: 0, maxScore: 49.99, gradePoint: 0.0, remark: "Fail" },
          ],
        },
      },
    });
  } else {
    await prisma.gradingPolicy.update({
      where: { id: policy.id },
      data: { isDefault: true, caWeight: 30, examWeight: 70, passMark: 50, maxMark: 100 },
    });
  }
  console.log(`[1/7] Policy ready (${policy.name}) in ${Date.now() - t0}ms`);

  // 2. Load core metadata in parallel
  const [departments, levels, currentYear, adminUser] = await Promise.all([
    prisma.department.findMany({ include: { programmes: true } }),
    prisma.academicLevel.findMany(),
    prisma.academicYear.findFirst({ where: { isCurrent: true }, include: { semesters: true } }),
    prisma.user.findFirst({ where: { role: Role.ADMIN } }),
  ]);
  if (!currentYear) throw new Error("No active AcademicYear found.");
  const currentSemester = currentYear.semesters.find((s) => s.isCurrent) || currentYear.semesters[0];
  if (!currentSemester) throw new Error("No active Semester found.");
  const adminId = adminUser?.id || "system_admin";

  const levelByCode = new Map(levels.map((l) => [l.code, l]));
  const deptByCode = new Map(departments.map((d) => [d.code, d]));

  // 3. Batch-insert 30 Lecturers per Department (skip if already seeded!)
  const existingLecCount = await prisma.lecturer.count();
  if (existingLecCount < departments.length * 30) {
    const userRows: { id: string; username: string; email: string; role: Role; isActive: boolean }[] = [];
    const lecRows: {
      userId: string;
      staffId: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      address: string;
      sex: UserSex;
      title: string;
      specialization: string;
      departmentId: string;
    }[] = [];

    for (let dIdx = 0; dIdx < departments.length; dIdx++) {
      const dept = departments[dIdx];
      const specs = SPECIALIZATIONS[dept.code] || [
        `${dept.name} Theory & Practice`,
        `Applied ${dept.name}`,
        `Advanced Research in ${dept.name}`,
      ];
      for (let i = 1; i <= 30; i++) {
        const idx = dIdx * 100 + i;
        const isFemale = i % 3 === 0;
        const firstName = isFemale
          ? FIRST_NAMES_FEMALE[(idx - 1) % FIRST_NAMES_FEMALE.length]
          : FIRST_NAMES_MALE[(idx - 1) % FIRST_NAMES_MALE.length];
        const lastName = LAST_NAMES[(idx * 7 + dIdx * 11) % LAST_NAMES.length];
        const padded = String(i).padStart(3, "0");
        const staffId = `HIPE-LEC-${dept.code}-${padded}`;
        const username = `lec_${dept.code.toLowerCase()}_${padded}`;
        const email = `${username}@hipe.edu.cm`;
        const userId = `seed_lec_${dept.code.toLowerCase()}_${padded}`;

        userRows.push({ id: userId, username, email, role: Role.LECTURER, isActive: true });
        lecRows.push({
          userId,
          staffId,
          firstName,
          lastName,
          email,
          phone: `+237 6${70 + (idx % 25)} ${String(100 + ((idx * 17) % 899))} ${String(100 + ((idx * 31) % 899))}`,
          address: idx % 2 === 0 ? "Yaoundé, Cameroon" : "Douala, Cameroon",
          sex: isFemale ? UserSex.FEMALE : UserSex.MALE,
          title: TITLES[idx % TITLES.length],
          specialization: specs[idx % specs.length],
          departmentId: dept.id,
        });
      }
    }

    const uRes = await prisma.user.createMany({ data: userRows, skipDuplicates: true });
    const lRes = await prisma.lecturer.createMany({ data: lecRows, skipDuplicates: true });
    console.log(`[2/7] Lecturers batch inserted: +${lRes.count} (users +${uRes.count}) in ${Date.now() - t0}ms`);
  } else {
    console.log(`[2/7] Lecturers already seeded (${existingLecCount}), skipping in ${Date.now() - t0}ms`);
  }

  // 4. Batch-insert Courses (skip if already seeded!)
  const existingCourseCount = await prisma.course.count();
  if (existingCourseCount < COURSE_CATALOGUE.length) {
    const courseRows = COURSE_CATALOGUE.map((tpl) => {
      const dept = deptByCode.get(tpl.deptCode);
      const level = levelByCode.get(tpl.levelCode);
      if (!dept || !level) return null;
      const prog = dept.programmes[0];
      return {
        code: tpl.code,
        title: tpl.title,
        description: `Core ${dept.name} course covering foundational and applied concepts in ${tpl.title}.`,
        creditUnits: tpl.creditUnits,
        courseType: tpl.courseType,
        departmentId: dept.id,
        programmeId: prog?.id || null,
        levelId: level.id,
        semesterType: SemesterType.FIRST,
        isActive: true,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    const cRes = await prisma.course.createMany({ data: courseRows, skipDuplicates: true });
    console.log(`[3/7] Courses batch inserted: +${cRes.count} in ${Date.now() - t0}ms`);
  } else {
    console.log(`[3/7] Courses already seeded (${existingCourseCount}), skipping in ${Date.now() - t0}ms`);
  }

  // 5. Batch-insert CourseAllocations, Timetables, ExamTimetables, Materials, Assignments, AttendanceSessions
  const [allCourses, allLecturers, existingAllocs] = await Promise.all([
    prisma.course.findMany({ include: { department: true }, orderBy: { code: "asc" } }),
    prisma.lecturer.findMany({ select: { id: true, userId: true, departmentId: true }, orderBy: { staffId: "asc" } }),
    prisma.courseAllocation.findMany({
      where: { semesterId: currentSemester.id },
      select: { id: true, courseId: true, lecturerId: true },
    }),
  ]);

  const lecsByDept = new Map<string, { id: string; userId: string }[]>();
  for (const l of allLecturers) {
    const arr = lecsByDept.get(l.departmentId) || [];
    arr.push({ id: l.id, userId: l.userId });
    lecsByDept.set(l.departmentId, arr);
  }
  const existingAllocCourseIds = new Set(existingAllocs.map((a) => a.courseId));

  const newAllocRows: { courseId: string; lecturerId: string; semesterId: string }[] = [];
  allCourses.forEach((course, cIdx) => {
    if (existingAllocCourseIds.has(course.id)) return;
    const deptLecs = lecsByDept.get(course.departmentId) || [];
    if (deptLecs.length === 0) return;
    newAllocRows.push({
      courseId: course.id,
      lecturerId: deptLecs[cIdx % deptLecs.length].id,
      semesterId: currentSemester.id,
    });
  });

  const aRes = await prisma.courseAllocation.createMany({ data: newAllocRows, skipDuplicates: true });

  // Fetch all allocations for currentSemester with counts to avoid duplicates on re-run
  const [allAllocs, existingExamCourses] = await Promise.all([
    prisma.courseAllocation.findMany({
      where: { semesterId: currentSemester.id },
      include: {
        course: { include: { department: true } },
        lecturer: { select: { userId: true } },
        _count: { select: { timetables: true, materials: true, assignments: true, attendanceSessions: true } },
      },
      orderBy: { course: { code: "asc" } },
    }),
    prisma.examTimetable.findMany({
      where: { semesterId: currentSemester.id },
      select: { courseId: true },
    }),
  ]);

  const examCourseSet = new Set(existingExamCourses.map((e) => e.courseId));
  const allocByCourseId = new Map<string, (typeof allAllocs)[number]>();

  const ttRows: { courseAllocationId: string; dayOfWeek: DayOfWeek; startTime: string; endTime: string; venue: string }[] = [];
  const examRows: { courseId: string; semesterId: string; examDate: Date; startTime: string; endTime: string; venue: string; notes: string }[] = [];
  const matRows: { courseAllocationId: string; title: string; description: string; fileUrl: string; fileType: string; fileSize: number; uploadedById: string }[] = [];
  const assignRows: { courseAllocationId: string; title: string; description: string; maxScore: number; dueDate: Date; createdById: string }[] = [];
  const sessionRows: { courseAllocationId: string; date: Date; topic: string; createdById: string }[] = [];

  allAllocs.forEach((alloc, idx) => {
    if (!allocByCourseId.has(alloc.courseId)) {
      allocByCourseId.set(alloc.courseId, alloc);
    }
    const deptCode = alloc.course.department.code;
    const venueList = VENUES[deptCode] || ["Main Lecture Hall 1"];
    const venue = venueList[idx % venueList.length];

    if (alloc._count.timetables === 0) {
      const day = DAYS[idx % DAYS.length];
      const slot = TIME_SLOTS[Math.floor(idx / DAYS.length) % TIME_SLOTS.length];
      ttRows.push({
        courseAllocationId: alloc.id,
        dayOfWeek: day,
        startTime: slot.start,
        endTime: slot.end,
        venue,
      });
    }

    if (!examCourseSet.has(alloc.courseId)) {
      examCourseSet.add(alloc.courseId);
      const examDay = 2 + (idx % 12);
      const isMorning = idx % 2 === 0;
      examRows.push({
        courseId: alloc.courseId,
        semesterId: currentSemester.id,
        examDate: new Date(Date.UTC(2026, 1, examDay, isMorning ? 9 : 14, 0, 0)),
        startTime: isMorning ? "09:00" : "14:00",
        endTime: isMorning ? "12:00" : "17:00",
        venue,
        notes: "Bring Student ID Card & HIPE Exam Clearance Slip.",
      });
    }

    if (alloc._count.materials === 0) {
      matRows.push(
        {
          courseAllocationId: alloc.id,
          title: `${alloc.course.code} — Complete Lecture Notes (Modules 1–4)`,
          description: `Comprehensive lecture slides and worked examples for ${alloc.course.title}.`,
          fileUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
          fileType: "application/pdf",
          fileSize: 1245000 + idx * 12300,
          uploadedById: alloc.lecturer.userId,
        },
        {
          courseAllocationId: alloc.id,
          title: `${alloc.course.code} — Practical Lab & Revision Workbook`,
          description: "Practice problems, tutorial sheets, and past examination questions.",
          fileUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
          fileType: "application/pdf",
          fileSize: 845000 + idx * 9100,
          uploadedById: alloc.lecturer.userId,
        }
      );
    }

    if (alloc._count.assignments === 0) {
      assignRows.push(
        {
          courseAllocationId: alloc.id,
          title: `${alloc.course.code} Continuous Assessment Project 1`,
          description: `Apply core principles of ${alloc.course.title} to solve the case study and submit your report.`,
          maxScore: 20,
          dueDate: new Date(Date.UTC(2025, 11, 15, 23, 59, 0)),
          createdById: alloc.lecturer.userId,
        },
        {
          courseAllocationId: alloc.id,
          title: `${alloc.course.code} Final Term Practical Assignment`,
          description: "Comprehensive synthesis task preparing for the First Semester examination.",
          maxScore: 20,
          dueDate: new Date(Date.UTC(2027, 0, 20, 23, 59, 0)),
          createdById: alloc.lecturer.userId,
        }
      );
    }

    if (alloc._count.attendanceSessions === 0) {
      ATTENDANCE_TOPICS.forEach((topic, w) => {
        sessionRows.push({
          courseAllocationId: alloc.id,
          date: new Date(Date.UTC(2025, 9, 6 + w * 7, 9, 0, 0)),
          topic,
          createdById: alloc.lecturer.userId,
        });
      });
    }
  });

  if (ttRows.length) await prisma.classTimetable.createMany({ data: ttRows });
  if (examRows.length) await prisma.examTimetable.createMany({ data: examRows });
  if (matRows.length) await prisma.learningMaterial.createMany({ data: matRows });
  if (assignRows.length) await prisma.assignment.createMany({ data: assignRows });
  if (sessionRows.length) await prisma.attendanceSession.createMany({ data: sessionRows });
  console.log(
    `[4/7] Academic schedules & materials batched: alloc+${aRes.count}, tt+${ttRows.length}, exam+${examRows.length}, mat+${matRows.length}, assign+${assignRows.length}, sess+${sessionRows.length} in ${Date.now() - t0}ms`
  );

  // 6. Enrich EVERY Student in sequential batched operations (pool-safe)
  const allStudents = await prisma.student.findMany({
    include: {
      programme: true,
      currentLevel: true,
      feeAccounts: { where: { academicYearId: currentYear.id }, include: { payments: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  const allSessions = await prisma.attendanceSession.findMany({
    select: { id: true, courseAllocationId: true },
  });
  const allAssignments = await prisma.assignment.findMany({
    select: { id: true, courseAllocationId: true, dueDate: true },
    orderBy: { dueDate: "asc" },
  });

  const sessionsByAlloc = new Map<string, string[]>();
  for (const s of allSessions) {
    const arr = sessionsByAlloc.get(s.courseAllocationId) || [];
    arr.push(s.id);
    sessionsByAlloc.set(s.courseAllocationId, arr);
  }
  const firstAssignByAlloc = new Map<string, string>();
  for (const a of allAssignments) {
    if (!firstAssignByAlloc.has(a.courseAllocationId)) {
      firstAssignByAlloc.set(a.courseAllocationId, a.id);
    }
  }

  // 6a. Batch CourseRegistrations for all students
  const regRows: { studentId: string; courseId: string; semesterId: string; isCarryover: boolean; status: RegistrationStatus }[] = [];
  const studentTargetCourses = new Map<string, typeof allCourses>();

  for (const student of allStudents) {
    let targetCourses = allCourses.filter(
      (c) => c.departmentId === student.programme.departmentId && c.levelId === student.currentLevelId
    );
    if (targetCourses.length < 4) {
      targetCourses = allCourses.filter((c) => c.departmentId === student.programme.departmentId).slice(0, 5);
    } else {
      targetCourses = targetCourses.slice(0, 5);
    }
    studentTargetCourses.set(student.id, targetCourses);

    for (const course of targetCourses) {
      regRows.push({
        studentId: student.id,
        courseId: course.id,
        semesterId: currentSemester.id,
        isCarryover: false,
        status: RegistrationStatus.REGISTERED,
      });
    }
  }

  const rRes = await prisma.courseRegistration.createMany({ data: regRows, skipDuplicates: true });

  // Fetch all registrations for currentSemester
  const allRegs = await prisma.courseRegistration.findMany({
    where: { semesterId: currentSemester.id },
    include: { course: true, result: true },
  });

  // 6b. Batch CourseResults, AttendanceRecords, AssignmentSubmissions
  const resultRows: {
    registrationId: string;
    gradingPolicyId: string;
    caScore: number;
    examScore: number;
    totalScore: number;
    letterGrade: string;
    gradePoint: number;
    isPassed: boolean;
    status: ResultStatus;
    submittedById: string;
    submittedAt: Date;
    approvedById: string;
    approvedAt: Date;
    publishedAt: Date;
  }[] = [];
  const old20ResultsToUpgrade: { id: string; ca: number; exam: number; total: number; letter: string; gp: number; passed: boolean }[] = [];

  const attRows: { sessionId: string; studentId: string; status: AttendanceStatus; remark: string | null }[] = [];
  const subRows: {
    assignmentId: string;
    studentId: string;
    fileUrl: string;
    notes: string;
    score: number;
    feedback: string;
    gradedAt: Date;
    gradedById: string;
  }[] = [];

  const studentIdxMap = new Map(allStudents.map((s, i) => [s.id, i]));
  const gpaCalcByStudent = new Map<string, { attempted: number; earned: number; weightedGp: number }>();

  allRegs.forEach((reg, idx) => {
    const sIdx = studentIdxMap.get(reg.studentId) ?? idx;
    const alloc = allocByCourseId.get(reg.courseId);
    const caScore = Math.round((19 + seededRand((sIdx + 1) * 37 + (idx + 1) * 13) * 10) * 10) / 10;
    const examScore = Math.round((44 + seededRand((sIdx + 1) * 71 + idx * 19) * 23) * 10) / 10;
    const totalScore = Math.min(100, Math.round((caScore + examScore) * 10) / 10);
    const { letter, gp, passed } = computeGrade100(totalScore);

    let effectiveGp = gp;
    let effectivePassed = passed;

    if (!reg.result) {
      resultRows.push({
        registrationId: reg.id,
        gradingPolicyId: policy!.id,
        caScore,
        examScore,
        totalScore,
        letterGrade: letter,
        gradePoint: gp,
        isPassed: passed,
        status: ResultStatus.PUBLISHED,
        submittedById: alloc?.lecturer.userId || adminId,
        submittedAt: new Date(Date.UTC(2026, 1, 18, 10, 0, 0)),
        approvedById: adminId,
        approvedAt: new Date(Date.UTC(2026, 1, 20, 14, 0, 0)),
        publishedAt: new Date(Date.UTC(2026, 1, 21, 9, 0, 0)),
      });
    } else if (reg.result.totalScore <= 20 && reg.result.gradingPolicyId !== policy!.id) {
      old20ResultsToUpgrade.push({ id: reg.result.id, ca: caScore, exam: examScore, total: totalScore, letter, gp, passed });
    } else {
      effectiveGp = reg.result.gradePoint;
      effectivePassed = reg.result.isPassed;
    }

    const acc = gpaCalcByStudent.get(reg.studentId) || { attempted: 0, earned: 0, weightedGp: 0 };
    acc.attempted += reg.course.creditUnits;
    if (effectivePassed) acc.earned += reg.course.creditUnits;
    acc.weightedGp += effectiveGp * reg.course.creditUnits;
    gpaCalcByStudent.set(reg.studentId, acc);

    // Attendance records
    if (alloc) {
      const sessIds = sessionsByAlloc.get(alloc.id) || [];
      sessIds.forEach((sessId, sessIdx) => {
        const roll = seededRand((sIdx + 1) * 101 + idx * 23 + sessIdx * 7);
        const status =
          roll < 0.78
            ? AttendanceStatus.PRESENT
            : roll < 0.88
            ? AttendanceStatus.LATE
            : roll < 0.94
            ? AttendanceStatus.EXCUSED
            : AttendanceStatus.ABSENT;
        attRows.push({
          sessionId: sessId,
          studentId: reg.studentId,
          status,
          remark: status === AttendanceStatus.EXCUSED ? "Medical note verified" : null,
        });
      });

      const assignId = firstAssignByAlloc.get(alloc.id);
      if (assignId) {
        const score = Math.round((14 + seededRand((sIdx + 3) * 41 + idx * 11) * 5.5) * 10) / 10;
        subRows.push({
          assignmentId: assignId,
          studentId: reg.studentId,
          fileUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
          notes: "Submitted completed report and supporting analysis.",
          score,
          feedback: "Good analytical depth and clear presentation. Keep it up!",
          gradedAt: new Date(Date.UTC(2025, 11, 20, 11, 0, 0)),
          gradedById: alloc.lecturer.userId,
        });
      }
    }
  });

  const crRes = resultRows.length
    ? await prisma.courseResult.createMany({ data: resultRows, skipDuplicates: true })
    : { count: 0 };
  const attRes = attRows.length
    ? await prisma.attendanceRecord.createMany({ data: attRows, skipDuplicates: true })
    : { count: 0 };
  const subRes = subRows.length
    ? await prisma.assignmentSubmission.createMany({ data: subRows, skipDuplicates: true })
    : { count: 0 };
  for (const u of old20ResultsToUpgrade) {
    await prisma.courseResult.update({
      where: { id: u.id },
      data: {
        gradingPolicyId: policy!.id,
        caScore: u.ca,
        examScore: u.exam,
        totalScore: u.total,
        letterGrade: u.letter,
        gradePoint: u.gp,
        isPassed: u.passed,
        status: ResultStatus.PUBLISHED,
        publishedAt: new Date(Date.UTC(2026, 1, 21, 9, 0, 0)),
      },
    });
  }
  console.log(
    `[5/7] Student academics batched: regs+${rRes.count}, results+${crRes.count}, attendance+${attRes.count}, submissions+${subRes.count} in ${Date.now() - t0}ms`
  );

  // 6c. Upsert SemesterSummaries, FeeAccounts, Verified Mobile Money Payments & Notifications
  const notifRows: { userId: string; title: string; message: string; type: NotificationType; link: string }[] = [];
  const existingNotifs = await prisma.notification.findMany({
    where: { userId: { in: allStudents.map((s) => s.userId) } },
    select: { userId: true },
  });
  const usersWithNotifs = new Set(existingNotifs.map((n) => n.userId));

  let paymentsCreated = 0;
  for (let sIdx = 0; sIdx < allStudents.length; sIdx++) {
    const student = allStudents[sIdx];
    const stats = gpaCalcByStudent.get(student.id) || { attempted: 0, earned: 0, weightedGp: 0 };
    const gpa = stats.attempted > 0 ? Math.round((stats.weightedGp / stats.attempted) * 100) / 100 : 3.4;

    await prisma.semesterSummary.upsert({
      where: { studentId_semesterId: { studentId: student.id, semesterId: currentSemester.id } },
      update: {
        creditsAttempted: stats.attempted,
        creditsEarned: stats.earned,
        semesterGpa: gpa,
        cgpa: gpa,
        standing: gpa >= 2.0 ? AcademicStatus.ACTIVE : AcademicStatus.PROBATION,
      },
      create: {
        studentId: student.id,
        semesterId: currentSemester.id,
        creditsAttempted: stats.attempted,
        creditsEarned: stats.earned,
        semesterGpa: gpa,
        cgpa: gpa,
        standing: gpa >= 2.0 ? AcademicStatus.ACTIVE : AcademicStatus.PROBATION,
      },
    });

    // Fee account + Verified Payment
    let feeAccount = student.feeAccounts[0];
    const billed = 450000;
    if (!feeAccount) {
      feeAccount = await prisma.studentFeeAccount.create({
        data: {
          studentId: student.id,
          academicYearId: currentYear.id,
          semesterId: currentSemester.id,
          totalBilled: billed,
          totalDiscount: 0,
          totalPaid: 0,
          balance: billed,
        },
        include: { payments: true },
      });
    } else if (feeAccount.totalBilled === 0) {
      feeAccount = await prisma.studentFeeAccount.update({
        where: { id: feeAccount.id },
        data: {
          totalBilled: billed,
          balance: Math.max(0, billed - feeAccount.totalDiscount - feeAccount.totalPaid),
        },
        include: { payments: true },
      });
    }

    const hasSuccess = feeAccount.payments.some((p) => p.status === PaymentStatus.SUCCESS);
    if (!hasSuccess) {
      const paidAmount = sIdx % 3 === 0 ? 450000 : 250000;
      const method = sIdx % 2 === 0 ? PaymentMethod.MTN_MOMO : PaymentMethod.ORANGE_MONEY;
      const seq = String(1001 + sIdx);
      const idempotencyKey = `seed_pay_${student.id}_${currentYear.id}`;
      const receiptNumber = `HIPE-RCP-2026-${seq}`;

      const exists = await prisma.payment.findUnique({ where: { idempotencyKey } });
      if (!exists) {
        await prisma.payment.create({
          data: {
            feeAccountId: feeAccount.id,
            studentId: student.id,
            amount: paidAmount,
            currency: "XAF",
            method,
            phoneNumber: student.phone || "+237670000000",
            provider: "fapshi",
            providerRef: `FAPSHI-HIPE-${seq}`,
            idempotencyKey,
            receiptNumber,
            status: PaymentStatus.SUCCESS,
            verifiedAt: new Date(Date.UTC(2025, 9, 12 + sIdx, 10, 30, 0)),
          },
        });
        paymentsCreated++;
        const newPaid = feeAccount.totalPaid + paidAmount;
        const newBalance = Math.max(0, feeAccount.totalBilled - feeAccount.totalDiscount - newPaid);
        await prisma.studentFeeAccount.update({
          where: { id: feeAccount.id },
          data: { totalPaid: newPaid, balance: newBalance },
        });
      }
    }

    if (!usersWithNotifs.has(student.userId)) {
      notifRows.push(
        {
          userId: student.userId,
          title: "First Semester 2025/2026 Results Published",
          message: `Your official grades (GPA: ${gpa.toFixed(2)}) are now available. Download your HIPE PDF Transcript anytime.`,
          type: NotificationType.RESULT,
          link: "/student/results",
        },
        {
          userId: student.userId,
          title: "Class & Exam Timetables Updated",
          message: "Your weekly lecture schedule and First Semester examination timetable are live on your portal.",
          type: NotificationType.ACADEMIC,
          link: "/student/timetable",
        },
        {
          userId: student.userId,
          title: "Tuition Payment Receipt Verified",
          message: "Your Mobile Money tuition installment has been verified and credited to your HIPE fee ledger.",
          type: NotificationType.FINANCE,
          link: "/student/finance",
        }
      );
    }
  }

  if (notifRows.length) {
    await prisma.notification.createMany({ data: notifRows });
  }
  console.log(`[6/7] Summaries, payments (+${paymentsCreated}) & notifications (+${notifRows.length}) done in ${Date.now() - t0}ms`);

  // 7. Announcements
  const existingAnnouncements = await prisma.announcement.count();
  if (existingAnnouncements < 3) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "First Semester 2025/2026 Official Results & Transcripts Available",
          content:
            "All approved First Semester results have been published. Students can now review their GPA/CGPA breakdown and download verifiable HIPE PDF Transcripts from the Results portal.",
          targetRole: null,
          createdById: adminId,
        },
        {
          title: "First Semester Examination Timetable Released",
          content:
            "Examination dates and venues for all Faculties and Departments are now live. Please ensure your tuition clearance and student ID are ready before examination week.",
          targetRole: Role.STUDENT,
          createdById: adminId,
        },
        {
          title: "Faculty Academic Board & Continuous Assessment Reminder",
          content:
            "All Lecturers are reminded to upload course materials, record weekly attendance sessions, and finalize CA (/30) marks before the examination window closes.",
          targetRole: Role.LECTURER,
          createdById: adminId,
        },
      ],
    });
  }

  // Final verification summary
  const [deptCounts, totalCourses, totalRegs, totalResults, totalAtt, totalTT, totalExams, totalPay] =
    await Promise.all([
      prisma.department.findMany({
        select: { code: true, name: true, _count: { select: { lecturers: true, courses: true } } },
      }),
      prisma.course.count(),
      prisma.courseRegistration.count(),
      prisma.courseResult.count({ where: { status: ResultStatus.PUBLISHED } }),
      prisma.attendanceRecord.count(),
      prisma.classTimetable.count(),
      prisma.examTimetable.count(),
      prisma.payment.count({ where: { status: PaymentStatus.SUCCESS } }),
    ]);

  console.log(`[7/7] SEED_DEMO_RICH_OK in ${Date.now() - t0}ms`);
  console.log(
    JSON.stringify(
      {
        deptCounts,
        totalStudentsEnriched: allStudents.length,
        totalCourses,
        totalRegs,
        totalPublishedResults: totalResults,
        totalAttendanceRecords: totalAtt,
        totalClassTimetables: totalTT,
        totalExamTimetables: totalExams,
        totalVerifiedPayments: totalPay,
      },
      null,
      2
    )
  );
}

main()
  .catch((e) => {
    console.error("SEED_ERROR:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
