import prisma from "@/lib/prisma";
import { NotificationType } from "@prisma/client";

export interface NotificationPayload {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}

/**
 * Pluggable notification dispatcher.
 * v1 writes in-app notifications to PostgreSQL; v2 can hook email/SMS providers here.
 */
export async function sendNotification(payload: NotificationPayload) {
  try {
    await prisma.notification.create({
      data: {
        userId: payload.userId,
        title: payload.title,
        message: payload.message,
        type: payload.type ?? NotificationType.INFO,
        link: payload.link,
      },
    });
  } catch (err) {
    console.error("[Notifications] Failed to dispatch notification:", err);
  }
}

export async function sendBulkNotifications(payloads: NotificationPayload[]) {
  if (payloads.length === 0) return;
  try {
    await prisma.notification.createMany({
      data: payloads.map((p) => ({
        userId: p.userId,
        title: p.title,
        message: p.message,
        type: p.type ?? NotificationType.INFO,
        link: p.link,
      })),
    });
  } catch (err) {
    console.error("[Notifications] Failed to dispatch bulk notifications:", err);
  }
}
