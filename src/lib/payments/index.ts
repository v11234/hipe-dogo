import { FapshiPaymentProvider } from "./fapshi";
import { SandboxPaymentProvider } from "./sandbox";
import { PaymentProvider } from "./types";

export function getPaymentProvider(override?: string): PaymentProvider {
  const provider = (override || process.env.PAYMENT_PROVIDER || "sandbox").toLowerCase();
  if (provider === "fapshi") {
    return new FapshiPaymentProvider();
  }
  return new SandboxPaymentProvider();
}

export * from "./types";
export { signSandboxWebhook } from "./sandbox";
