-- Oeffentlicher Katalog der Zwangsversteigerungen (taeglicher Abruf vom ZVG-Portal der Justiz).
-- Gehoert keinem Nutzer; jeder angemeldete Nutzer kann einen Termin in seine eigenen Deals uebernehmen.
CREATE TABLE "ZvgListing" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "zvgId" TEXT NOT NULL,
    "land" TEXT NOT NULL DEFAULT 'nw',
    "court" TEXT NOT NULL,
    "caseNumber" TEXT,
    "objectType" TEXT NOT NULL,
    "address" TEXT,
    "plz" TEXT,
    "city" TEXT,
    "marketValue" INTEGER,
    "auctionDate" TIMESTAMP(3),
    "sourceUpdated" TEXT,
    "detailUrl" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZvgListing_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ZvgListing_zvgId_key" ON "ZvgListing"("zvgId");
CREATE INDEX "ZvgListing_active_auctionDate_idx" ON "ZvgListing"("active", "auctionDate");
CREATE INDEX "ZvgListing_court_idx" ON "ZvgListing"("court");
