import crypto from "crypto";
import {
  InitiatePaymentInput,
  InitiatePaymentOutput,
  PaymentProvider,
  VerifiedTransactionStatus,
} from "./types";

/**
 * Fapshi regional aggregator adapter (supports MTN Mobile Money & Orange Money in XAF).
 * Configure FAPSHI_API_USER, FAPSHI_API_KEY, FAPSHI_BASE_URL, and PAYMENT_WEBHOOK_SECRET.
 */
export class FapshiPaymentProvider implements PaymentProvider {
  readonly name = "fapshi";

  private get headers() {
    const apiuser = process.env.FAPSHI_API_USER ?? "";
    const apikey = process.env.FAPSHI_API_KEY ?? "";
    if (!apiuser || !apikey) {
      throw new Error("Fapshi credentials (FAPSHI_API_USER / FAPSHI_API_KEY) are not configured");
    }
    return {
      "Content-Type": "application/json",
      apiuser,
      apikey,
    };
  }

  private get baseUrl() {
    return process.env.FAPSHI_BASE_URL || "https://sandbox.fapshi.com";
  }

  async initiatePayment(
    input: InitiatePaymentInput
  ): Promise<InitiatePaymentOutput> {
    const cleanPhone = input.phoneNumber.replace(/\D/g, "").replace(/^237/, "");
    const res = await fetch(`${this.baseUrl}/direct-pay`, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify({
        amount: Math.round(input.amount),
        phone: cleanPhone,
        medium: input.method === "MTN_MOMO" ? "mobile money" : "orange money",
        name: input.studentName,
        email: input.studentEmail,
        externalId: input.externalId,
        message: input.description,
      }),
    });

    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok || !data.transId) {
      throw new Error(
        typeof data.message === "string"
          ? data.message
          : "Failed to initiate Fapshi Mobile Money payment"
      );
    }

    return {
      provider: this.name,
      providerRef: String(data.transId),
      instructions:
        "A USSD prompt has been sent to your phone. Approve the payment with your PIN; your balance updates automatically once verified.",
      raw: data,
    };
  }

  async verifyTransaction(
    providerRef: string
  ): Promise<VerifiedTransactionStatus> {
    const res = await fetch(`${this.baseUrl}/payment-status/${providerRef}`, {
      method: "GET",
      headers: this.headers,
      cache: "no-store",
    });

    const data = (await res.json()) as Record<string, unknown>;
    const rawStatus = String(data.status || "").toUpperCase();

    let status: VerifiedTransactionStatus["status"] = "PENDING";
    if (rawStatus === "SUCCESSFUL" || rawStatus === "SUCCESS") status = "SUCCESS";
    else if (rawStatus === "FAILED") status = "FAILED";
    else if (rawStatus === "EXPIRED" || rawStatus === "CANCELLED") status = "CANCELLED";

    return {
      providerRef,
      status,
      amount: typeof data.amount === "number" ? data.amount : undefined,
      raw: data,
    };
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || !signatureHeader) return false;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");
    const sigBuf = Buffer.from(signatureHeader);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }
}
