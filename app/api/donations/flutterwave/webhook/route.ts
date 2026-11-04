import { NextResponse } from "next/server";
import { z } from "zod";
import { completeDonation } from "@/lib/payments/complete-donation";
import {
  verifyFlutterwaveTransaction,
  verifyFlutterwaveWebhookSignature,
} from "@/lib/payments/flutterwave";

export const runtime = "nodejs";

const webhookSchema = z.object({
  data: z.object({
    id: z.union([z.number(), z.string()]),
    tx_ref: z.string(),
  }),
});

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (
    !verifyFlutterwaveWebhookSignature(
      request.headers.get("verif-hash"),
      process.env.FLUTTERWAVE_WEBHOOK_SECRET,
    )
  ) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  try {
    const transaction = await verifyFlutterwaveTransaction(String(parsed.data.data.id));
    if (
      transaction.status !== "successful" ||
      transaction.tx_ref !== parsed.data.data.tx_ref ||
      transaction.amount === undefined ||
      transaction.currency === undefined ||
      transaction.id === undefined
    ) {
      return NextResponse.json({ error: "Unverified transaction" }, { status: 400 });
    }

    const donationId = await completeDonation({
      provider: "FLUTTERWAVE",
      providerReference: transaction.tx_ref,
      providerTransactionId: String(transaction.id),
      amount: transaction.amount,
      currency: transaction.currency,
    });
    if (!donationId) {
      return NextResponse.json({ error: "No matching pending donation" }, { status: 400 });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[donations:flutterwave webhook] Transaction verification failed", error);
    return NextResponse.json({ error: "Unable to verify transaction" }, { status: 502 });
  }
}
