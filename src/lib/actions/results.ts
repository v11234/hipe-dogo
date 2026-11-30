"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  AcademicStatus,
  AdminPermission,
  NotificationType,
  ProgressionDecision,
  ResultStatus,
  Role,
} from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  assertLecturerOwnsAllocation,
  requireAdminPermission,
  requireRole,
} from "@/lib/auth";
import {
  calculateCgpa,
  calculateCourseGrade,
  calculateSemesterGpa,
  evaluateProgression,
} from "@/lib/grading";
import { logAuditEvent } from "@/lib/audit";
import { sendBulkNotifications } from "@/lib/notifications";
import { ActionResult } from "@/lib/types";

const gradingPolicySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3),
  isDefault: z.boolean().default(false),
  maxMark: z.coerce.number().positive(),
  caWeight: z.coerce.number().min(0).max(100),
  examWeight: z.coerce.number().min(0).max(100),
  passMark: z.coerce.number().min(0),
  gpaScale: z.coerce.number().positive(),
  probationGpaThreshold: z.coerce.number().min(0),
  boundaries: z.array(
    z.object({
      letter: z.string().min(1),
      minScore: z.coerce.number().min(0),
      maxScore: z.coerce.number().min(0),
      gradePoint: z.coerce.number().min(0),
      remark: z.string().min(1),
    })
  ),
});

export async function saveGradingPolicy(
  input: z.infer<typeof gradingPolicySchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_SETTINGS);
    const data = gradingPolicySchema.parse(input);
    if (Math.abs(data.caWeight + data.examWeight - 100) > 0.01) {
      return { success: false, error: "CA weight + Exam weight must equal 100%." };
    }

    const policy = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.gradingPolicy.updateMany({ data: { isDefault: false } });
      }
      const saved = data.id
        ? await tx.gradingPolicy.update({
            where: { id: data.id },
            data: {
              name: data.name,
              isDefault: data.isDefault,
              maxMark: data.maxMark,
              caWeight: data.caWeight,
              examWeight: data.examWeight,
              passMark: data.passMark,
              gpaScale: data.gpaScale,
              probationGpaThreshold: data.probationGpaThreshold,
            },
          })
        : await tx.gradingPolicy.create({
            data: {
              name: data.name,
              isDefault: data.isDefault,
              maxMark: data.maxMark,
              caWeight: data.caWeight,
              examWeight: data.examWeight,
              passMark: data.passMark,
              gpaScale: data.gpaScale,
              probationGpaThreshold: data.probationGpaThreshold,
            },
          });

      await tx.gradeBoundary.deleteMany({ where: { policyId: saved.id } });
      await tx.gradeBoundary.createMany({
        data: data.boundaries.map((b) => ({ ...b, policyId: saved.id })),
      });
      return saved;
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "SAVE_GRADING_POLICY",
      entityType: "GradingPolicy",
      entityId: policy.id,
      metadata: { name: policy.name, maxMark: policy.maxMark },
    });

    revalidatePath("/results/grading-policies");
    return { success: true, message: "Grading policy saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save grading policy",
    };
  }
}

export async function saveCourseMarks(input: {
  courseAllocationId: string;
  submitForApproval: boolean;
  entries: { registrationId: string; caScore: number; examScore: number }[];
}): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.LECTURER, Role.ADMIN]);
    await assertLecturerOwnsAllocation(ctx, input.courseAllocationId);

    const policy = await prisma.gradingPolicy.findFirst({
      where: { isDefault: true },
      include: { boundaries: true },
    });
    if (!policy) {
      return { success: false, error: "No default grading policy configured." };
    }

    await prisma.$transaction(async (tx) => {
      for (const entry of input.entries) {
        const existing = await tx.courseResult.findUnique({
          where: { registrationId: entry.registrationId },
        });
        if (
          existing &&
          ctx.role === Role.LECTURER &&
          (existing.status === ResultStatus.SUBMITTED ||
            existing.status === ResultStatus.APPROVED ||
            existing.status === ResultStatus.PUBLISHED)
        ) {
          throw new Error(
            "Submitted/approved/published results are locked and cannot be modified by lecturers."
          );
        }

        const computed = calculateCourseGrade(entry.caScore, entry.examScore, policy);
        const nextStatus = input.submitForApproval
          ? ResultStatus.SUBMITTED
          : ResultStatus.DRAFT;

        await tx.courseResult.upsert({
          where: { registrationId: entry.registrationId },
          update: {
            gradingPolicyId: policy.id,
            caScore: computed.caScore,
            examScore: computed.examScore,
            totalScore: computed.totalScore,
            letterGrade: computed.letterGrade,
            gradePoint: computed.gradePoint,
            isPassed: computed.isPassed,
            status: nextStatus,
            rejectionReason: null,
            submittedById: input.submitForApproval ? ctx.userId : existing?.submittedById,
            submittedAt: input.submitForApproval ? new Date() : existing?.submittedAt,
          },
          create: {
            registrationId: entry.registrationId,
            gradingPolicyId: policy.id,
            caScore: computed.caScore,
            examScore: computed.examScore,
            totalScore: computed.totalScore,
            letterGrade: computed.letterGrade,
            gradePoint: computed.gradePoint,
            isPassed: computed.isPassed,
            status: nextStatus,
            submittedById: input.submitForApproval ? ctx.userId : null,
            submittedAt: input.submitForApproval ? new Date() : null,
          },
        });
      }
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: input.submitForApproval ? "SUBMIT_COURSE_RESULTS" : "SAVE_DRAFT_RESULTS",
      entityType: "CourseAllocation",
      entityId: input.courseAllocationId,
      metadata: { count: input.entries.length },
    });

    revalidatePath("/results/entry");
    revalidatePath("/results/approvals");
    return {
      success: true,
      message: input.submitForApproval
        ? "Results submitted to Admin for approval."
        : "Draft marks saved.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save marks",
    };
  }
}

export async function reviewCourseResults(input: {
  courseId: string;
  semesterId: string;
  decision: "APPROVE" | "REJECT" | "PUBLISH";
  rejectionReason?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.APPROVE_RESULTS);

    const results = await prisma.courseResult.findMany({
      where: {
        registration: {
          courseId: input.courseId,
          semesterId: input.semesterId,
        },
      },
      include: {
        registration: {
          include: {
            course: true,
            student: true,
          },
        },
      },
    });

    if (results.length === 0) {
      return { success: false, error: "No results found for this course & semester." };
    }

    const nextStatus =
      input.decision === "APPROVE"
        ? ResultStatus.APPROVED
        : input.decision === "REJECT"
          ? ResultStatus.REJECTED
          : ResultStatus.PUBLISHED;

    await prisma.courseResult.updateMany({
      where: { id: { in: results.map((r) => r.id) } },
      data: {
        status: nextStatus,
        rejectionReason:
          input.decision === "REJECT" ? input.rejectionReason || "Revision requested" : null,
        approvedById:
          input.decision === "APPROVE" || input.decision === "PUBLISH"
            ? ctx.userId
            : undefined,
        approvedAt:
          input.decision === "APPROVE" || input.decision === "PUBLISH"
            ? new Date()
            : undefined,
        publishedAt: input.decision === "PUBLISH" ? new Date() : undefined,
      },
    });

    // When published, recompute SemesterSummary (GPA & CGPA) and notify students
    if (input.decision === "PUBLISH") {
      const policy = await prisma.gradingPolicy.findFirst({
        where: { isDefault: true },
      });
      const probationThreshold = policy?.probationGpaThreshold ?? 2.0;
      const studentIds = Array.from(
        new Set(results.map((r) => r.registration.studentId))
      );

      for (const studentId of studentIds) {
        const allPublished = await prisma.courseResult.findMany({
          where: {
            status: ResultStatus.PUBLISHED,
            registration: { studentId },
          },
          include: { registration: { include: { course: true } } },
        });

        const semPublished = allPublished.filter(
          (r) => r.registration.semesterId === input.semesterId
        );

        const semCalc = calculateSemesterGpa(
          semPublished.map((r) => ({
            courseId: r.registration.courseId,
            creditUnits: r.registration.course.creditUnits,
            gradePoint: r.gradePoint,
            totalScore: r.totalScore,
            isPassed: r.isPassed,
          }))
        );

        const cgpaCalc = calculateCgpa(
          allPublished.map((r) => ({
            courseId: r.registration.courseId,
            creditUnits: r.registration.course.creditUnits,
            gradePoint: r.gradePoint,
            totalScore: r.totalScore,
            isPassed: r.isPassed,
          }))
        );

        const standing =
          cgpaCalc.cgpa < probationThreshold
            ? AcademicStatus.PROBATION
            : AcademicStatus.ACTIVE;

        await prisma.semesterSummary.upsert({
          where: {
            studentId_semesterId: { studentId, semesterId: input.semesterId },
          },
          update: {
            creditsAttempted: semCalc.creditsAttempted,
            creditsEarned: semCalc.creditsEarned,
            semesterGpa: semCalc.semesterGpa,
            cgpa: cgpaCalc.cgpa,
            standing,
          },
          create: {
            studentId,
            semesterId: input.semesterId,
            creditsAttempted: semCalc.creditsAttempted,
            creditsEarned: semCalc.creditsEarned,
            semesterGpa: semCalc.semesterGpa,
            cgpa: cgpaCalc.cgpa,
            standing,
          },
        });
      }

      const courseCode = results[0].registration.course.code;
      await sendBulkNotifications(
        results.map((r) => ({
          userId: r.registration.student.userId,
          title: `Results Published: ${courseCode}`,
          message: `Your official result for ${courseCode} has been published. Check your GPA & CGPA.`,
          type: NotificationType.RESULT,
          link: "/student/results",
        }))
      );
    }

    await logAuditEvent({
      actorId: ctx.userId,
      action: `${input.decision}_RESULTS`,
      entityType: "Course",
      entityId: input.courseId,
      metadata: { semesterId: input.semesterId, count: results.length },
    });

    revalidatePath("/results/approvals");
    revalidatePath("/student/results");
    return {
      success: true,
      message: `Results ${input.decision.toLowerCase()}d for ${results.length} student(s).`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to review results",
    };
  }
}

export async function runAcademicProgression(
  academicYearId: string
): Promise<ActionResult<{ processed: number }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.APPROVE_RESULTS);

    const [levels, policy, students] = await Promise.all([
      prisma.academicLevel.findMany({ orderBy: { order: "asc" } }),
      prisma.gradingPolicy.findFirst({ where: { isDefault: true } }),
      prisma.student.findMany({
        where: {
          academicStatus: { in: [AcademicStatus.ACTIVE, AcademicStatus.PROBATION] },
        },
        include: {
          programme: true,
          currentLevel: true,
          registrations: {
            include: { course: true, result: true },
          },
        },
      }),
    ]);

    let processed = 0;

    await prisma.$transaction(async (tx) => {
      for (const stu of students) {
        const published = stu.registrations
          .filter((r) => r.result?.status === ResultStatus.PUBLISHED)
          .map((r) => ({
            courseId: r.courseId,
            creditUnits: r.course.creditUnits,
            gradePoint: r.result!.gradePoint,
            totalScore: r.result!.totalScore,
            isPassed: r.result!.isPassed,
          }));

        if (published.length === 0) continue;

        const cgpaRes = calculateCgpa(published);
        const curIdx = levels.findIndex((l) => l.id === stu.currentLevelId);
        const nextLevel = curIdx >= 0 && curIdx < levels.length - 1 ? levels[curIdx + 1] : null;

        const decision = evaluateProgression({
          cgpa: cgpaRes.cgpa,
          creditsEarned: cgpaRes.creditsEarned,
          creditsAttempted: cgpaRes.creditsAttempted,
          minCreditsToGraduate: stu.programme.minCreditsToGraduate,
          hasNextLevel: Boolean(nextLevel),
          probationThreshold: policy?.probationGpaThreshold ?? 2.0,
        }) as ProgressionDecision;

        const targetLevelId =
          decision === ProgressionDecision.PROMOTED ||
          decision === ProgressionDecision.PROBATION
            ? nextLevel?.id ?? stu.currentLevelId
            : stu.currentLevelId;

        const nextStatus =
          decision === ProgressionDecision.GRADUATED
            ? AcademicStatus.GRADUATED
            : decision === ProgressionDecision.PROBATION
              ? AcademicStatus.PROBATION
              : AcademicStatus.ACTIVE;

        await tx.student.update({
          where: { id: stu.id },
          data: { currentLevelId: targetLevelId, academicStatus: nextStatus },
        });

        await tx.progressionRecord.create({
          data: {
            studentId: stu.id,
            academicYearId,
            fromLevelId: stu.currentLevelId,
            toLevelId: targetLevelId,
            decision,
            cgpa: cgpaRes.cgpa,
            processedById: ctx.userId,
          },
        });
        processed++;
      }
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "RUN_ACADEMIC_PROGRESSION",
      entityType: "AcademicYear",
      entityId: academicYearId,
      metadata: { processed },
    });

    revalidatePath("/results/progression");
    revalidatePath("/people/students");
    return {
      success: true,
      data: { processed },
      message: `Progression processed for ${processed} student(s).`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to run progression",
    };
  }
}
