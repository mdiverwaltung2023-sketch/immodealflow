-- Gesuche von Immobilienkaeufern aus dem Eidos-Brief (29.12.2026). Additiv.
CREATE TABLE "Kaufgesuch" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "firma" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "ort" TEXT NOT NULL,
    "weVon" INTEGER,
    "weBis" INTEGER,
    "maxPreis" INTEGER,
    "finanzierung" TEXT NOT NULL,
    "einwilligung" TEXT NOT NULL,
    "einwilligtAm" TIMESTAMP(3) NOT NULL,
    "userId" TEXT,

    CONSTRAINT "Kaufgesuch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Kaufgesuch_token_key" ON "Kaufgesuch"("token");

CREATE INDEX "Kaufgesuch_userId_idx" ON "Kaufgesuch"("userId");

CREATE TABLE "BriefTermine" (
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "listingIds" TEXT[],

    CONSTRAINT "BriefTermine_pkey" PRIMARY KEY ("token")
);
