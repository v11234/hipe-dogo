"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminPermission, Prisma, Role } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminPermission, requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { ActionResult } from "@/lib/types";

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(5),
  targetRole: z.nativeEnum(Role).optional().nullable(),
  facultyId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
});

export async function createAnnouncement(
  input: z.infer<typeof announcementSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ANNOUNCEMENTS);
    const data = announcementSchema.parse(input);
    const rec = await prisma.announcement.create({
      data: {
        title: data.title,
        content: data.content,
        targetRole: data.targetRole || null,
        facultyId: data.facultyId || null,
        departmentId: data.departmentId || null,
        createdById: ctx.userId,
      },
    });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "CREATE_ANNOUNCEMENT",
      entityType: "Announcement",
      entityId: rec.id,
    });
    revalidatePath("/announcements");
    return { success: true, message: "Announcement published." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to publish announcement",
    };
  }
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_ANNOUNCEMENTS);
    await prisma.announcement.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_ANNOUNCEMENT",
      entityType: "Announcement",
      entityId: id,
    });
    revalidatePath("/announcements");
    return { success: true, message: "Announcement deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete announcement",
    };
  }
}

export async function markNotificationRead(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAuth();
    await prisma.notification.updateMany({
      where: { id, userId: ctx.userId },
      data: { isRead: true },
    });
    revalidatePath("/notifications");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update notification." };
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const ctx = await requireAuth();
    await prisma.notification.updateMany({
      where: { userId: ctx.userId, isRead: false },
      data: { isRead: true },
    });
    revalidatePath("/notifications");
    return { success: true, message: "All notifications marked as read." };
  } catch {
    return { success: false, error: "Failed to update notifications." };
  }
}

export async function saveSystemSetting(input: {
  key: string;
  value: Record<string, unknown>;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_SETTINGS);
    await prisma.systemSetting.upsert({
      where: { key: input.key },
      update: {
        value: input.value as Prisma.InputJsonValue,
        updatedById: ctx.userId,
      },
      create: {
        key: input.key,
        value: input.value as Prisma.InputJsonValue,
        updatedById: ctx.userId,
      },
    });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "UPDATE_SYSTEM_SETTING",
      entityType: "SystemSetting",
      entityId: input.key,
    });
    revalidatePath("/settings");
    return { success: true, message: "System settings saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save settings",
    };
  }
}
