"use client";

import { useState } from "react";
import type { CurrencyCode, RegionId } from "@/config/regions";
import type { PaymentMethod } from "@/lib/payments/config";
import AmountSelector from "./AmountSelector";

type DonationFormProps = {
  regionId: RegionId;
  currency: CurrencyCode;
  presets: number[];
  availableProviders: PaymentMethod[];
  className?: string;
};

const amountLimits: Record<CurrencyCode, { min: number; max: number }> = {
  NGN: { min: 500, max: 5_000_000 },
  USD: { min: 5, max: 50_000 },
  CAD: { min: 5, max: 50_000 },
};

const providerLabels: Record<PaymentMethod, string> = {
  flutterwave: "Flutterwave",
  paypal: "PayPal",
};

export default function DonationForm({
  regionId,
  currency,
  presets,
  availableProviders,
  className = "",
}: DonationFormProps) {
  const [selectedPreset, setSelectedPreset] = useState<number | null>(presets[1] ?? presets[0] ?? null);
  const [customAmount, setCustomAmount] = useState("");
  const [provider, setProvider] = useState<PaymentMethod>(availableProviders[0] ?? "flutterwave");
  const [donorEmail, setDonorEmail] = useState("");
  const [donorName, setDonorName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const parsedCustom = customAmount ? Number(customAmount) : NaN;
    const amount = customAmount ? parsedCustom : selectedPreset;

    if (!amount || Number.isNaN(amount)) {
      setError("Please select or enter a valid amount.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          currency,
          frequency: "one_time",
          provider,
          region: regionId,
          donorEmail: donorEmail || undefined,
          donorName: donorName || undefined,
        }),
      });

      const data = (await response.json()) as { checkoutUrl?: string; error?: string };

      if (!response.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? "Unable to start checkout");
      }

      window.location.href = data.checkoutUrl;
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`card-programme space-y-6 p-6 md:p-8 ${className}`}
      aria-label="Donation form"
    >
      <AmountSelector
        presets={presets}
        currency={currency}
        minAmount={amountLimits[currency].min}
        maxAmount={amountLimits[currency].max}
        selected={selectedPreset}
        onSelect={(amount) => {
          setSelectedPreset(amount);
          setCustomAmount("");
        }}
        customAmount={customAmount}
        onCustomChange={(value) => {
          setCustomAmount(value);
          setSelectedPreset(null);
        }}
      />

      {availableProviders.length ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-brand-charcoal">
            Payment method
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {availableProviders.map((method) => (
              <label
                key={method}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  provider === method
                    ? "border-brand-secondary bg-brand-secondary/15 text-brand-charcoal"
                    : "border-brand-border bg-white text-brand-muted hover:border-brand-secondary"
                }`}
              >
                <input
                  type="radio"
                  name="payment-provider"
                  value={method}
                  checked={provider === method}
                  onChange={() => setProvider(method)}
                  className="accent-brand-primary"
                />
                {providerLabels[method]}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="rounded-xl border border-brand-border bg-white p-4 text-sm text-brand-muted" role="status">
          Secure online checkout is temporarily unavailable. Please check back soon.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="donor-name" className="mb-1 block text-sm text-brand-muted">
            Name (optional)
          </label>
          <input
            id="donor-name"
            type="text"
            value={donorName}
            onChange={(event) => setDonorName(event.target.value)}
            className="form-input w-full"
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="donor-email" className="mb-1 block text-sm text-brand-muted">
            Email
          </label>
          <input
            id="donor-email"
            type="email"
            required
            value={donorEmail}
            onChange={(event) => setDonorEmail(event.target.value)}
            className="form-input w-full"
            autoComplete="email"
          />
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="button-primary w-full"
        disabled={loading || availableProviders.length === 0}
      >
        {loading ? "Redirecting to secure checkout…" : "Continue to secure payment"}
      </button>
      <p className="text-xs text-brand-muted">
        {availableProviders.length
          ? `Your one-time donation is processed by ${providerLabels[provider]} on its secure hosted checkout.`
          : "Online payments are processed through secure hosted checkout."}
      </p>
    </form>
  );
}
