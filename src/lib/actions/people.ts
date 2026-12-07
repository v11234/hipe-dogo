"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  AcademicStatus,
  AdminPermission,
  Prisma,
  Role,
  UserSex,
} from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission, requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { ActionResult } from "@/lib/types";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return err.issues[0]?.message || "Please check all required fields.";
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    const target = Array.isArray(err.meta?.target)
      ? err.meta.target.join(", ")
      : String(err.meta?.target || "");
    if (target.includes("email")) {
      return "An account with this email address already exists. Please use a different email.";
    }
    if (target.includes("username")) {
      return "This username is already taken. Please choose a different username.";
    }
    if (target.includes("matricule")) {
      return "This matriculation number is already assigned to another student.";
    }
    if (target.includes("staffId")) {
      return "This Staff ID is already assigned to another lecturer.";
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

const lecturerSchema = z.object({
  id: z.string().optional(),
  username: z.string().trim().min(4, "Username must be at least 4 characters").max(40),
  password: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal("")),
  staffId: z.string().trim().min(2, "Staff ID is required").max(30),
  firstName: z.string().trim().min(2, "First name is required"),
  lastName: z.string().trim().min(2, "Last name is required"),
  email: z.string().email("Valid email address is required"),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  sex: z.nativeEnum(UserSex),
  title: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  departmentId: z.string().min(1, "Please select a department"),
});

export async function saveLecturer(
  input: z.infer<typeof lecturerSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    const data = lecturerSchema.parse(input);

    if (data.id) {
      const updated = await prisma.lecturer.update({
        where: { id: data.id },
        data: {
          staffId: data.staffId,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone || null,
          address: data.address || null,
          sex: data.sex,
          title: data.title || null,
          specialization: data.specialization || null,
          departmentId: data.departmentId,
        },
      });
      await logAuditEvent({
        actorId: ctx.userId,
        action: "UPDATE_LECTURER",
        entityType: "Lecturer",
        entityId: updated.id,
      });
      revalidatePath("/people/lecturers");
      return { success: true, data: { id: updated.id }, message: "Lecturer updated." };
    }

    // Pre-check duplicates in Neon DB for clear messages before calling Clerk
    const [existingStaff, existingLecturerEmail, existingUserEmail] = await Promise.all([
      prisma.lecturer.findUnique({ where: { staffId: data.staffId }, select: { id: true } }),
      prisma.lecturer.findUnique({ where: { email: data.email }, select: { id: true } }),
      prisma.user.findFirst({
        where: { email: { equals: data.email, mode: "insensitive" } },
        select: { id: true, role: true },
      }),
    ]);
    if (existingStaff) {
      return { success: false, error: `Staff ID "${data.staffId}" is already assigned to another lecturer.` };
    }
    if (existingLecturerEmail) {
      return { success: false, error: `A lecturer with email "${data.email}" already exists.` };
    }
    if (existingUserEmail) {
      return {
        success: false,
        error: `The email "${data.email}" is already registered to an existing ${existingUserEmail.role} account. Please use a different email.`,
      };
    }

    // Create or link Clerk user (sanitize username: Clerk only allows a-z, 0-9, _, -)
    const cleanUsername = data.username.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    let clerkUserId = `local_lec_${Date.now()}`;
    if (process.env.CLERK_SECRET_KEY) {
      const client = await clerkClient();
      const existing = await client.users.getUserList({
        emailAddress: [data.email],
      });
      if (existing.data[0]) {
        clerkUserId = existing.data[0].id;
        await client.users.updateUser(clerkUserId, {
          publicMetadata: { role: "lecturer" },
        });
      } else {
        const clerkUser = await client.users.createUser({
          username: cleanUsername,
          emailAddress: [data.email],
          password: data.password || "Hipe@2026",
          skipPasswordChecks: true,
          firstName: data.firstName,
          lastName: data.lastName,
          publicMetadata: { role: "lecturer" },
        });
        clerkUserId = clerkUser.id;
      }
    }

    const created = await prisma.user.upsert({
      where: { id: clerkUserId },
      update: {
        role: Role.LECTURER,
        lecturer: {
          upsert: {
            update: {
              staffId: data.staffId,
              firstName: data.firstName,
              lastName: data.lastName,
              email: data.email,
              phone: data.phone || null,
              address: data.address || null,
              sex: data.sex,
              title: data.title || "Dr.",
              specialization: data.specialization || null,
              departmentId: data.departmentId,
            },
            create: {
              staffId: data.staffId,
              firstName: data.firstName,
              lastName: data.lastName,
              email: data.email,
              phone: data.phone || null,
              address: data.address || null,
              sex: data.sex,
              title: data.title || "Dr.",
              specialization: data.specialization || null,
              departmentId: data.departmentId,
            },
          },
        },
      },
      create: {
        id: clerkUserId,
        username: cleanUsername,
        email: data.email,
        role: Role.LECTURER,
        lecturer: {
          create: {
            staffId: data.staffId,
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phone || null,
            address: data.address || null,
            sex: data.sex,
            title: data.title || "Dr.",
            specialization: data.specialization || null,
            departmentId: data.departmentId,
          },
        },
      },
      include: { lecturer: true },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "CREATE_LECTURER",
      entityType: "Lecturer",
      entityId: created.lecturer!.id,
      metadata: { staffId: data.staffId, email: data.email },
    });

    revalidatePath("/people/lecturers");
    return {
      success: true,
      data: { id: created.lecturer!.id },
      message: "Lecturer account created.",
    };
  } catch (err: unknown) {
    console.error("[saveLecturer]", err);
    return {
      success: false,
      error: formatActionError(err, "Failed to save lecturer"),
    };
  }
}

export async function deleteLecturer(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    const lec = await prisma.lecturer.findUnique({ where: { id } });
    if (!lec) return { success: false, error: "Lecturer not found" };

    await prisma.user.delete({ where: { id: lec.userId } });
    if (process.env.CLERK_SECRET_KEY && !lec.userId.startsWith("seed_") && !lec.userId.startsWith("local_")) {
      const client = await clerkClient();
      await client.users.deleteUser(lec.userId).catch(() => {});
    }

    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_LECTURER",
      entityType: "Lecturer",
      entityId: id,
    });
    revalidatePath("/people/lecturers");
    return { success: true, message: "Lecturer removed." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete lecturer",
    };
  }
}

const studentUpdateSchema = z.object({
  id: z.string().min(1),
  matricule: z.string().trim().min(3),
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.string().email(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  programmeId: z.string().min(1),
  currentLevelId: z.string().min(1),
  academicStatus: z.nativeEnum(AcademicStatus),
});

export async function updateStudent(
  input: z.infer<typeof studentUpdateSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    const data = studentUpdateSchema.parse(input);

    await prisma.student.update({
      where: { id: data.id },
      data: {
        matricule: data.matricule,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone || null,
        address: data.address || null,
        programmeId: data.programmeId,
        currentLevelId: data.currentLevelId,
        academicStatus: data.academicStatus,
      },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "UPDATE_STUDENT",
      entityType: "Student",
      entityId: data.id,
      metadata: { matricule: data.matricule, academicStatus: data.academicStatus },
    });

    revalidatePath("/people/students");
    return { success: true, message: "Student record updated." };
  } catch (err) {
    return {
      success: false,
      error: formatActionError(err, "Failed to update student"),
    };
  }
}

export async function deleteStudent(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    const student = await prisma.student.findUnique({ where: { id } });
    if (!student) return { success: false, error: "Student not found." };

    await prisma.user.delete({ where: { id: student.userId } });

    if (
      process.env.CLERK_SECRET_KEY &&
      !student.userId.startsWith("seed_") &&
      !student.userId.startsWith("local_")
    ) {
      const client = await clerkClient();
      await client.users.deleteUser(student.userId).catch(() => {});
    }

    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_STUDENT",
      entityType: "Student",
      entityId: id,
      metadata: {
        matricule: student.matricule,
        email: student.email,
        name: `${student.firstName} ${student.lastName}`,
      },
    });

    revalidatePath("/people/students");
    revalidatePath("/people/admissions");
    return {
      success: true,
      message: `Student ${student.firstName} ${student.lastName} (${student.matricule}) deleted.`,
    };
  } catch (err) {
    console.error("[deleteStudent]", err);
    return {
      success: false,
      error: formatActionError(err, "Failed to delete student"),
    };
  }
}

export async function updateAdminPermissions(input: {
  adminProfileId: string;
  isSuperAdmin: boolean;
  permissions: AdminPermission[];
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    if (!ctx.isSuperAdmin) {
      return {
        success: false,
        error: "Only a Super Admin can modify administrator permissions.",
      };
    }

    await prisma.adminProfile.update({
      where: { id: input.adminProfileId },
      data: {
        isSuperAdmin: input.isSuperAdmin,
        permissions: input.permissions,
      },
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "UPDATE_ADMIN_PERMISSIONS",
      entityType: "AdminProfile",
      entityId: input.adminProfileId,
      metadata: { isSuperAdmin: input.isSuperAdmin, permissions: input.permissions },
    });

    revalidatePath("/people/admins");
    return { success: true, message: "Administrator permissions updated." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update permissions",
    };
  }
}

export async function updateOwnProfile(input: {
  phone?: string;
  address?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAuth();
    if (ctx.role === Role.STUDENT && ctx.studentId) {
      await prisma.student.update({
        where: { id: ctx.studentId },
        data: { phone: input.phone || null, address: input.address || null },
      });
    } else if (ctx.role === Role.LECTURER && ctx.lecturerId) {
      await prisma.lecturer.update({
        where: { id: ctx.lecturerId },
        data: { phone: input.phone || null, address: input.address || null },
      });
    } else if (ctx.role === Role.ADMIN) {
      await prisma.adminProfile.updateMany({
        where: { userId: ctx.userId },
        data: { phone: input.phone || null },
      });
    }
    revalidatePath("/profile");
    return { success: true, message: "Profile updated." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update profile",
    };
  }
}

export async function resetUserPassword(input: {
  userId: string;
  newPassword: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_USERS);
    if (!input.newPassword || input.newPassword.length < 8) {
      return {
        success: false,
        error: "New password must be at least 8 characters.",
      };
    }

    if (
      !process.env.CLERK_SECRET_KEY ||
      input.userId.startsWith("seed_") ||
      input.userId.startsWith("local_")
    ) {
      return {
        success: false,
        error: "This account is not linked to a live Clerk user yet.",
      };
    }

    const client = await clerkClient();
    await client.users.updateUser(input.userId, {
      password: input.newPassword,
      skipPasswordChecks: true,
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "ADMIN_RESET_PASSWORD",
      entityType: "User",
      entityId: input.userId,
    });

    return { success: true, message: "Password reset successfully." };
  } catch (err: unknown) {
    console.error("[resetUserPassword]", err);
    const clerkErr = err as {
      errors?: { longMessage?: string; message?: string }[];
    };
    const msg =
      clerkErr?.errors?.[0]?.longMessage ||
      clerkErr?.errors?.[0]?.message ||
      (err instanceof Error ? err.message : "Failed to reset password");
    return { success: false, error: msg };
  }
}
