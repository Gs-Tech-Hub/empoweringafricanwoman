import { NextResponse } from "next/server";
import { completeDonation } from "@/lib/payments/complete-donation";
import { getPaymentSiteUrl } from "@/lib/payments/config";
import { verifyFlutterwaveTransaction } from "@/lib/payments/flutterwave";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function confirmationUrl(siteUrl: string, donationId: string | null, status: string) {
  const url = new URL("/donate/confirmation", siteUrl);
  if (donationId) {
    url.searchParams.set("id", donationId);
  }
  url.searchParams.set("status", status);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  let siteUrl: string;
  try {
    siteUrl = getPaymentSiteUrl();
  } catch (error) {
    console.error("[donations:flutterwave callback] Payment callback URL is not configured", error);
    return NextResponse.json({ error: "Payment callback is unavailable" }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const txRef = searchParams.get("tx_ref");
  const transactionId = searchParams.get("transaction_id");
  const status = searchParams.get("status");
  if (!txRef) {
    return confirmationUrl(siteUrl, null, "failed");
  }

  const donation = await prisma.donation.findUnique({
    where: { providerReference: txRef },
    select: { id: true, status: true },
  });
  if (!donation) {
    return confirmationUrl(siteUrl, null, "failed");
  }
  if (donation.status === "COMPLETED") {
    return confirmationUrl(siteUrl, donation.id, "completed");
  }
  if (!transactionId) {
    return confirmationUrl(siteUrl, donation.id, "processing");
  }

  try {
    const transaction = await verifyFlutterwaveTransaction(transactionId);
    if (
      transaction.status !== "successful" ||
      transaction.tx_ref !== txRef ||
      transaction.amount === undefined ||
      transaction.currency === undefined ||
      transaction.id === undefined
    ) {
      return confirmationUrl(siteUrl, donation.id, "processing");
    }

    const completedId = await completeDonation({
      provider: "FLUTTERWAVE",
      providerReference: txRef,
      providerTransactionId: String(transaction.id),
      amount: transaction.amount,
      currency: transaction.currency,
    });
    return confirmationUrl(siteUrl, completedId, completedId ? "completed" : "processing");
  } catch (error) {
    console.error("[donations:flutterwave callback] Transaction verification failed", error);
    return confirmationUrl(siteUrl, donation.id, "processing");
  }
}
