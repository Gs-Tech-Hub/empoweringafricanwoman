import type { CurrencyCode } from "@/config/regions";

export const DONATION_PRESETS: Record<CurrencyCode, number[]> = {
  NGN: [5_000, 10_000, 25_000, 50_000],
  CAD: [25, 50, 100, 250],
  USD: [25, 50, 100, 250],
};
