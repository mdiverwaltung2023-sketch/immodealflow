-- Kalender: eigene Termine und Google-Kalender-Verbindung
CREATE TABLE "KalenderTermin" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "art" TEXT NOT NULL DEFAULT 'SONSTIGES',
    "titel" TEXT NOT NULL,
    "beginn" TIMESTAMP(3) NOT NULL,
    "ende" TIMESTAMP(3),
    "ganztaegig" BOOLEAN NOT NULL DEFAULT false,
    "ort" TEXT,
    "notiz" TEXT,
    "propertyId" TEXT,
    CONSTRAINT "KalenderTermin_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "KalenderTermin_userId_beginn_idx" ON "KalenderTermin"("userId", "beginn");

CREATE TABLE "GoogleKalender" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT,
    "refreshToken" TEXT NOT NULL,
    "kalenderId" TEXT,
    "letzterSync" TIMESTAMP(3),
    "letzterFehler" TEXT,
    "anzahl" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "GoogleKalender_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GoogleKalender_userId_key" ON "GoogleKalender"("userId");
