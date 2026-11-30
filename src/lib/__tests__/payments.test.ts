import { describe, expect, it } from "vitest";
import { getPaymentProvider, signSandboxWebhook } from "@/lib/payments";

describe("Payment Provider & Webhook Verification", () => {
  it("verifies valid HMAC webhook signature and rejects forged signatures", () => {
    const provider = getPaymentProvider("sandbox");
    const payload = JSON.stringify({
      providerRef: "SBX-MOMO-12345",
      status: "SUCCESS",
      amount: 150000,
    });
    const validSig = signSandboxWebhook(payload);

    expect(provider.verifyWebhookSignature(payload, validSig)).toBe(true);
    expect(provider.verifyWebhookSignature(payload, "forged_signature")).toBe(false);
    expect(provider.verifyWebhookSignature(payload, null)).toBe(false);
  });

  it("initiates MTN MoMo and Orange Money payments with providerRef", async () => {
    const provider = getPaymentProvider("sandbox");
    const momo = await provider.initiatePayment({
      amount: 100000,
      phoneNumber: "+237671000000",
      method: "MTN_MOMO",
      externalId: "idem-1",
      studentEmail: "student@aiu.edu.cm",
      studentName: "Alice Mbarga",
      description: "Tuition payment",
    });
    expect(momo.provider).toBe("sandbox");
    expect(momo.providerRef).toContain("SBX-MOMO");

    const om = await provider.initiatePayment({
      amount: 50000,
      phoneNumber: "+237690000000",
      method: "ORANGE_MONEY",
      externalId: "idem-2",
      studentEmail: "student@aiu.edu.cm",
      studentName: "Alice Mbarga",
      description: "Registration fee",
    });
    expect(om.providerRef).toContain("SBX-OM");
  });
});
