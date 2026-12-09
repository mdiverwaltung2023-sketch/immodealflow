-- Deal-Radar: Suchgebiet waehlbar (Umkreis um PLZ, bestimmte Bundeslaender oder bundesweit).
ALTER TABLE "InvestorProfile" ADD COLUMN "searchScope" TEXT;
ALTER TABLE "InvestorProfile" ADD COLUMN "searchStates" TEXT[] DEFAULT ARRAY[]::TEXT[];
