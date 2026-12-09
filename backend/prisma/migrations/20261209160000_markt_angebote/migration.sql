-- Deal-Radar: Angebote aus Suchauftrags-Mails (Kleinanzeigen privat, ImmoScout24), abgeholt von Eidos.
CREATE TABLE "MarktAngebot" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "quelle" TEXT NOT NULL,
    "externeId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "preis" INTEGER,
    "ort" TEXT,
    "plz" TEXT,
    "stadt" TEXT,
    "wohnflaeche" INTEGER,
    "suche" TEXT,
    "eingang" TIMESTAMP(3) NOT NULL,
    "eidosScore" INTEGER,
    "eidosGruende" JSONB,
    "kontakt" TEXT,
    "aktiv" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "MarktAngebot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MarktAngebot_quelle_externeId_key" ON "MarktAngebot"("quelle", "externeId");
CREATE INDEX "MarktAngebot_aktiv_eingang_idx" ON "MarktAngebot"("aktiv", "eingang");
