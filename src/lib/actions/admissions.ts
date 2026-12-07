"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  AdminPermission,
  AdmissionStatus,
  NotificationType,
  Prisma,
  Role,
  UserSex,
} from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { sendNotification } from "@/lib/notifications";
import { ActionResult } from "@/lib/types";

function formatAdmissionError(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return err.issues[0]?.message || "Please check all required admission fields.";
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    const target = Array.isArray(err.meta?.target)
      ? err.meta.target.join(", ")
      : String(err.meta?.target || "");
    if (target.includes("email")) {
      return "An account with this email address already exists. Please use a different email.";
    }
    if (target.includes("username")) {
      return "This username is already in use. Please try approving again or use a different email.";
    }
    if (target.includes("matricule")) {
      return "This matriculation number is already assigned to another student.";
    }
    return `A record with this unique value (${target || "field"}) already exists.`;
  }
  const clerkErr = err as {
    errors?: { longMessage?: string; message?: string }[];
  };
  if (clerkErr?.errors?.[0]?.longMessage || clerkErr?.errors?.[0]?.message) {
    return clerkErr.errors[0].longMessage || clerkErr.errors[0].message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

const admissionSchema = z.object({
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.string().email(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  sex: z.nativeEnum(UserSex),
  dob: z.coerce.date(),
  programmeId: z.string().min(1),
  levelId: z.string().min(1),
  academicYearId: z.string().min(1),
  notes: z.string().trim().optional(),
});

export async function createAdmission(
  input: z.infer<typeof admissionSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ADMISSIONS);
    const data = admissionSchema.parse(input);

    const existingUserWithEmail = await prisma.user.findFirst({
      where: { email: { equals: data.email, mode: "insensitive" } },
      select: { id: true, role: true },
    });
    if (existingUserWithEmail) {
      return {
        success: false,
        error: `The email "${data.email}" is already registered to an existing ${existingUserWithEmail.role} account. Please use a different email.`,
      };
    }

    const count = await prisma.admission.count();
    const applicationNo = `APP-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

    const record = await prisma.admission.create({
      data: {
        applicationNo,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone || null,
        address: data.address || null,
        sex: data.sex,
        dob: data.dob,
        programmeId: data.programmeId,
        levelId: data.levelId,
        academicYearId: data.academicYearId,
        notes: data.notes || null,
      },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "CREATE_ADMISSION",
      entityType: "Admission",
      entityId: record.id,
      metadata: { applicationNo },
    });

    revalidatePath("/people/admissions");
    return {
      success: true,
      data: { id: record.id },
      message: `Admission ${applicationNo} recorded.`,
    };
  } catch (err) {
    return {
      success: false,
      error: formatAdmissionError(err, "Failed to create admission"),
    };
  }
}

export async function approveAdmission(input: {
  admissionId: string;
  customMatricule?: string;
  initialPassword?: string;
}): Promise<ActionResult<{ matricule: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ADMISSIONS);

    const admission = await prisma.admission.findUnique({
      where: { id: input.admissionId },
      include: {
        programme: { include: { department: true } },
        academicYear: true,
      },
    });
    if (!admission) return { success: false, error: "Admission record not found." };
    if (admission.status === AdmissionStatus.APPROVED) {
      return { success: false, error: "Admission is already approved." };
    }

    // Generate unique matriculation number from configurable pattern
    const configSetting = await prisma.systemSetting.findUnique({
      where: { key: "academic_config" },
    });
    const pattern =
      (configSetting?.value as { matriculePattern?: string } | null)
        ?.matriculePattern ?? "HIPE-{YEAR}-{DEPT}-{SEQ}";

    const yearStr = admission.academicYear.name.slice(0, 4);
    const deptCode = admission.programme.department.code;
    let seqNum = (await prisma.student.count()) + 1;
    let matricule = input.customMatricule?.trim() || "";

    if (!matricule) {
      for (let attempt = 0; attempt < 50; attempt++) {
        const seq = String(seqNum).padStart(4, "0");
        const candidate = pattern
          .replace("{YEAR}", yearStr)
          .replace("{DEPT}", deptCode)
          .replace("{SEQ}", seq);
        const exists = await prisma.student.findUnique({
          where: { matricule: candidate },
          select: { id: true },
        });
        if (!exists) {
          matricule = candidate;
          break;
        }
        seqNum++;
      }
      if (!matricule) {
        matricule = `HIPE-${yearStr}-${deptCode}-${Date.now().toString().slice(-5)}`;
      }
    }

    // Clerk usernames only allow letters, numbers, underscores, and hyphens (no dots!)
    const rawUser = `${admission.firstName}_${admission.lastName}_${String(seqNum).padStart(4, "0")}`
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    const username = rawUser.length >= 4 ? rawUser.slice(0, 40) : `stu_${Date.now()}`;

    let clerkUserId = `local_stu_${Date.now()}`;
    if (process.env.CLERK_SECRET_KEY) {
      const client = await clerkClient();
      const existing = await client.users.getUserList({
        emailAddress: [admission.email],
      });
      if (existing.data[0]) {
        clerkUserId = existing.data[0].id;
        await client.users.updateUser(clerkUserId, {
          publicMetadata: { role: "student" },
        });
      } else {
        const clerkUser = await client.users.createUser({
          username,
          emailAddress: [admission.email],
          password: input.initialPassword || "Hipe@2026",
          skipPasswordChecks: true,
          firstName: admission.firstName,
          lastName: admission.lastName,
          publicMetadata: { role: "student" },
        });
        clerkUserId = clerkUser.id;
      }
    }

    // Guard: prevent overwriting or colliding with an existing DB user by ID or email
    const [existingDbUserById, existingDbUserByEmail] = await Promise.all([
      prisma.user.findUnique({
        where: { id: clerkUserId },
        include: { student: true },
      }),
      prisma.user.findFirst({
        where: { email: { equals: admission.email, mode: "insensitive" } },
        include: { student: true },
      }),
    ]);

    if (existingDbUserById && existingDbUserById.role !== Role.STUDENT) {
      return {
        success: false,
        error: `Email "${admission.email}" already belongs to an existing ${existingDbUserById.role} account. Use a different email for this student.`,
      };
    }
    if (existingDbUserByEmail && existingDbUserByEmail.id !== clerkUserId) {
      return {
        success: false,
        error: `Email "${admission.email}" is already registered to another ${existingDbUserByEmail.role} account in the system. Please use a different email address.`,
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { id: clerkUserId },
        update: {
          role: Role.STUDENT,
          isActive: true,
        },
        create: {
          id: clerkUserId,
          username,
          email: admission.email,
          role: Role.STUDENT,
        },
      });

      const student = await tx.student.upsert({
        where: { userId: user.id },
        update: {
          firstName: admission.firstName,
          lastName: admission.lastName,
          phone: admission.phone,
          address: admission.address,
          programmeId: admission.programmeId,
          currentLevelId: admission.levelId,
          admissionYearId: admission.academicYearId,
        },
        create: {
          userId: user.id,
          matricule,
          firstName: admission.firstName,
          lastName: admission.lastName,
          email: admission.email,
          phone: admission.phone,
          address: admission.address,
          sex: admission.sex,
          dob: admission.dob,
          programmeId: admission.programmeId,
          currentLevelId: admission.levelId,
          admissionYearId: admission.academicYearId,
        },
      });

      // Compute applicable mandatory fees for initial fee account
      const applicableFees = await tx.feeStructure.findMany({
        where: {
          academicYearId: admission.academicYearId,
          isMandatory: true,
          AND: [
            { OR: [{ programmeId: null }, { programmeId: admission.programmeId }] },
            { OR: [{ levelId: null }, { levelId: admission.levelId }] },
          ],
        },
      });
      const totalBilled = applicableFees.reduce((sum, f) => sum + f.amount, 0);

      const currentSem = await tx.semester.findFirst({
        where: { academicYearId: admission.academicYearId, isCurrent: true },
      });

      const existingFeeAcc = await tx.studentFeeAccount.findFirst({
        where: {
          studentId: student.id,
          academicYearId: admission.academicYearId,
          semesterId: currentSem?.id ?? null,
        },
      });
      if (!existingFeeAcc) {
        await tx.studentFeeAccount.create({
          data: {
            studentId: student.id,
            academicYearId: admission.academicYearId,
            semesterId: currentSem?.id ?? null,
            totalBilled,
            totalDiscount: 0,
            totalPaid: 0,
            balance: totalBilled,
          },
        });
      }

      await tx.admission.update({
        where: { id: admission.id },
        data: {
          status: AdmissionStatus.APPROVED,
          reviewedById: ctx.userId,
          reviewedAt: new Date(),
          studentId: student.id,
        },
      });

      return { userId: user.id, studentId: student.id, matricule: student.matricule };
    });

    await sendNotification({
      userId: result.userId,
      title: "Admission Approved — Welcome!",
      message: `Your admission has been approved. Your matriculation number is ${result.matricule}.`,
      type: NotificationType.ACADEMIC,
      link: "/student",
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "APPROVE_ADMISSION",
      entityType: "Admission",
      entityId: admission.id,
      metadata: { studentId: result.studentId, matricule: result.matricule },
    });

    revalidatePath("/people/admissions");
    revalidatePath("/people/students");
    return {
      success: true,
      data: { matricule: result.matricule },
      message: `Student admitted with matricule ${result.matricule}.`,
    };
  } catch (err: unknown) {
    console.error("[approveAdmission]", err);
    return {
      success: false,
      error: formatAdmissionError(err, "Failed to approve admission"),
    };
  }
}

export async function rejectAdmission(
  admissionId: string,
  notes?: string
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ADMISSIONS);
    await prisma.admission.update({
      where: { id: admissionId },
      data: {
        status: AdmissionStatus.REJECTED,
        notes: notes || null,
        reviewedById: ctx.userId,
        reviewedAt: new Date(),
      },
    });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "REJECT_ADMISSION",
      entityType: "Admission",
      entityId: admissionId,
    });
    revalidatePath("/people/admissions");
    return { success: true, message: "Admission rejected." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to reject admission",
    };
  }
}
