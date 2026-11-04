import { NextResponse } from "next/server";
import { getPaymentSiteUrl } from "@/lib/payments/config";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  let siteUrl: string;
  try {
    siteUrl = getPaymentSiteUrl();
  } catch (error) {
    console.error("[donations:paypal cancel] Payment callback URL is not configured", error);
    return NextResponse.json({ error: "Payment callback is unavailable" }, { status: 503 });
  }

  const orderId = new URL(request.url).searchParams.get("token");
  const donation = orderId
    ? await prisma.donation.findUnique({
        where: { providerReference: orderId },
        select: { id: true },
      })
    : null;
  const url = new URL("/donate/confirmation", siteUrl);
  if (donation) {
    url.searchParams.set("id", donation.id);
  }
  url.searchParams.set("status", "cancelled");
  return NextResponse.redirect(url);
}
