/**
 * Ultra-fast, single-connection enrichment script for newly added students.
 * Reuses 1 Neon connection (no pool contention) and only enriches students
 * missing registrations, published results, attendance, or verified payments.
 *
 * Run: npx ts-node -P prisma/tsconfig.seed.json prisma/enrich-new-students.ts
 */

import fs from "fs";
import path from "path";
import {
  PrismaClient,
  Role,
  RegistrationStatus,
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

function buildSingleConnUrl() {
  const raw = process.env.DATABASE_URL || "";
  if (!raw) return undefined;
  const sep = raw.includes("?") ? "&" : "?";
  const extras: string[] = [];
  if (!raw.includes("connection_limit=")) extras.push("connection_limit=1");
  if (!raw.includes("connect_timeout=")) extras.push("connect_timeout=60");
  if (!raw.includes("pool_timeout=")) extras.push("pool_timeout=120");
  return extras.length ? `${raw}${sep}${extras.join("&")}` : raw;
}

const prisma = new PrismaClient({
  datasources: { db: { url: buildSingleConnUrl() } },
});

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9999.13) * 10000;
  return x - Math.floor(x);
}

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
  console.log("=== Fast Single-Connection Enrichment for New Students ===");

  const policy =
    (await prisma.gradingPolicy.findFirst({ where: { isDefault: true } })) ||
    (await prisma.gradingPolicy.findFirst({ where: { maxMark: 100 } }));
  if (!policy) throw new Error("No GradingPolicy found.");

  const currentYear = await prisma.academicYear.findFirst({
    where: { isCurrent: true },
    include: { semesters: true },
  });
  if (!currentYear) throw new Error("No active AcademicYear found.");
  const currentSemester =
    currentYear.semesters.find((s) => s.isCurrent) || currentYear.semesters[0];
  if (!currentSemester) throw new Error("No active Semester found.");

  const adminUser = await prisma.user.findFirst({ where: { role: Role.ADMIN } });
  const adminId = adminUser?.id || "system_admin";

  // Find students missing registrations or payments
  const students = await prisma.student.findMany({
    include: {
      programme: true,
      currentLevel: true,
      registrations: { where: { semesterId: currentSemester.id }, select: { id: true } },
      feeAccounts: { where: { academicYearId: currentYear.id }, include: { payments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const needsWork = students.filter(
    (s) =>
      s.registrations.length === 0 ||
      !s.feeAccounts.some((f) => f.payments.some((p) => p.status === PaymentStatus.SUCCESS))
  );

  console.log(
    `Total students: ${students.length} | Students needing enrichment: ${needsWork.length} (${Date.now() - t0}ms)`
  );

  if (needsWork.length === 0) {
    console.log("ALL_STUDENTS_ALREADY_ENRICHED");
    return;
  }

  const allCourses = await prisma.course.findMany({ orderBy: { code: "asc" } });
  const allAllocs = await prisma.courseAllocation.findMany({
    where: { semesterId: currentSemester.id },
    include: {
      lecturer: { select: { userId: true } },
      attendanceSessions: { select: { id: true } },
      assignments: { select: { id: true, dueDate: true }, orderBy: { dueDate: "asc" }, take: 1 },
    },
  });
  const allocByCourse = new Map(allAllocs.map((a) => [a.courseId, a]));

  for (let sIdx = 0; sIdx < needsWork.length; sIdx++) {
    const student = needsWork[sIdx];
    console.log(`Enriching: ${student.firstName} ${student.lastName} (${student.matricule})...`);

    let targetCourses = allCourses.filter(
      (c) => c.departmentId === student.programme.departmentId && c.levelId === student.currentLevelId
    );
    if (targetCourses.length < 4) {
      targetCourses = allCourses
        .filter((c) => c.departmentId === student.programme.departmentId)
        .slice(0, 5);
    } else {
      targetCourses = targetCourses.slice(0, 5);
    }

    // 1. Register courses
    await prisma.courseRegistration.createMany({
      data: targetCourses.map((c) => ({
        studentId: student.id,
        courseId: c.id,
        semesterId: currentSemester.id,
        isCarryover: false,
        status: RegistrationStatus.REGISTERED,
      })),
      skipDuplicates: true,
    });

    const regs = await prisma.courseRegistration.findMany({
      where: { studentId: student.id, semesterId: currentSemester.id },
      include: { course: true, result: true },
    });

    // 2. Results, attendance, submissions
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

    let attempted = 0;
    let earned = 0;
    let weightedGp = 0;

    regs.forEach((reg, idx) => {
      const alloc = allocByCourse.get(reg.courseId);
      const caScore = Math.round((20 + seededRand((sIdx + 5) * 37 + (idx + 1) * 13) * 9) * 10) / 10;
      const examScore = Math.round((46 + seededRand((sIdx + 5) * 71 + idx * 19) * 21) * 10) / 10;
      const totalScore = Math.min(100, Math.round((caScore + examScore) * 10) / 10);
      const { letter, gp, passed } = computeGrade100(totalScore);

      if (!reg.result) {
        resultRows.push({
          registrationId: reg.id,
          gradingPolicyId: policy.id,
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
      }

      const effGp = reg.result ? reg.result.gradePoint : gp;
      const effPassed = reg.result ? reg.result.isPassed : passed;
      attempted += reg.course.creditUnits;
      if (effPassed) earned += reg.course.creditUnits;
      weightedGp += effGp * reg.course.creditUnits;

      if (alloc) {
        alloc.attendanceSessions.forEach((sess, sessIdx) => {
          const roll = seededRand((sIdx + 7) * 101 + idx * 23 + sessIdx * 7);
          const status =
            roll < 0.8
              ? AttendanceStatus.PRESENT
              : roll < 0.9
              ? AttendanceStatus.LATE
              : roll < 0.95
              ? AttendanceStatus.EXCUSED
              : AttendanceStatus.ABSENT;
          attRows.push({
            sessionId: sess.id,
            studentId: student.id,
            status,
            remark: status === AttendanceStatus.EXCUSED ? "Medical note verified" : null,
          });
        });

        const firstAssign = alloc.assignments[0];
        if (firstAssign) {
          subRows.push({
            assignmentId: firstAssign.id,
            studentId: student.id,
            fileUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
            notes: "Submitted completed report and supporting analysis.",
            score: Math.round((15 + seededRand((sIdx + 9) * 41 + idx * 11) * 4.5) * 10) / 10,
            feedback: "Well-structured analysis and solid technical depth.",
            gradedAt: new Date(Date.UTC(2025, 11, 20, 11, 0, 0)),
            gradedById: alloc.lecturer.userId,
          });
        }
      }
    });

    if (resultRows.length) await prisma.courseResult.createMany({ data: resultRows, skipDuplicates: true });
    if (attRows.length) await prisma.attendanceRecord.createMany({ data: attRows, skipDuplicates: true });
    if (subRows.length) await prisma.assignmentSubmission.createMany({ data: subRows, skipDuplicates: true });

    const gpa = attempted > 0 ? Math.round((weightedGp / attempted) * 100) / 100 : 3.5;
    await prisma.semesterSummary.upsert({
      where: { studentId_semesterId: { studentId: student.id, semesterId: currentSemester.id } },
      update: { creditsAttempted: attempted, creditsEarned: earned, semesterGpa: gpa, cgpa: gpa, standing: AcademicStatus.ACTIVE },
      create: { studentId: student.id, semesterId: currentSemester.id, creditsAttempted: attempted, creditsEarned: earned, semesterGpa: gpa, cgpa: gpa, standing: AcademicStatus.ACTIVE },
    });

    // 3. Fee account & verified Mobile Money payment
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
        data: { totalBilled: billed, balance: Math.max(0, billed - feeAccount.totalDiscount - feeAccount.totalPaid) },
        include: { payments: true },
      });
    }

    if (!feeAccount.payments.some((p) => p.status === PaymentStatus.SUCCESS)) {
      const paidAmount = 250000;
      const suffix = `${Date.now().toString().slice(-4)}${sIdx}`;
      const idempotencyKey = `seed_pay_${student.id}_${currentYear.id}`;
      const exists = await prisma.payment.findUnique({ where: { idempotencyKey } });
      if (!exists) {
        await prisma.payment.create({
          data: {
            feeAccountId: feeAccount.id,
            studentId: student.id,
            amount: paidAmount,
            currency: "XAF",
            method: sIdx % 2 === 0 ? PaymentMethod.MTN_MOMO : PaymentMethod.ORANGE_MONEY,
            phoneNumber: student.phone || "+237670000000",
            provider: "fapshi",
            providerRef: `FAPSHI-HIPE-${suffix}`,
            idempotencyKey,
            receiptNumber: `HIPE-RCP-2026-${suffix}`,
            status: PaymentStatus.SUCCESS,
            verifiedAt: new Date(Date.UTC(2025, 10, 15, 10, 30, 0)),
          },
        });
        const newPaid = feeAccount.totalPaid + paidAmount;
        await prisma.studentFeeAccount.update({
          where: { id: feeAccount.id },
          data: { totalPaid: newPaid, balance: Math.max(0, feeAccount.totalBilled - feeAccount.totalDiscount - newPaid) },
        });
      }
    }

    // 4. Notifications
    const notifCount = await prisma.notification.count({ where: { userId: student.userId } });
    if (notifCount === 0) {
      await prisma.notification.createMany({
        data: [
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
          },
        ],
      });
    }

    console.log(`  -> Done (${regs.length} courses, GPA ${gpa.toFixed(2)}, ${attRows.length} attendance records)`);
  }

  console.log(`ENRICH_NEW_STUDENTS_OK enriched=${needsWork.length} elapsed=${Date.now() - t0}ms`);
}

main()
  .catch((e) => {
    console.error("ENRICH_ERROR:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
