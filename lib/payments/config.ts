import type { CurrencyCode } from "@/config/regions";
import type { DonationProvider } from "@prisma/client";

export type PaymentMethod = "flutterwave" | "paypal";

export function isPaymentMethodConfigured(method: PaymentMethod) {
  if (method === "flutterwave") {
    return Boolean(
      process.env.FLUTTERWAVE_SECRET_KEY && process.env.FLUTTERWAVE_WEBHOOK_SECRET,
    );
  }

  return Boolean(
    process.env.PAYPAL_CLIENT_ID &&
      process.env.PAYPAL_CLIENT_SECRET &&
      process.env.PAYPAL_WEBHOOK_ID,
  );
}

export function isPaymentMethodAvailable(method: PaymentMethod, currency: CurrencyCode) {
  if (!isPaymentMethodConfigured(method)) {
    return false;
  }
  return method !== "paypal" || currency === "USD" || currency === "CAD";
}

export function getPaymentSiteUrl() {
  const configuredUrl = process.env.SITE_URL || process.env.AUTH_URL;
  if (!configuredUrl) {
    throw new Error("SITE_URL or AUTH_URL must be configured for payment callbacks");
  }

  const url = new URL(configuredUrl);
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    url.hostname !== "localhost"
  ) {
    throw new Error("Payment callback URL must use HTTPS in production");
  }
  return url.origin;
}

export function toDonationProvider(method: PaymentMethod): DonationProvider {
  return method === "paypal" ? "PAYPAL" : "FLUTTERWAVE";
}
