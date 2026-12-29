export type Felder = {
  ort: string; we_von: number | null; we_bis: number | null; preis: string; finanzierung: string; name: string; email: string;
};
export type Brief = {
  firma: string; name: string; abgemeldet: boolean; ort: string; einwilligung: string; gesuch: Felder | null;
};
export type Termin = {
  objektart: string; plz: string | null; ort: string | null; amtsgericht: string | null; verkehrswert: number | null;
  termin: string | null; km: number | null;
};
export type BriefAntwort = {
  brief: Brief | null;
  versteigerungen: { gesamtImUmkreis: number; nah: boolean; katalog: number; termine: Termin[] };
};
