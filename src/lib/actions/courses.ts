"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminPermission, CourseType, SemesterType } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { ActionResult } from "@/lib/types";

const courseSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(3).max(20).toUpperCase(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().optional(),
  creditUnits: z.coerce.number().int().min(1).max(30),
  courseType: z.nativeEnum(CourseType),
  departmentId: z.string().min(1),
  programmeId: z.string().optional().nullable(),
  levelId: z.string().min(1),
  semesterType: z.nativeEnum(SemesterType),
  prerequisiteIds: z.array(z.string()).default([]),
});

export async function saveCourse(
  input: z.infer<typeof courseSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = courseSchema.parse(input);

    if (data.id && data.prerequisiteIds.includes(data.id)) {
      return { success: false, error: "A course cannot be a prerequisite of itself." };
    }

    const existingCourse = await prisma.course.findUnique({
      where: { code: data.code },
      select: { id: true },
    });
    if (existingCourse && existingCourse.id !== data.id) {
      return {
        success: false,
        error: `Course code "${data.code}" already exists.`,
      };
    }

    const record = await prisma.$transaction(async (tx) => {
      const course = data.id
        ? await tx.course.update({
            where: { id: data.id },
            data: {
              code: data.code,
              title: data.title,
              description: data.description || null,
              creditUnits: data.creditUnits,
              courseType: data.courseType,
              departmentId: data.departmentId,
              programmeId: data.programmeId || null,
              levelId: data.levelId,
              semesterType: data.semesterType,
            },
          })
        : await tx.course.create({
            data: {
              code: data.code,
              title: data.title,
              description: data.description || null,
              creditUnits: data.creditUnits,
              courseType: data.courseType,
              departmentId: data.departmentId,
              programmeId: data.programmeId || null,
              levelId: data.levelId,
              semesterType: data.semesterType,
            },
          });

      await tx.coursePrerequisite.deleteMany({
        where: { courseId: course.id },
      });

      const uniquePrereqs = Array.from(new Set(data.prerequisiteIds)).filter(
        (pid) => pid !== course.id
      );
      if (uniquePrereqs.length > 0) {
        await tx.coursePrerequisite.createMany({
          data: uniquePrereqs.map((prerequisiteId) => ({
            courseId: course.id,
            prerequisiteId,
          })),
        });
      }

      return course;
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_COURSE" : "CREATE_COURSE",
      entityType: "Course",
      entityId: record.id,
      metadata: { code: record.code, title: record.title },
    });

    revalidatePath("/courses");
    return { success: true, data: { id: record.id }, message: "Course saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save course",
    };
  }
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.course.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_COURSE",
      entityType: "Course",
      entityId: id,
    });
    revalidatePath("/courses");
    return { success: true, message: "Course deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Cannot delete course with registrations",
    };
  }
}

const allocationSchema = z.object({
  courseId: z.string().min(1),
  lecturerId: z.string().min(1),
  semesterId: z.string().min(1),
});

export async function createCourseAllocation(
  input: z.infer<typeof allocationSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = allocationSchema.parse(input);

    const existing = await prisma.courseAllocation.findUnique({
      where: {
        courseId_lecturerId_semesterId: {
          courseId: data.courseId,
          lecturerId: data.lecturerId,
          semesterId: data.semesterId,
        },
      },
      include: {
        course: { select: { code: true, title: true } },
        lecturer: { select: { firstName: true, lastName: true, title: true } },
        semester: { select: { name: true } },
      },
    });

    if (existing) {
      const lecName = `${existing.lecturer.title ?? ""} ${existing.lecturer.firstName} ${existing.lecturer.lastName}`.trim();
      return {
        success: false,
        error: `${lecName} is already assigned to ${existing.course.code} for ${existing.semester.name}.`,
      };
    }

    const allocation = await prisma.courseAllocation.create({
      data,
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "ALLOCATE_COURSE",
      entityType: "CourseAllocation",
      entityId: allocation.id,
      metadata: data,
    });

    revalidatePath("/courses/allocations");
    return {
      success: true,
      data: { id: allocation.id },
      message: "Lecturer assigned to course.",
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return {
        success: false,
        error: "This lecturer is already assigned to this course for the selected semester.",
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to allocate course",
    };
  }
}

export async function deleteCourseAllocation(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.courseAllocation.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "REMOVE_COURSE_ALLOCATION",
      entityType: "CourseAllocation",
      entityId: id,
    });
    revalidatePath("/courses/allocations");
    return { success: true, message: "Course allocation removed." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to remove allocation",
    };
  }
}
