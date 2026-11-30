import { PaymentMethod } from "@prisma/client";

export interface InitiatePaymentInput {
  amount: number; // XAF
  phoneNumber: string;
  method: PaymentMethod;
  externalId: string; // idempotencyKey
  studentEmail: string;
  studentName: string;
  description: string;
}

export interface InitiatePaymentOutput {
  provider: string;
  providerRef: string;
  checkoutUrl?: string;
  instructions: string;
  raw?: Record<string, unknown>;
}

export interface VerifiedTransactionStatus {
  providerRef: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED";
  amount?: number;
  raw?: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: string;
  initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput>;
  verifyTransaction(providerRef: string): Promise<VerifiedTransactionStatus>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
}
