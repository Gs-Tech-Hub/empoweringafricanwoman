import { NextResponse } from "next/server";
import { z } from "zod";
import { completeDonation } from "@/lib/payments/complete-donation";
import { verifyPayPalWebhook } from "@/lib/payments/paypal";

export const runtime = "nodejs";

const webhookSchema = z.object({
  event_type: z.string(),
  resource: z.object({
    id: z.string(),
    status: z.string().optional(),
    amount: z.object({
      value: z.string(),
      currency_code: z.string(),
    }).optional(),
    supplementary_data: z.object({
      related_ids: z.object({ order_id: z.string().optional() }).optional(),
    }).optional(),
  }),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  try {
    const verified = await verifyPayPalWebhook(
      {
        authAlgorithm: request.headers.get("paypal-auth-algo"),
        certUrl: request.headers.get("paypal-cert-url"),
        transmissionId: request.headers.get("paypal-transmission-id"),
        transmissionSignature: request.headers.get("paypal-transmission-sig"),
        transmissionTime: request.headers.get("paypal-transmission-time"),
      },
      body,
    );
    if (!verified) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const event = parsed.data;
    if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
      return NextResponse.json({ received: true });
    }
    const orderId = event.resource.supplementary_data?.related_ids?.order_id;
    const amount = event.resource.amount;
    if (event.resource.status !== "COMPLETED" || !orderId || !amount) {
      return NextResponse.json({ error: "Incomplete capture event" }, { status: 400 });
    }

    const donationId = await completeDonation({
      provider: "PAYPAL",
      providerReference: orderId,
      providerTransactionId: event.resource.id,
      amount: Number(amount.value),
      currency: amount.currency_code,
    });
    if (!donationId) {
      return NextResponse.json({ error: "No matching pending donation" }, { status: 400 });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[donations:paypal webhook] Webhook verification failed", error);
    return NextResponse.json({ error: "Unable to verify PayPal webhook" }, { status: 502 });
  }
}
