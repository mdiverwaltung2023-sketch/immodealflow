"use client";

import { Button } from "@/components/ui/Button";
import { signUpWithRedirect } from "@/lib/links";

/**
 * Mietbörse search — like the current site, filters are carried into the
 * sign-up so the matching flats are shown directly afterwards.
 */
export function RentalSearchForm({ compact = false }: { compact?: boolean }) {
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    window.location.assign(
      signUpWithRedirect("/rental-marketplace", {
        city: String(fd.get("city") ?? "").trim(),
        rentMax: String(fd.get("maxRent") ?? ""),
        roomsMin: String(fd.get("minRooms") ?? ""),
        furnished: fd.get("furnished") === "on",
        petsAllowed: fd.get("pets") === "on",
      }),
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-2 gap-4 md:grid-cols-12 md:items-end">
      <div className={`col-span-2 ${compact ? "md:col-span-3" : "md:col-span-4"}`}>
        <label htmlFor="rent-city" className="field-label">Stadt</label>
        <input id="rent-city" name="city" className="field" placeholder="z. B. Düsseldorf" autoComplete="address-level2" />
      </div>
      <div className="col-span-1 md:col-span-2">
        <label htmlFor="rent-max" className="field-label">Max. Kaltmiete (€)</label>
        <input id="rent-max" name="maxRent" type="number" inputMode="numeric" min={0} className="field" placeholder="1.400" />
      </div>
      <div className="col-span-1 md:col-span-2">
        <label htmlFor="rent-rooms" className="field-label">Min. Zimmer</label>
        <select id="rent-rooms" name="minRooms" className="field" defaultValue="">
          <option value="">Beliebig</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="2.5">2,5</option>
          <option value="3">3</option>
          <option value="4">4+</option>
        </select>
      </div>
      <fieldset className={`col-span-2 flex h-12 items-center gap-5 ${compact ? "md:col-span-3" : "md:col-span-2"}`}>
        <legend className="sr-only">Ausstattung</legend>
        {[
          { name: "furnished", label: "Möbliert" },
          { name: "pets", label: "Haustiere erlaubt" },
        ].map((o) => (
          <label key={o.name} className="flex cursor-pointer items-center gap-2 text-[0.875rem]">
            <input type="checkbox" name={o.name} className="size-4 accent-ink" />
            {o.label}
          </label>
        ))}
      </fieldset>
      <div className="col-span-2 md:col-span-2">
        <Button type="submit" className="w-full" arrow>Wohnungen finden</Button>
      </div>
      <p className="col-span-2 text-[0.8125rem] text-ink-soft md:col-span-12">
        Kostenlos registrieren · Bewerben in einem Klick · AGG-konform
      </p>
    </form>
  );
}
