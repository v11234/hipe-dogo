import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { assertStudentSelfOrAdmin, requireAuth } from "@/lib/auth";
import { formatCurrencyXAF } from "@/lib/types";
import { generateReceiptPdf, ReceiptPdfData } from "@/lib/pdf/receiptPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  try {
    const { paymentId } = await params;
    const ctx = await requireAuth();
    const [payment, uniSetting] = await Promise.all([
      prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          student: { include: { programme: true } },
          feeAccount: { include: { academicYear: true } },
        },
      }),
      prisma.systemSetting.findUnique({ where: { key: "university_profile" } }),
    ]);

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    assertStudentSelfOrAdmin(ctx, payment.studentId);

    if (payment.status !== PaymentStatus.SUCCESS) {
      return NextResponse.json(
        { error: "Receipts are only available for verified successful payments." },
        { status: 400 }
      );
    }

    const uniName =
      (uniSetting?.value as { name?: string } | null)?.name ??
      "HIPE — The Career Builder";

    const data: ReceiptPdfData = {
      universityName: uniName,
      receiptNumber: payment.receiptNumber ?? payment.id,
      studentName: `${payment.student.firstName} ${payment.student.lastName}`,
      matricule: payment.student.matricule,
      programme: payment.student.programme.name,
      academicYear: payment.feeAccount.academicYear.name,
      method: payment.method === "MTN_MOMO" ? "MTN Mobile Money" : "Orange Money",
      phoneNumber: payment.phoneNumber,
      providerRef: payment.providerRef ?? "-",
      amountFormatted: formatCurrencyXAF(payment.amount),
      remainingBalanceFormatted: formatCurrencyXAF(payment.feeAccount.balance),
      verifiedAt: (payment.verifiedAt ?? payment.createdAt).toISOString().slice(0, 10),
    };

    const pdfBytes = await generateReceiptPdf(data);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Receipt_${data.receiptNumber}.pdf"`,
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[PDF Receipt Error]", err);
    const status =
      err && typeof err === "object" && "statusCode" in err
        ? Number((err as { statusCode: number }).statusCode)
        : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate receipt" },
      { status }
    );
  }
}
