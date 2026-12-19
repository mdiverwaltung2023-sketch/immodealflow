-- Investor-Paket (Oikos + Domos + Nous, 19.12.2026). Additiv, aendert keine Bestandsdaten.
ALTER TABLE "User" ADD COLUMN "paketStatus" TEXT;
ALTER TABLE "User" ADD COLUMN "paketSubscriptionId" TEXT;
ALTER TABLE "User" ADD COLUMN "paketValidUntil" TIMESTAMP(3);
CREATE UNIQUE INDEX "User_paketSubscriptionId_key" ON "User"("paketSubscriptionId");
