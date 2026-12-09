-- Deal-Radar: "Beobachten" merkt sich, aus welchem Radar-Objekt ein Deal stammt
ALTER TABLE "Property" ADD COLUMN "radarQuelleId" TEXT;
CREATE INDEX "Property_ownerId_radarQuelleId_idx" ON "Property"("ownerId", "radarQuelleId");
