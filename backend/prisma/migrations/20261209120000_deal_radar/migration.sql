-- Deal-Radar: Vorlieben im Investor-Profil, letzter Suchlauf je Nutzer, Szenarien je Nutzer und Termin.
ALTER TABLE "InvestorProfile" ADD COLUMN "homePlz" TEXT;
ALTER TABLE "InvestorProfile" ADD COLUMN "radiusKm" INTEGER;
ALTER TABLE "InvestorProfile" ADD COLUMN "strategy" TEXT;
ALTER TABLE "InvestorProfile" ADD COLUMN "renovationBudget" INTEGER;
ALTER TABLE "InvestorProfile" ADD COLUMN "taxMode" TEXT;
ALTER TABLE "InvestorProfile" ADD COLUMN "excludePartition" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "DealRadar" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'leer',
    "fehler" TEXT,
    "ergebnis" JSONB,
    CONSTRAINT "DealRadar_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DealRadar_userId_key" ON "DealRadar"("userId");

CREATE TABLE "ZvgSzenario" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "zvgListingId" TEXT NOT NULL,
    "ki" JSONB,
    "detail" JSONB,
    "eingaben" JSONB,
    CONSTRAINT "ZvgSzenario_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ZvgSzenario_userId_zvgListingId_key" ON "ZvgSzenario"("userId", "zvgListingId");
CREATE INDEX "ZvgSzenario_userId_idx" ON "ZvgSzenario"("userId");
