CREATE TYPE "DonationProvider" AS ENUM ('FLUTTERWAVE', 'PAYPAL');
CREATE TYPE "DonationStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED');

CREATE TABLE "Donation" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "provider" "DonationProvider" NOT NULL,
    "providerReference" TEXT,
    "providerTransactionId" TEXT,
    "checkoutUrl" TEXT,
    "status" "DonationStatus" NOT NULL DEFAULT 'PENDING',
    "donorEmail" TEXT NOT NULL,
    "donorName" TEXT,
    "frequency" TEXT NOT NULL DEFAULT 'one_time',
    "region" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Donation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Donation_providerReference_key" ON "Donation"("providerReference");
CREATE UNIQUE INDEX "Donation_providerTransactionId_key" ON "Donation"("providerTransactionId");
CREATE INDEX "Donation_status_createdAt_idx" ON "Donation"("status", "createdAt");
CREATE INDEX "Donation_donorEmail_createdAt_idx" ON "Donation"("donorEmail", "createdAt");
