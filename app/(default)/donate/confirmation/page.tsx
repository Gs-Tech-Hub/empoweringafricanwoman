import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type ConfirmationPageProps = {
  searchParams: Promise<{ id?: string; status?: string }>;
};

const messages = {
  COMPLETED: {
    title: "Thank you for your donation",
    description: "Your payment has been confirmed. We appreciate your support.",
  },
  CANCELLED: {
    title: "Checkout cancelled",
    description: "No payment was completed. You can return to the donation form whenever you are ready.",
  },
  FAILED: {
    title: "Payment not completed",
    description: "We could not confirm this payment. Please try again or contact us if you were charged.",
  },
  PENDING: {
    title: "Payment confirmation pending",
    description: "Your payment is still being confirmed. Please check again shortly.",
  },
} as const;

export default async function DonationConfirmationPage({
  searchParams,
}: ConfirmationPageProps) {
  const { id, status } = await searchParams;
  const donation = id
    ? await prisma.donation.findUnique({
        where: { id },
        select: { status: true },
      })
    : null;
  const result =
    donation?.status === "PENDING" && status === "cancelled"
      ? messages.CANCELLED
      : donation
        ? messages[donation.status]
        : messages.FAILED;

  return (
    <section className="bg-brand-ivory py-16 md:py-24">
      <div className="content-container max-w-2xl">
        <div className="card-programme space-y-5 p-6 text-center md:p-10">
          <div className="gold-divider" />
          <h1 className="section-heading">{result.title}</h1>
          <p className="leading-relaxed text-brand-muted">{result.description}</p>
          <Link href="/donate" className="button-primary inline-flex">
            Return to donations
          </Link>
        </div>
      </div>
    </section>
  );
}
