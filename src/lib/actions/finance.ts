"use server";

import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { z } from "zod";
import {
  AdminPermission,
  FeeType,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  Role,
} from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  assertStudentSelfOrAdmin,
  requireAdminPermission,
  requireRole,
} from "@/lib/auth";
import { getPaymentProvider } from "@/lib/payments";
import { logAuditEvent } from "@/lib/audit";
import { sendNotification } from "@/lib/notifications";
import { ActionResult } from "@/lib/types";

const feeStructureSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3),
  feeType: z.nativeEnum(FeeType),
  amount: z.coerce.number().int().positive(),
  programmeId: z.string().optional().nullable(),
  levelId: z.string().optional().nullable(),
  academicYearId: z.string().min(1),
  semesterId: z.string().optional().nullable(),
  isMandatory: z.boolean().default(true),
});

export async function saveFeeStructure(
  input: z.infer<typeof feeStructureSchema>
): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_FINANCE);
    const data = feeStructureSchema.parse(input);

    const record = data.id
      ? await prisma.feeStructure.update({
          where: { id: data.id },
          data: {
            name: data.name,
            feeType: data.feeType,
            amount: data.amount,
            programmeId: data.programmeId || null,
            levelId: data.levelId || null,
            academicYearId: data.academicYearId,
            semesterId: data.semesterId || null,
            isMandatory: data.isMandatory,
          },
        })
      : await prisma.feeStructure.create({
          data: {
            name: data.name,
            feeType: data.feeType,
            amount: data.amount,
            programmeId: data.programmeId || null,
            levelId: data.levelId || null,
            academicYearId: data.academicYearId,
            semesterId: data.semesterId || null,
            isMandatory: data.isMandatory,
          },
        });

    await logAuditEvent({
      actorId: ctx.userId,
      action: data.id ? "UPDATE_FEE_STRUCTURE" : "CREATE_FEE_STRUCTURE",
      entityType: "FeeStructure",
      entityId: record.id,
      metadata: { name: record.name, amount: record.amount },
    });

    revalidatePath("/finance/fees");
    return { success: true, message: "Fee structure saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save fee structure",
    };
  }
}

export async function deleteFeeStructure(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_FINANCE);
    await prisma.feeStructure.delete({ where: { id } });
    await logAuditEvent({
      actorId: ctx.userId,
      action: "DELETE_FEE_STRUCTURE",
      entityType: "FeeStructure",
      entityId: id,
    });
    revalidatePath("/finance/fees");
    return { success: true, message: "Fee structure deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete fee structure",
    };
  }
}

export async function awardScholarship(input: {
  feeAccountId: string;
  name: string;
  amount: number;
  reason?: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdminPermission(AdminPermission.MANAGE_FINANCE);
    if (input.amount <= 0) {
      return { success: false, error: "Discount amount must be positive." };
    }

    await prisma.$transaction(async (tx) => {
      const acc = await tx.studentFeeAccount.findUnique({
        where: { id: input.feeAccountId },
      });
      if (!acc) throw new Error("Fee account not found.");

      await tx.scholarshipAward.create({
        data: {
          feeAccountId: acc.id,
          name: input.name,
          amount: Math.round(input.amount),
          reason: input.reason || null,
          approvedById: ctx.userId,
        },
      });

      const newDiscount = acc.totalDiscount + Math.round(input.amount);
      const newBalance = Math.max(0, acc.totalBilled - newDiscount - acc.totalPaid);

      await tx.studentFeeAccount.update({
        where: { id: acc.id },
        data: { totalDiscount: newDiscount, balance: newBalance },
      });
    });

    await logAuditEvent({
      actorId: ctx.userId,
      action: "AWARD_SCHOLARSHIP",
      entityType: "StudentFeeAccount",
      entityId: input.feeAccountId,
      metadata: { name: input.name, amount: input.amount },
    });

    revalidatePath("/finance/scholarships");
    revalidatePath("/finance/accounts");
    return { success: true, message: "Scholarship/discount applied." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to apply scholarship",
    };
  }
}

const initiatePaymentSchema = z.object({
  feeAccountId: z.string().min(1),
  amount: z.coerce.number().int().min(100),
  method: z.nativeEnum(PaymentMethod),
  phoneNumber: z.string().trim().min(8).max(20),
});

export async function initiateMobileMoneyPayment(
  input: z.infer<typeof initiatePaymentSchema>
): Promise<ActionResult<{ paymentId: string; providerRef: string; instructions: string }>> {
  try {
    const ctx = await requireRole([Role.STUDENT, Role.ADMIN]);
    const data = initiatePaymentSchema.parse(input);

    const account = await prisma.studentFeeAccount.findUnique({
      where: { id: data.feeAccountId },
      include: { student: true },
    });
    if (!account) return { success: false, error: "Fee account not found." };
    assertStudentSelfOrAdmin(ctx, account.studentId);

    if (account.balance <= 0) {
      return { success: false, error: "This fee account is already fully paid." };
    }
    if (data.amount > account.balance) {
      return {
        success: false,
        error: `Payment amount (${data.amount} XAF) exceeds remaining balance (${account.balance} XAF).`,
      };
    }

    const idempotencyKey = `PAY-${crypto.randomUUID()}`;
    const provider = getPaymentProvider();

    const initiated = await provider.initiatePayment({
      amount: data.amount,
      phoneNumber: data.phoneNumber,
      method: data.method,
      externalId: idempotencyKey,
      studentEmail: account.student.email,
      studentName: `${account.student.firstName} ${account.student.lastName}`,
      description: `Tuition & Fees — ${account.student.matricule}`,
    });

    const payment = await prisma.payment.create({
      data: {
        feeAccountId: account.id,
        studentId: account.studentId,
        amount: data.amount,
        currency: "XAF",
        method: data.method,
        phoneNumber: data.phoneNumber,
        provider: initiated.provider,
        providerRef: initiated.providerRef,
        idempotencyKey,
        status: PaymentStatus.PENDING,
        rawProviderResponse: (initiated.raw ?? {}) as object,
      },
    });

    revalidatePath("/student/finance");
    revalidatePath("/finance/payments");
    return {
      success: true,
      data: {
        paymentId: payment.id,
        providerRef: initiated.providerRef,
        instructions: initiated.instructions,
      },
      message: "Payment initiated. Awaiting mobile money confirmation.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to initiate payment",
    };
  }
}

/**
 * Server-side verification against the trusted payment provider.
 * Never marks a payment SUCCESS without provider confirmation.
 */
export async function verifyPaymentWithProvider(
  paymentId: string
): Promise<ActionResult<{ status: PaymentStatus }>> {
  try {
    const ctx = await requireRole([Role.STUDENT, Role.ADMIN]);
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { student: true },
    });
    if (!payment) return { success: false, error: "Payment not found." };
    assertStudentSelfOrAdmin(ctx, payment.studentId);

    if (payment.status === PaymentStatus.SUCCESS) {
      return { success: true, data: { status: PaymentStatus.SUCCESS }, message: "Already verified." };
    }
    if (!payment.providerRef) {
      return { success: false, error: "Missing provider reference." };
    }

    const provider = getPaymentProvider(payment.provider);
    const verified = await provider.verifyTransaction(payment.providerRef);

    if (verified.status === "SUCCESS") {
      await settleVerifiedPayment(payment.id, verified.raw ?? {});
      revalidatePath("/student/finance");
      revalidatePath("/finance/payments");
      revalidatePath("/finance/accounts");
      return {
        success: true,
        data: { status: PaymentStatus.SUCCESS },
        message: "Payment verified and credited to your fee account.",
      };
    }

    if (verified.status === "FAILED" || verified.status === "CANCELLED") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status:
            verified.status === "FAILED"
              ? PaymentStatus.FAILED
              : PaymentStatus.CANCELLED,
          rawProviderResponse: (verified.raw ?? {}) as object,
        },
      });
      revalidatePath("/student/finance");
      return {
        success: false,
        error: `Payment ${verified.status.toLowerCase()} by provider.`,
      };
    }

    return {
      success: true,
      data: { status: PaymentStatus.PENDING },
      message: "Payment is still pending confirmation on mobile money.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Verification failed",
    };
  }
}

export async function settleVerifiedPayment(
  paymentId: string,
  rawProviderResponse: Record<string, unknown>
) {
  const settled = await prisma.$transaction(async (tx) => {
    const existing = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { feeAccount: true, student: true },
    });
    if (!existing || existing.status === PaymentStatus.SUCCESS) {
      return null; // Idempotent guard
    }

    const receiptNumber = `AIU-RCP-${new Date().getFullYear()}-${String(
      Math.floor(100000 + Math.random() * 900000)
    )}`;

    const updatedPayment = await tx.payment.update({
      where: { id: existing.id },
      data: {
        status: PaymentStatus.SUCCESS,
        verifiedAt: new Date(),
        receiptNumber,
        rawProviderResponse: rawProviderResponse as object,
      },
    });

    const newPaid = existing.feeAccount.totalPaid + existing.amount;
    const newBalance = Math.max(
      0,
      existing.feeAccount.totalBilled - existing.feeAccount.totalDiscount - newPaid
    );

    await tx.studentFeeAccount.update({
      where: { id: existing.feeAccountId },
      data: { totalPaid: newPaid, balance: newBalance },
    });

    return { updatedPayment, studentUserId: existing.student.userId, receiptNumber };
  });

  if (settled) {
    await sendNotification({
      userId: settled.studentUserId,
      title: "Payment Confirmed",
      message: `Your payment (${settled.receiptNumber}) has been verified and credited.`,
      type: NotificationType.FINANCE,
      link: "/student/finance",
    });
    await logAuditEvent({
      actorId: settled.studentUserId,
      action: "PAYMENT_VERIFIED",
      entityType: "Payment",
      entityId: settled.updatedPayment.id,
      metadata: {
        receiptNumber: settled.receiptNumber,
        amount: settled.updatedPayment.amount,
      },
    });
  }
}
