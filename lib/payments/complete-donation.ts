import type { DonationProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function amountsMatch(first: number, second: number) {
  return Math.round(first * 100) === Math.round(second * 100);
}

export async function completeDonation(input: {
  provider: DonationProvider;
  providerReference: string;
  providerTransactionId: string;
  amount: number;
  currency: string;
}) {
  const donation = await prisma.donation.findUnique({
    where: { providerReference: input.providerReference },
  });
  if (
    !donation ||
    donation.provider !== input.provider ||
    donation.currency !== input.currency ||
    !amountsMatch(Number(donation.amount), input.amount)
  ) {
    return null;
  }

  if (donation.status === "COMPLETED") {
    return donation.providerTransactionId === input.providerTransactionId
      ? donation.id
      : null;
  }
  if (donation.status !== "PENDING") {
    return null;
  }

  const result = await prisma.donation.updateMany({
    where: { id: donation.id, status: "PENDING" },
    data: {
      status: "COMPLETED",
      providerTransactionId: input.providerTransactionId,
      completedAt: new Date(),
    },
  });
  if (result.count === 1) {
    return donation.id;
  }

  const current = await prisma.donation.findUnique({ where: { id: donation.id } });
  return current?.status === "COMPLETED" &&
    current.providerTransactionId === input.providerTransactionId
    ? current.id
    : null;
}
