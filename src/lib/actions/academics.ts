"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminPermission, SemesterType } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { ActionResult } from "@/lib/types";

const facultySchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(16).toUpperCase(),
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().optional(),
  deanName: z.string().trim().optional(),
});

export async function saveFaculty(
  input: z.infer<typeof facultySchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = facultySchema.parse(input);

    const record = data.id
      ? await prisma.faculty.update({
          where: { id: data.id },
          data: {
            code: data.code,
            name: data.name,
            description: data.description || null,
            deanName: data.deanName || null,
          },
        })
      : await prisma.faculty.create({
          data: {
            code: data.code,
            name: data.name,
            description: data.description || null,
            deanName: data.deanName || null,
          },
        });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_FACULTY" : "CREATE_FACULTY",
      entityType: "Faculty",
      entityId: record.id,
      metadata: { code: record.code, name: record.name },
    });

    revalidatePath("/academics/faculties");
    return { success: true, data: { id: record.id }, message: "Faculty saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save faculty",
    };
  }
}

export async function deleteFaculty(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.faculty.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_FACULTY",
      entityType: "Faculty",
      entityId: id,
    });
    revalidatePath("/academics/faculties");
    return { success: true, message: "Faculty deleted." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Cannot delete faculty with linked departments",
    };
  }
}

const departmentSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(16).toUpperCase(),
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().optional(),
  headName: z.string().trim().optional(),
  facultyId: z.string().min(1),
});

export async function saveDepartment(
  input: z.infer<typeof departmentSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = departmentSchema.parse(input);

    const record = data.id
      ? await prisma.department.update({
          where: { id: data.id },
          data: {
            code: data.code,
            name: data.name,
            description: data.description || null,
            headName: data.headName || null,
            facultyId: data.facultyId,
          },
        })
      : await prisma.department.create({
          data: {
            code: data.code,
            name: data.name,
            description: data.description || null,
            headName: data.headName || null,
            facultyId: data.facultyId,
          },
        });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_DEPARTMENT" : "CREATE_DEPARTMENT",
      entityType: "Department",
      entityId: record.id,
      metadata: { code: record.code, name: record.name },
    });

    revalidatePath("/academics/departments");
    return { success: true, data: { id: record.id }, message: "Department saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save department",
    };
  }
}

export async function deleteDepartment(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.department.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_DEPARTMENT",
      entityType: "Department",
      entityId: id,
    });
    revalidatePath("/academics/departments");
    return { success: true, message: "Department deleted." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Cannot delete department with linked programmes or courses",
    };
  }
}

const programmeSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(2).max(20).toUpperCase(),
  name: z.string().trim().min(3).max(150),
  degreeType: z.string().trim().min(2).max(30),
  durationYears: z.coerce.number().int().min(1).max(8),
  minCreditsToGraduate: z.coerce.number().int().min(30).max(400),
  departmentId: z.string().min(1),
});

export async function saveProgramme(
  input: z.infer<typeof programmeSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = programmeSchema.parse(input);

    const record = data.id
      ? await prisma.programme.update({
          where: { id: data.id },
          data: {
            code: data.code,
            name: data.name,
            degreeType: data.degreeType,
            durationYears: data.durationYears,
            minCreditsToGraduate: data.minCreditsToGraduate,
            departmentId: data.departmentId,
          },
        })
      : await prisma.programme.create({
          data: {
            code: data.code,
            name: data.name,
            degreeType: data.degreeType,
            durationYears: data.durationYears,
            minCreditsToGraduate: data.minCreditsToGraduate,
            departmentId: data.departmentId,
          },
        });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_PROGRAMME" : "CREATE_PROGRAMME",
      entityType: "Programme",
      entityId: record.id,
      metadata: { code: record.code, name: record.name },
    });

    revalidatePath("/academics/programmes");
    return { success: true, data: { id: record.id }, message: "Programme saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save programme",
    };
  }
}

export async function deleteProgramme(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.programme.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_PROGRAMME",
      entityType: "Programme",
      entityId: id,
    });
    revalidatePath("/academics/programmes");
    return { success: true, message: "Programme deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete programme",
    };
  }
}

const levelSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(2).max(80),
  order: z.coerce.number().int().min(1).max(20),
});

export async function saveAcademicLevel(
  input: z.infer<typeof levelSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = levelSchema.parse(input);

    const record = data.id
      ? await prisma.academicLevel.update({
          where: { id: data.id },
          data: { code: data.code, name: data.name, order: data.order },
        })
      : await prisma.academicLevel.create({
          data: { code: data.code, name: data.name, order: data.order },
        });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_LEVEL" : "CREATE_LEVEL",
      entityType: "AcademicLevel",
      entityId: record.id,
    });

    revalidatePath("/academics/levels");
    return { success: true, data: { id: record.id }, message: "Academic level saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save academic level",
    };
  }
}

export async function deleteAcademicLevel(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    await prisma.academicLevel.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_LEVEL",
      entityType: "AcademicLevel",
      entityId: id,
    });
    revalidatePath("/academics/levels");
    return { success: true, message: "Academic level deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete academic level",
    };
  }
}

const academicYearSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(4).max(30),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isCurrent: z.boolean().default(false),
});

export async function saveAcademicYear(
  input: z.infer<typeof academicYearSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = academicYearSchema.parse(input);

    const record = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({ data: { isCurrent: false } });
      }
      return data.id
        ? tx.academicYear.update({
            where: { id: data.id },
            data: {
              name: data.name,
              startDate: data.startDate,
              endDate: data.endDate,
              isCurrent: data.isCurrent,
            },
          })
        : tx.academicYear.create({
            data: {
              name: data.name,
              startDate: data.startDate,
              endDate: data.endDate,
              isCurrent: data.isCurrent,
            },
          });
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_ACADEMIC_YEAR" : "CREATE_ACADEMIC_YEAR",
      entityType: "AcademicYear",
      entityId: record.id,
      metadata: { name: record.name, isCurrent: record.isCurrent },
    });

    revalidatePath("/academics/sessions");
    return { success: true, data: { id: record.id }, message: "Academic year saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save academic year",
    };
  }
}

const semesterSchema = z.object({
  id: z.string().optional(),
  academicYearId: z.string().min(1),
  name: z.string().trim().min(3).max(80),
  type: z.nativeEnum(SemesterType),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isCurrent: z.boolean().default(false),
  registrationOpen: z.boolean().default(false),
  minCredits: z.coerce.number().int().min(1).max(60).default(12),
  maxCredits: z.coerce.number().int().min(1).max(60).default(30),
});

export async function saveSemester(
  input: z.infer<typeof semesterSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ACADEMICS);
    const data = semesterSchema.parse(input);

    const record = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.semester.updateMany({ data: { isCurrent: false } });
      }
      return data.id
        ? tx.semester.update({
            where: { id: data.id },
            data: {
              academicYearId: data.academicYearId,
              name: data.name,
              type: data.type,
              startDate: data.startDate,
              endDate: data.endDate,
              isCurrent: data.isCurrent,
              registrationOpen: data.registrationOpen,
              minCredits: data.minCredits,
              maxCredits: data.maxCredits,
            },
          })
        : tx.semester.create({
            data: {
              academicYearId: data.academicYearId,
              name: data.name,
              type: data.type,
              startDate: data.startDate,
              endDate: data.endDate,
              isCurrent: data.isCurrent,
              registrationOpen: data.registrationOpen,
              minCredits: data.minCredits,
              maxCredits: data.maxCredits,
            },
          });
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_SEMESTER" : "CREATE_SEMESTER",
      entityType: "Semester",
      entityId: record.id,
      metadata: { name: record.name, registrationOpen: record.registrationOpen },
    });

    revalidatePath("/academics/sessions");
    return { success: true, data: { id: record.id }, message: "Semester saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save semester",
    };
  }
}
