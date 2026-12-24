import { AdvisorTool } from "@/components/home/tools/AdvisorTool";

/** /verkaufen: Kartenrahmen um denselben Verkaufsberater wie auf der Startseite. */
export function AdvisorForm() {
  return (
    <div className="border border-line bg-paper p-6 md:p-10">
      <div className="mb-8 flex flex-col gap-2 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">KI-Analyse</p>
          <h2 className="mt-2 text-h3 font-medium">Verkaufen — selbst oder mit Makler?</h2>
        </div>
        <p className="text-[0.875rem] text-ink-soft">Kostenlos und ohne Anmeldung.</p>
      </div>
      <AdvisorTool />
      <p className="mt-6 text-[0.8125rem] text-ink-soft">
        Die Logik bewertet offen, ob Sie überhaupt einen Makler brauchen.
      </p>
    </div>
  );
}
