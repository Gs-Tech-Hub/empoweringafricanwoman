import { NextResponse } from "next/server";
import { completeDonation } from "@/lib/payments/complete-donation";
import { getPaymentSiteUrl } from "@/lib/payments/config";
import { capturePayPalOrder } from "@/lib/payments/paypal";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  let siteUrl: string;
  try {
    siteUrl = getPaymentSiteUrl();
  } catch (error) {
    console.error("[donations:paypal return] Payment callback URL is not configured", error);
    return NextResponse.json({ error: "Payment callback is unavailable" }, { status: 503 });
  }

  const orderId = new URL(request.url).searchParams.get("token");
  if (!orderId) {
    return NextResponse.redirect(new URL("/donate/confirmation?status=failed", siteUrl));
  }

  const donation = await prisma.donation.findUnique({
    where: { providerReference: orderId },
    select: { id: true, status: true },
  });
  if (!donation) {
    return NextResponse.redirect(new URL("/donate/confirmation?status=failed", siteUrl));
  }
  if (donation.status === "COMPLETED") {
    const url = new URL("/donate/confirmation", siteUrl);
    url.searchParams.set("id", donation.id);
    url.searchParams.set("status", "completed");
    return NextResponse.redirect(url);
  }

  try {
    const order = await capturePayPalOrder(orderId);
    const capture = order.purchase_units?.[0]?.payments?.captures?.find(
      (item) =>
        item.status === "COMPLETED" &&
        Boolean(item.id && item.amount?.value && item.amount.currency_code),
    );
    const captureId = capture?.id;
    const captureAmount = capture?.amount?.value;
    const captureCurrency = capture?.amount?.currency_code;

    if (
      order.id !== orderId ||
      !captureId ||
      !captureAmount ||
      !captureCurrency
    ) {
      throw new Error("PayPal did not return a completed capture");
    }

    const donationId = await completeDonation({
      provider: "PAYPAL",
      providerReference: orderId,
      providerTransactionId: captureId,
      amount: Number(captureAmount),
      currency: captureCurrency,
    });
    const url = new URL("/donate/confirmation", siteUrl);
    if (donationId) {
      url.searchParams.set("id", donationId);
      url.searchParams.set("status", "completed");
    } else {
      url.searchParams.set("id", donation.id);
      url.searchParams.set("status", "processing");
    }
    return NextResponse.redirect(url);
  } catch (error) {
    console.error("[donations:paypal return] Payment capture failed", error);
    const url = new URL("/donate/confirmation", siteUrl);
    url.searchParams.set("id", donation.id);
    url.searchParams.set("status", "processing");
    return NextResponse.redirect(url);
  }
}
