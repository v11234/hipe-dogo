import crypto from "crypto";
import {
  InitiatePaymentInput,
  InitiatePaymentOutput,
  PaymentProvider,
  VerifiedTransactionStatus,
} from "./types";

const SANDBOX_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || "ums_sandbox_webhook_secret";

export function signSandboxWebhook(rawBody: string, secret = SANDBOX_SECRET): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export class SandboxPaymentProvider implements PaymentProvider {
  readonly name = "sandbox";

  async initiatePayment(
    input: InitiatePaymentInput
  ): Promise<InitiatePaymentOutput> {
    const prefix = input.method === "MTN_MOMO" ? "SBX-MOMO" : "SBX-OM";
    const providerRef = `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    return {
      provider: this.name,
      providerRef,
      instructions: `Sandbox ${input.method === "MTN_MOMO" ? "MTN Mobile Money" : "Orange Money"} request initiated for ${input.phoneNumber}. Confirm payment via webhook verification.`,
      raw: {
        sandbox: true,
        externalId: input.externalId,
        amount: input.amount,
        method: input.method,
      },
    };
  }

  async verifyTransaction(
    providerRef: string
  ): Promise<VerifiedTransactionStatus> {
    if (providerRef.includes("FAIL")) {
      return { providerRef, status: "FAILED", raw: { sandbox: true } };
    }
    return {
      providerRef,
      status: "SUCCESS",
      raw: { sandbox: true, verifiedAt: new Date().toISOString() },
    };
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!signatureHeader) return false;
    const expected = signSandboxWebhook(rawBody);
    const sigBuf = Buffer.from(signatureHeader);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }
}
