import { NextResponse } from "next/server";
import { getRegionConfig } from "@/config/regions";
import { createFlutterwavePaymentLink } from "@/lib/payments/flutterwave";
import {
  getPaymentSiteUrl,
  isPaymentMethodAvailable,
  toDonationProvider,
} from "@/lib/payments/config";
import { createPayPalOrder } from "@/lib/payments/paypal";
import { prisma } from "@/lib/prisma";
import { donationRequestSchema, validateDonationAmount } from "@/lib/validation/donation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = donationRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid donation details" },
      { status: 400 },
    );
  }

  const donationInput = parsed.data;
  const region = getRegionConfig(donationInput.region);
  if (donationInput.currency !== region.defaultCurrency) {
    return NextResponse.json(
      { error: "Currency does not match the selected region" },
      { status: 400 },
    );
  }
  if (!validateDonationAmount(donationInput.amount, donationInput.currency, [])) {
    return NextResponse.json(
      { error: "Amount is outside the permitted range for this currency" },
      { status: 400 },
    );
  }
  if (!isPaymentMethodAvailable(donationInput.provider, donationInput.currency)) {
    return NextResponse.json(
      { error: "This payment method is not available for the selected currency" },
      { status: 400 },
    );
  }

  let siteUrl: string;
  try {
    siteUrl = getPaymentSiteUrl();
  } catch (error) {
    console.error("[donations] Payment callback URL is not configured", error);
    return NextResponse.json(
      { error: "Secure checkout is temporarily unavailable" },
      { status: 503 },
    );
  }

  try {
    const donation = await prisma.donation.create({
      data: {
        amount: donationInput.amount,
        currency: donationInput.currency,
        provider: toDonationProvider(donationInput.provider),
        donorEmail: donationInput.donorEmail,
        donorName: donationInput.donorName,
        frequency: donationInput.frequency,
        region: donationInput.region,
      },
    });

    try {
      let checkoutUrl: string;
      if (donationInput.provider === "flutterwave") {
        const txRef = `don_${donation.id}`;
        checkoutUrl = await createFlutterwavePaymentLink({
          amount: donationInput.amount,
          currency: donationInput.currency,
          email: donationInput.donorEmail,
          name: donationInput.donorName,
          txRef,
          redirectUrl: `${siteUrl}/api/donations/flutterwave/callback`,
        });
        await prisma.donation.update({
          where: { id: donation.id },
          data: { providerReference: txRef, checkoutUrl },
        });
      } else {
        const order = await createPayPalOrder({
          donationId: donation.id,
          amount: donationInput.amount,
          currency: donationInput.currency,
          email: donationInput.donorEmail,
          returnUrl: `${siteUrl}/api/donations/paypal/return`,
          cancelUrl: `${siteUrl}/api/donations/paypal/cancel`,
        });
        checkoutUrl = order.approvalUrl;
        await prisma.donation.update({
          where: { id: donation.id },
          data: { providerReference: order.orderId, checkoutUrl },
        });
      }

      return NextResponse.json({ checkoutUrl });
    } catch (error) {
      await prisma.donation.update({
        where: { id: donation.id },
        data: { status: "FAILED" },
      });
      throw error;
    }
  } catch (error) {
    console.error("[donations] Failed to create donation checkout", error);
    return NextResponse.json(
      { error: "Unable to start secure checkout. Please try again." },
      { status: 502 },
    );
  }
}
