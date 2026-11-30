"use server";

import { revalidatePath } from "next/cache";
import { AdminPermission, RegistrationStatus, ResultStatus, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission, requireRole } from "@/lib/auth";
import { validateCourseRegistration } from "@/lib/registration";
import { logAuditEvent } from "@/lib/audit";
import { ActionResult } from "@/lib/types";

export async function registerForCourse(input: {
  courseId: string;
  semesterId: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireRole([Role.STUDENT]);
    if (!ctx.studentId) {
      return { success: false, error: "Student profile not linked." };
    }

    const [semester, course, existingRegs, pastResults, feeSetting, feeAccounts] =
      await Promise.all([
        prisma.semester.findUnique({ where: { id: input.semesterId } }),
        prisma.course.findUnique({
          where: { id: input.courseId },
          include: { prerequisites: true },
        }),
        prisma.courseRegistration.findMany({
          where: {
            studentId: ctx.studentId,
            semesterId: input.semesterId,
            status: RegistrationStatus.REGISTERED,
          },
          include: { course: true },
        }),
        prisma.courseResult.findMany({
          where: {
            status: ResultStatus.PUBLISHED,
            registration: { studentId: ctx.studentId },
          },
          include: { registration: true },
        }),
        prisma.systemSetting.findUnique({ where: { key: "academic_config" } }),
        prisma.studentFeeAccount.findMany({
          where: { studentId: ctx.studentId },
        }),
      ]);

    if (!semester) return { success: false, error: "Semester not found." };
    if (!course) return { success: false, error: "Course not found." };

    const passedCourseIds = Array.from(
      new Set(
        pastResults
          .filter((r) => r.isPassed)
          .map((r) => r.registration.courseId)
      )
    );
    const failedCourseIds = Array.from(
      new Set(
        pastResults
          .filter((r) => !r.isPassed && !passedCourseIds.includes(r.registration.courseId))
          .map((r) => r.registration.courseId)
      )
    );

    const requireFeeClearance = Boolean(
      (feeSetting?.value as { requireFeeClearanceForRegistration?: boolean } | null)
        ?.requireFeeClearanceForRegistration
    );
    const outstandingBalance = feeAccounts.reduce((s, a) => s + Math.max(0, a.balance), 0);

    const check = validateCourseRegistration({
      registrationOpen: semester.registrationOpen,
      minCredits: semester.minCredits,
      maxCredits: semester.maxCredits,
      existingRegisteredCredits: existingRegs.reduce(
        (sum, r) => sum + r.course.creditUnits,
        0
      ),
      alreadyRegisteredCourseIds: existingRegs.map((r) => r.courseId),
      passedCourseIds,
      failedCourseIds,
      requireFeeClearance,
      outstandingBalance,
      course: {
        id: course.id,
        code: course.code,
        title: course.title,
        creditUnits: course.creditUnits,
        prerequisiteIds: course.prerequisites.map((p) => p.prerequisiteId),
      },
    });

    if (!check.allowed) {
      return { success: false, error: check.reasons.join(" ") };
    }

    const reg = await prisma.courseRegistration.upsert({
      where: {
        studentId_courseId_semesterId: {
          studentId: ctx.studentId,
          courseId: course.id,
          semesterId: semester.id,
        },
      },
      update: {
        status: RegistrationStatus.REGISTERED,
        isCarryover: check.isCarryover,
      },
      create: {
        studentId: ctx.studentId,
        courseId: course.id,
        semesterId: semester.id,
        isCarryover: check.isCarryover,
      },
    });

    revalidatePath("/student/registration");
    revalidatePath("/student");
    return {
      success: true,
      data: { id: reg.id },
      message: `Registered for ${course.code}${check.isCarryover ? " (Carryover)" : ""}.`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to register for course",
    };
  }
}

export async function dropCourseRegistration(
  registrationId: string
): Promise<ActionResult> {
  try {
    const ctx = await requireRole([Role.STUDENT, Role.ADMIN]);
    const reg = await prisma.courseRegistration.findUnique({
      where: { id: registrationId },
      include: { semester: true, result: true },
    });
    if (!reg) return { success: false, error: "Registration not found." };

    if (ctx.role === Role.STUDENT) {
      if (reg.studentId !== ctx.studentId) {
        return { success: false, error: "Forbidden." };
      }
      if (!reg.semester.registrationOpen) {
        return {
          success: false,
          error: "Registration window is closed; contact Admin to drop.",
        };
      }
    }

    if (reg.result && reg.result.status === ResultStatus.PUBLISHED) {
      return { success: false, error: "Cannot drop a course with published results." };
    }

    await prisma.courseRegistration.update({
      where: { id: registrationId },
      data: { status: RegistrationStatus.DROPPED },
    });

    if (ctx.role === Role.ADMIN) {
      await logAuditEvent({
        actorId: ctx.userId,
        action: "ADMIN_DROP_REGISTRATION",
        entityType: "CourseRegistration",
        entityId: registrationId,
      });
    }

    revalidatePath("/student/registration");
    revalidatePath("/academics/registrations");
    return { success: true, message: "Course dropped." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to drop course",
    };
  }
}

export async function adminRegisterStudent(input: {
  studentId: string;
  courseId: string;
  semesterId: string;
  isCarryover?: boolean;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const reg = await prisma.courseRegistration.upsert({
      where: {
        studentId_courseId_semesterId: {
          studentId: input.studentId,
          courseId: input.courseId,
          semesterId: input.semesterId,
        },
      },
      update: {
        status: RegistrationStatus.REGISTERED,
        isCarryover: Boolean(input.isCarryover),
      },
      create: {
        studentId: input.studentId,
        courseId: input.courseId,
        semesterId: input.semesterId,
        isCarryover: Boolean(input.isCarryover),
      },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "ADMIN_REGISTER_STUDENT",
      entityType: "CourseRegistration",
      entityId: reg.id,
      metadata: input,
    });

    revalidatePath("/academics/registrations");
    return { success: true, message: "Student registered for course." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to register student",
    };
  }
}
