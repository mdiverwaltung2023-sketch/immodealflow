-- Deal-Radar: feste Regeln (Filter) je Portal oder fuer alle Portale gleich
ALTER TABLE "InvestorProfile" ADD COLUMN "radarRules" JSONB;
