import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/payments";
import { settleVerifiedPayment } from "@/lib/actions/finance";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature =
      req.headers.get("x-webhook-signature") ||
      req.headers.get("x-fapshi-signature") ||
      req.headers.get("x-signature");

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const providerRef = String(
      payload.providerRef || payload.transId || payload.reference || ""
    );
    if (!providerRef) {
      return NextResponse.json(
        { error: "Missing providerRef / transId" },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { providerRef },
    });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const provider = getPaymentProvider(payment.provider);
    if (!provider.verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    // Server-to-server verification against trusted payment provider
    const verified = await provider.verifyTransaction(providerRef);

    if (verified.status === "SUCCESS") {
      await settleVerifiedPayment(payment.id, verified.raw ?? payload);
      return NextResponse.json({ ok: true, status: "SUCCESS" });
    }

    if (verified.status === "FAILED" || verified.status === "CANCELLED") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status:
            verified.status === "FAILED"
              ? PaymentStatus.FAILED
              : PaymentStatus.CANCELLED,
          rawProviderResponse: (verified.raw ?? payload) as object,
        },
      });
      return NextResponse.json({ ok: true, status: verified.status });
    }

    return NextResponse.json({ ok: true, status: "PENDING" });
  } catch (err) {
    console.error("[Webhook /api/webhooks/payments]", err);
    return NextResponse.json(
      { error: "Internal webhook error" },
      { status: 500 }
    );
  }
}
