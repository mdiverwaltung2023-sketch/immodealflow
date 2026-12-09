-- Deal-Radar: Angebote ueber immoMetrica (je Kunde eigener Zugang) statt Eidos-Suchauftragsmails.
-- Alte Eidos-Eintraege haben keinen Besitzer und werden verworfen (es gab keine produktiven Daten).
DELETE FROM "MarktAngebot";
ALTER TABLE "MarktAngebot" ADD COLUMN "daten" JSONB;
ALTER TABLE "MarktAngebot" ADD COLUMN "userId" TEXT NOT NULL;
DROP INDEX IF EXISTS "MarktAngebot_quelle_externeId_key";
CREATE UNIQUE INDEX "MarktAngebot_userId_quelle_externeId_key" ON "MarktAngebot"("userId", "quelle", "externeId");
CREATE INDEX "MarktAngebot_userId_aktiv_eingang_idx" ON "MarktAngebot"("userId", "aktiv", "eingang");

CREATE TABLE "ImmoMetricaSuche" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "searchId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "letzteOfferId" INTEGER,
    "abrufAm" TIMESTAMP(3),
    CONSTRAINT "ImmoMetricaSuche_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ImmoMetricaSuche_userId_searchId_key" ON "ImmoMetricaSuche"("userId", "searchId");

CREATE TABLE "ImmoMetricaZugang" (
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "letzterFehler" TEXT,
    "kontingent" JSONB,
    CONSTRAINT "ImmoMetricaZugang_pkey" PRIMARY KEY ("userId")
);
