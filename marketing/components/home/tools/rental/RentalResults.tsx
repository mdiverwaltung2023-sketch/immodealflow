"use client";

/**
 * Reusable rental search result — presentation only.
 *   mode "demo": fictional example flats from lib/tools/rentalDemo.ts, each labelled "BEISPIELOBJEKT"
 *   mode "live": genuine API listings (lib/tools/rentalSearch.ts → RentalListing)
 * The submitted search criteria are always shown separately from the listings.
 */
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ButtonLink } from "@/components/ui/Button";
import { images } from "@/content/images";
import { formatArea, formatDateDE, formatEUR, formatNumberDE } from "@/lib/format";
import { RENTAL_DEMO_NOTICE, type DemoListing } from "@/lib/tools/rentalDemo";
import { minRoomOptions, type RentalListing, type RentalSearchRequest } from "@/lib/tools/rentalSearch";
import { cardGrid, cardItem, revealItem, staggerParent } from "./rentalMotion";

const MAX_SHOWN = 6;
const imgSizes = "(min-width: 1440px) 400px, (min-width: 768px) 30vw, 92vw";

type Props = { request: RentalSearchRequest; signUpHref: string } & (
  | { mode: "demo"; listings: readonly DemoListing[] }
  | { mode: "live"; listings: RentalListing[]; total?: number }
);

export function RentalResults(props: Props) {
  const reduce = !!useReducedMotion();
  const item = revealItem(reduce);
  const { request, signUpHref, mode } = props;
  const total = props.mode === "live" ? props.total ?? props.listings.length : 0;

  return (
    <motion.div variants={staggerParent(reduce)} initial="hidden" animate="visible">
      {/* Header + submitted criteria (kept apart from the listings) */}
      <div className="grid gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-10 lg:gap-14">
        <motion.div variants={item}>
          <p className="eyebrow">
            {mode === "demo" ? "Beispielobjekte — Designvorschau" : `${formatNumberDE(total)} Treffer · ${request.city}`}
          </p>
          <h3 className="mt-3 text-h3 font-medium">
            {mode === "demo" ? "Entdecken Sie Ihr neues Zuhause." : "Wohnungen, die zu Ihrer Suche passen."}
          </h3>
          <p className="mt-2 text-ink-soft">
            {mode === "demo" ? "So könnte Ihre Wohnungssuche aussehen." : "Adressen werden erst nach der Registrierung angezeigt."}
          </p>
        </motion.div>
        <motion.section variants={item} aria-label="Ihre Suchkriterien">
          <h4 className="text-[0.9375rem] font-medium">Ihre Suchkriterien</h4>
          <SearchCriteria request={request} />
        </motion.section>
      </div>

      {/* Listings */}
      {props.listings.length === 0 ? (
        <motion.p variants={item} className="mt-8 text-ink-soft">
          Keine passenden Wohnungen in {request.city} gefunden. Passen Sie die Filter an — etwa Kaltmiete oder Zimmeranzahl.
        </motion.p>
      ) : (
        <motion.ul variants={cardGrid(reduce)} className="mt-8 grid gap-4 md:grid-cols-3 md:gap-5" aria-label={mode === "demo" ? "Beispielobjekte" : "Suchergebnisse"}>
          {props.mode === "demo"
            ? props.listings.map((l) => <DemoCard key={l.id} listing={l} reduce={reduce} />)
            : props.listings.slice(0, MAX_SHOWN).map((l) => <LiveCard key={l.id} listing={l} reduce={reduce} />)}
        </motion.ul>
      )}

      {mode === "demo" && (
        <motion.p variants={item} className="mt-8 border-l-2 border-ink pl-4 text-[0.9375rem] text-ink">
          {RENTAL_DEMO_NOTICE}
        </motion.p>
      )}

      {/* Voluntary registration — existing redirect helper, all filters preserved */}
      <motion.div variants={item} className="mt-8 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-ink">Finden Sie eine Wohnung, die zu Ihnen passt.</p>
          <p className="mt-1 text-ink-soft">Erstellen Sie Ihr kostenloses Suchprofil.</p>
        </div>
        <ButtonLink href={signUpHref} className="w-full sm:w-auto">Kostenlos registrieren</ButtonLink>
      </motion.div>
    </motion.div>
  );
}

function SearchCriteria({ request: r }: { request: RentalSearchRequest }) {
  const rooms = r.minRooms === null ? "Beliebig" : minRoomOptions.find((o) => o.value === String(r.minRooms))?.label ?? String(r.minRooms);
  const rows = [
    { label: "Stadt", value: r.city },
    { label: "Max. Kaltmiete", value: r.maxColdRent === null ? "Keine Angabe" : formatEUR(r.maxColdRent) },
    { label: "Min. Zimmer", value: rooms },
    { label: "Möbliert", value: r.furnished ? "Ja" : "Egal" },
    { label: "Haustiere erlaubt", value: r.petsAllowed ? "Ja" : "Egal" },
  ];
  return (
    <dl className="mt-3 border-t border-line text-[0.875rem]">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-6 border-b border-line py-2.5">
          <dt className="text-ink-soft">{row.label}</dt>
          <dd className="text-right font-medium text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------------------------------- cards --------------------------------- */

const frameCls = "group/img relative aspect-[4/3] overflow-hidden bg-stone";
const zoomCls = "object-cover transition-transform duration-500 ease-premium group-hover/img:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover/img:scale-100";

function Facts({ coldRent, livingArea, rooms, demo }: { coldRent: number; livingArea: number; rooms: number; demo: boolean }) {
  const r = formatNumberDE(rooms, Number.isInteger(rooms) ? 0 : 1);
  return (
    <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-[0.8125rem]">
      <div>
        <dt className="text-ink-soft">{demo ? "Beispielmiete" : "Kaltmiete"}</dt>
        <dd className="mt-0.5 font-medium tabular-nums text-ink">{formatEUR(coldRent)}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">Fläche</dt>
        <dd className="mt-0.5 font-medium tabular-nums text-ink">{formatArea(livingArea)}</dd>
      </div>
      <div>
        <dt className="text-ink-soft">Zimmer</dt>
        <dd className="mt-0.5 font-medium tabular-nums text-ink">{r} Zimmer</dd>
      </div>
    </dl>
  );
}

function DemoCard({ listing: l, reduce }: { listing: DemoListing; reduce: boolean }) {
  const img = images[l.image];
  return (
    <motion.li variants={cardItem(reduce)} className="flex flex-col border border-line bg-paper">
      <div className={frameCls}>
        <Image src={img.src} alt={img.alt} fill sizes={imgSizes} className={zoomCls} />
        <span className="absolute left-3 top-3 bg-paper px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink">
          Beispielobjekt
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-medium text-ink">{l.title}</p>
        <Facts coldRent={l.coldRent} livingArea={l.livingArea} rooms={l.rooms} demo />
      </div>
    </motion.li>
  );
}

function LiveCard({ listing: l, reduce }: { listing: RentalListing; reduce: boolean }) {
  const photo = l.photos?.[0];
  const tags = [l.furnished && "Möbliert", l.petsAllowed && "Haustiere erlaubt"].filter(Boolean) as string[];
  return (
    <motion.li variants={cardItem(reduce)} className="flex flex-col border border-line bg-paper">
      <div className={frameCls}>
        {photo ? (
          // API photos are served as delivered (no image-CDN rewrite).
          <Image src={photo.src} alt={photo.alt ?? l.title} fill unoptimized sizes={imgSizes} className={zoomCls} />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-[0.8125rem] text-ink-soft">Kein Foto verfügbar</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[0.8125rem] text-ink-soft">{[l.district, l.city].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 font-medium text-ink">{l.title}</p>
        <Facts coldRent={l.coldRent} livingArea={l.livingArea} rooms={l.rooms} demo={false} />
        {(l.availableFrom || tags.length > 0) && (
          <p className="mt-3 text-[0.8125rem] text-ink-soft">
            {[l.availableFrom && `Frei ab ${formatDateDE(new Date(l.availableFrom))}`, ...tags].filter(Boolean).join(" · ")}
          </p>
        )}
        {l.detailUrl && (
          <a href={l.detailUrl} className="link-underline mt-4 w-fit text-[0.875rem] font-semibold">Details ansehen</a>
        )}
      </div>
    </motion.li>
  );
}
