/**
 * Editorial imagery (Symbolbilder) — Unsplash License, free for commercial use.
 * None of these photos shows a listing on the platform; they are labelled
 * as Symbolbild where they could be mistaken for one.
 *
 * Datenschutz: next/image holt die Originale serverseitig und liefert sie über die
 * eigene Domain aus (/_next/image). Browser der Besucher sprechen nie mit Unsplash.
 */
export type EditorialImage = {
  src: string;
  alt: string;
  credit: string;
  page: string;
};

const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=2400&q=80&fm=jpg&fit=max`;

export const images = {
  villa: {
    src: u("1513584684374-8bab748fbf90"),
    alt: "Zweigeschossige Villa im Bauhaus-Stil mit großen, warm beleuchteten Glasflächen in der Dämmerung",
    credit: "Stephan Bechert",
    page: "https://unsplash.com/photos/yFV39g6AZ5o",
  },
  brickApartments: {
    src: u("1756298804980-e67f42ee9000"),
    alt: "Moderne Wohngebäude mit Klinkerfassade an einem ruhigen Kanal",
    credit: "Nikita Pishchugin",
    page: "https://unsplash.com/photos/4ntI_LPjpMU",
  },
  brickHouse: {
    src: u("1696237461860-630be53f179c"),
    alt: "Kubisches Einfamilienhaus aus rotem Klinker mit gepflegtem Garten",
    credit: "Bohdan Stocek",
    page: "https://unsplash.com/photos/J_pSdNTqncI",
  },
  interior: {
    src: u("1762544968153-b9b47435fefd"),
    alt: "Heller Wohnraum mit Ledersesseln, Kamin und hohen Fenstern",
    credit: "Clay Banks",
    page: "https://unsplash.com/photos/CCQi3pV95k0",
  },
  balconies: {
    src: u("1777580639977-05242c37c461"),
    alt: "Mehrfamilienhaus aus Klinker mit gläsernen Balkonbrüstungen",
    credit: "Beytullah Baş",
    page: "https://unsplash.com/photos/nYFWBh_IYdU",
  },
  pergolaHouse: {
    src: u("1633354747567-e0682586f082"),
    alt: "Modernes Wohnhaus mit weißer Fassade und Pergola über der Terrasse",
    credit: "juan verdaguer aguerrebehere",
    page: "https://unsplash.com/photos/0n94KqRz6rQ",
  },
  modernFlats: {
    src: u("1778239540855-c1171ba167d6"),
    alt: "Moderne Wohnanlage mit auskragenden Balkonen vor klarem Himmel",
    credit: "Alina Scheck",
    page: "https://unsplash.com/photos/RRYwRFvrCdI",
  },
  officeFacade: {
    src: u("1607636100526-4a882b9aa7a9"),
    alt: "Helle, rhythmisch gegliederte Fassade eines Bürogebäudes vor blauem Himmel",
    credit: "Fabian Kleiser",
    page: "https://unsplash.com/photos/6DBW0skDSX8",
  },
  geometricFacade: {
    src: u("1792767970720-bd5db5c28b4b"),
    alt: "Geometrische Fassade mit dunklen Fensterbändern in Untersicht",
    credit: "Rowan Heuvel",
    page: "https://unsplash.com/photos/ETGHRl5NiaM",
  },
  glazedBalconies: {
    src: u("1590479044746-038344c53e20"),
    alt: "Verglaste Balkone eines Mehrfamilienhauses mit Klinkerelementen",
    credit: "Felix Lemke",
    page: "https://unsplash.com/photos/zaiAh_sjC28",
  },
  gableHouse: {
    src: u("1564703048291-bcf7f001d83d"),
    alt: "Zeitgenössisches Giebelhaus mit Glasfront und dunkler Schindelfassade",
    credit: "Peter Jan Rijpkema",
    page: "https://unsplash.com/photos/pnEtsdgBeBE",
  },
  bauhausBW: {
    src: u("1643196441669-c10ce927146b"),
    alt: "Schwarz-Weiß-Aufnahme eines modernen Hauses im Stil der klassischen Moderne",
    credit: "Oliver Schweizer",
    page: "https://unsplash.com/photos/7684Fpi5A7M",
  },
  bauhausGreen: {
    src: u("1660437098698-2c854d8231a2"),
    alt: "Weißer Wohnbau der Moderne hinter hohen Kiefern",
    credit: "Georges Toiansky",
    page: "https://unsplash.com/photos/xrrEhcSdH3k",
  },
  altbau: {
    src: u("1776249348735-a73bfa51fa54"),
    alt: "Gründerzeitliche Altbaufassade mit Stuck und hohen Sprossenfenstern",
    credit: "Peter Mollner",
    page: "https://unsplash.com/photos/q0yN2DRQRFw",
  },
  brickMix: {
    src: u("1755428819133-d387c19e3808"),
    alt: "Historisches Backsteingebäude neben modernen Wohnhäusern vor bewaldetem Hang",
    credit: "Julia Taubitz",
    page: "https://unsplash.com/photos/tQnjuqYOnRI",
  },
  whiteBlock: {
    src: u("1568959706699-9477d2f2f67b"),
    alt: "Heller Wohnneubau mit großen Fenstern hinter Baumkronen",
    credit: "Paul Kapischka",
    page: "https://unsplash.com/photos/ufUZ_P_ycwc",
  },
  officeTower: {
    src: u("1631085474949-d8a367d9d26d"),
    alt: "Bürogebäude mit horizontalen Fensterbändern vor blauem Himmel",
    credit: "Xavier S.",
    page: "https://unsplash.com/photos/kJCM6Kwe4T0",
  },
  oldNew: {
    src: u("1783635684457-dbfe26576da3"),
    alt: "Verwitterte Altbaufassade direkt neben einer modernen Glasfassade",
    credit: "Sebastian Schuster",
    page: "https://unsplash.com/photos/vnRpcr6PPtE",
  },
  greenFacade: {
    src: u("1791287941168-354fab8d358c"),
    alt: "Weiße Wohnhausfassade, dicht bewachsen mit Kletterpflanzen",
    credit: "Felipe Melo",
    page: "https://unsplash.com/photos/yPs6HW0d8NA",
  },
  ornateStreet: {
    src: u("1779974705429-cc910df909be"),
    alt: "Reich verzierte Altbaufassaden im warmen Abendlicht",
    credit: "Carolina Nichitin",
    page: "https://unsplash.com/photos/DzOY5pIr0Z4",
  },
  forestHouse: {
    src: u("1793811234835-cabf013c85af"),
    alt: "Weißes Haus der Moderne zwischen Kiefern auf einer Wiese",
    credit: "Aurora Song",
    page: "https://unsplash.com/photos/B3GudhQFrrg",
  },
  windowGrid: {
    src: u("1467222376433-02f0a14e9a34"),
    alt: "Streng gerasterte Fensterfassade in Schwarz-Weiß",
    credit: "Ross Sokolovski",
    page: "https://unsplash.com/photos/Y--_wfmlukc",
  },
  gruenderzeit: {
    src: u("1783352100631-66c6296a9070"),
    alt: "Verzierte Gründerzeitfassade mit roten Fensterläden vor blauem Himmel",
    credit: "Jens Freudenau",
    page: "https://unsplash.com/photos/RccZdb0lp6c",
  },
  concrete: {
    src: u("1572371912192-be6aa9324d73"),
    alt: "Hohe dunkle Betonkuben vor hellem Himmel",
    credit: "Jan Gemerle",
    page: "https://unsplash.com/photos/mAcOacQ_SHI",
  },
  /* Homepage "01 — Die Plattform" only. Unsplash License (free assets, not Unsplash+).
     The photographers' metadata names a city; no location is claimed on the site. */
  platformInterior: {
    src: u("1529408686214-b48b8532f72c"),
    alt: "Wohnlicher Altbau-Wohnraum mit Holzboden, rundem Esstisch und großem Fenster im Tageslicht",
    credit: "Grant",
    page: "https://unsplash.com/photos/UhpYKnqZwE8",
  },
  platformResidential: {
    src: u("1775045309223-df2cd3ef3a0f"),
    alt: "Zeitgenössisches Wohnhaus mit großen Fenstern, Balkonen und begrüntem Dach",
    credit: "Eugenia Pan'kiv",
    page: "https://unsplash.com/photos/aX6yVE4uMo0",
  },
  /* Homepage "01 — Die Plattform" › statistics bento grid only. Unsplash License.
     No location is claimed on the site. */
  platformStats: {
    src: u("1792695909252-32dca22b91f7"),
    alt: "Helles, zeitgenössisches Wohnhaus mit bepflanzten Balkonen und großen Fenstern, eingerahmt von grünen Baumkronen im Sonnenlicht",
    credit: "Gaofeng You",
    page: "https://unsplash.com/photos/buaSEsKXvVk",
  },
  /* Homepage "02 — Werkzeuge" › Wohnung finden › DESIGN-PREVIEW cards only (fictional
     example flats). Unsplash License. No location is claimed. */
  rentalDemoModern: {
    src: u("1786564026100-7ad7ae7654b2"),
    alt: "Sonniger, moderner Wohnraum mit hellem Sofa, Holz-Sideboard und Glastrennwand",
    credit: "curaits",
    page: "https://unsplash.com/photos/p_xTs-dajHk",
  },
  rentalDemoAltbau: {
    src: u("1505409628601-edc9af17fda6"),
    alt: "Klassischer Altbau-Wohnraum mit Holzboden und Esstisch im warmen Tageslicht",
    credit: "yann maignan",
    page: "https://unsplash.com/photos/x3BCSWCAtrY",
  },
  rentalDemoContemporary: {
    src: u("1665249934445-1de680641f50"),
    alt: "Heller, zeitgenössischer Wohnraum mit großem Fenster und natürlichen Materialien",
    credit: "Danilo Rios",
    page: "https://unsplash.com/photos/AgK_XAqSbfk",
  },
  /* Homepage "02 — Werkzeuge" › Verkaufsberater › comparison cards only. Unsplash License.
     No location is claimed on the site. */
  advisorSelf: {
    src: u("1763842693142-b9a4d0bf4586"),
    alt: "Einladendes Fachwerkhaus inmitten eines grünen Gartens",
    credit: "Lutz Stallknecht",
    page: "https://unsplash.com/photos/Zl6_iEk6_OI",
  },
  advisorHybrid: {
    src: u("1719429227526-abd109f2edb8"),
    alt: "Zeitgenössisches Wohnhaus mit bepflanzten Balkonen vor blauem Himmel",
    credit: "Ivan Lopatin",
    page: "https://unsplash.com/photos/KbbTOQ7kAY0",
  },
  advisorAgent: {
    src: u("1614175849390-86e0fec0a5ae"),
    alt: "Elegante, helle Altbaufassade mit Balkonen und hohen Fenstern",
    credit: "Susanne Neumair",
    page: "https://unsplash.com/photos/TQsWaTdYJwA",
  },
  /* Homepage "03 — Für wen" panels only (Investoren keeps the existing "balconies").
     Unsplash License. No location is claimed on the site. */
  audienceHouse: {
    src: u("1773994788694-9bb9693b156b"),
    alt: "Modernes Einfamilienhaus mit großer Rasenfläche und Bäumen im Tageslicht",
    credit: "Adrien Olichon",
    page: "https://unsplash.com/photos/y9ur34DEmnI",
  },
  audienceInterior: {
    src: u("1600113529068-2192b0fa8eca"),
    alt: "Wohnlicher Wohnraum in einem historischen Gebäude mit Sofa, hohen Fenstern und klassischen Details",
    credit: "Annette Miller",
    page: "https://unsplash.com/photos/2DrvLGwfRq8",
  },
  /* Homepage "04 — Leistungen" tab showcase only. Unsplash License (free assets,
     not Unsplash+), verified 2026-12-14. No location is claimed on the site.
     "Anonymisierte Inserate" reuses the existing, otherwise unused `ornateStreet`. */
  serviceOffMarket: {
    src: u("1780653503232-8d0bb70550bb"),
    alt: "Wohnhausfassade mit bepflanzten Balkonen im warmen Abendlicht",
    credit: "heino eisner",
    page: "https://unsplash.com/photos/ew8VnpgX9UI",
  },
  serviceBidLimit: {
    src: u("1777580701909-afdd2a7ed1ea"),
    alt: "Zeitgenössische Fassade in warmen Bronzetönen mit großen, klar gegliederten Fenstern",
    credit: "Beytullah Baş",
    page: "https://unsplash.com/photos/F7fgAYOZMEs",
  },
  serviceProfiles: {
    src: u("1762138012606-86952dbcf08f"),
    alt: "Hauseingang aus Naturstein mit verglaster Holz-Doppeltür, Stufen und Pflanzen im Tageslicht",
    credit: "Danny Greenberg",
    page: "https://unsplash.com/photos/V0RmotUbTb0",
  },
  serviceAdvisor: {
    src: u("1777118997177-94c0c60cb2af"),
    alt: "Einfamilienhaus mit Ziegeldach hinter einer gepflegten Hecke und Bäumen im Sonnenlicht",
    credit: "Nicolas Görmer",
    page: "https://unsplash.com/photos/zH6YDDX_Mj8",
  },
  /* Homepage "05 — Haltung" only. Unsplash License (free asset, not Unsplash+),
     verified 2026-12-14; camera original (Nikon D850, 8256 px). No location is claimed. */
  haltungVilla: {
    src: u("1757524492552-d47a66a2b63e"),
    alt: "Moderne Villa aus Naturstein und Holz mit raumhohen, warm beleuchteten Glasflächen und gestaltetem Garten in der Abenddämmerung",
    credit: "Michael Brown",
    page: "https://unsplash.com/photos/cUoXTLVFQ9M",
  },
  /* Homepage "06 — Bereiche" cards only. Unsplash License (free assets, not Unsplash+),
     verified 2026-12-14; all camera originals. Illustrative only — no location is
     claimed, and no depicted property is offered on the platform. */
  areaMfh: {
    src: u("1697389185455-f39c7543cab9"),
    alt: "Mehrfamilienhaus mit warmer Terrakotta-Fassade, Balkonen und Pflanzen im Sonnenlicht",
    credit: "Nils Söderman",
    page: "https://unsplash.com/photos/UbvagE2LQZo",
  },
  areaEtw: {
    src: u("1603380871937-b461cd1c1a00"),
    alt: "Heller Altbau-Wohnraum mit Holzdielen, hohen Sprossenfenstern und Sessel im Tageslicht",
    credit: "Julia (beazy)",
    page: "https://unsplash.com/photos/-CihyL8dHyk",
  },
  areaGewerbe: {
    src: u("1614727396853-962aa072f0e7"),
    alt: "Zeitgenössisches Gebäude mit geschwungener, warm getönter Fassade und großen Glasflächen an einer Straße",
    credit: "Yana Marudova",
    page: "https://unsplash.com/photos/XC91w5bfxgA",
  },
  areaZvg: {
    src: u("1775485192626-35feb4d2944d"),
    alt: "Historische Stadthausfassade mit Stuck und schmiedeeisernen Balkonen vor blauem Himmel",
    credit: "Vanessa Zhu",
    page: "https://unsplash.com/photos/ycpVU-UnS_A",
  },
  areaMiete: {
    src: u("1788927775194-70e9b280dd79"),
    alt: "Gemütlicher Wohnraum mit Holzstuhl, Tagesbett und Rundbogen im warmen Tageslicht",
    credit: "Vincent Yap",
    page: "https://unsplash.com/photos/Y7zup896jrI",
  },
  /* /mieten hero only. Unsplash License (free asset, not Unsplash+), verified
     2026-12-14; camera original (Nikon, 5958 px). No location is claimed. */
  mietenHeroInterior: {
    src: u("1791542434985-b2fe1b5e01eb"),
    alt: "Heller, gemütlicher Wohnraum mit Holzboden, großem Fenster, grauem Sofa, Holzofen und Zimmerpflanzen im Tageslicht",
    credit: "Sven Brandsma",
    page: "https://unsplash.com/photos/Dbb34qhaF8U",
  },
  /* Homepage closing banner ("Bereit, bessere Deals zu sehen?") only. Unsplash License
     (free asset, not Unsplash+), checked and visually verified 2026-12-15; 6699 × 4466 px.
     No location is claimed. Exchange the photo here only (one place). */
  closingBanner: {
    src: u("1694859035074-cb7166b5e7ce"),
    alt: "Moderne Villa aus Naturstein mit Holzpergolen, raumhohen Glasflächen und warm beleuchtetem Garten in der Abenddämmerung",
    credit: "Igor Pyrig",
    page: "https://unsplash.com/photos/DwEjabQHKJU",
  },
  /* Investor Club (/pricing) hero only (InvestorClubHero). Unsplash License (free asset,
     not Unsplash+), checked and visually verified 2026-12-15; 4032 × 3024 px.
     Illustrative only — no location is claimed and no depicted property is offered. */
  investorClubHero: {
    src: u("1677582740063-5d2df183cc18"),
    alt: "Moderne Mehrfamilienhäuser mit Holzfassade, gläsernen Balkonen und bepflanzter Promenade im Sonnenlicht",
    credit: "Daniel Joho",
    page: "https://unsplash.com/photos/t6kQ-1N54Zw",
  },
  /* Investor Club (/pricing) closing CTA only — images supplied by the site owner
     (served locally from /public). Source/licence not recorded here: confirm the
     usage rights and add the credit to Impressum › Bildnachweise if required. */
  pricingCtaFacade: {
    src: "/images/pricing/cta-altbau-fassade.jpg",
    alt: "Sonnenbeschienene helle Altbaufassade mit Stuckverzierungen, Erkern und Balkonen hinter grünen Baumkronen",
    credit: "Vom Betreiber bereitgestellt",
    page: "",
  },
  pricingCtaInterior: {
    src: "/images/pricing/cta-wohnraum.jpg",
    alt: "Heller Wohnraum mit hellem Sofa, Holzmöbeln, Wollteppich und großer Fensterfront zum Balkon",
    credit: "Vom Betreiber bereitgestellt",
    page: "",
  },
  /* Investor Club (/pricing) closing banner (InvestorClubClosingCta) only. Unsplash License
     (free asset, not Unsplash+), checked and visually verified 2026-12-16; camera original
     (Sony ILCE-7M2), 6000 × 4000 px. Illustrative only (Symbolbild) — no location is claimed
     and no depicted property is offered on the platform. Exchange the photo here only. */
  investorClubClosing: {
    src: u("1538644421013-80420b100a40"),
    alt: "Wohnanlage mit Holzfassade, Balkonen und großen Fenstern im warmen Gegenlicht der tiefstehenden Sonne",
    credit: "Marvin Meyer",
    page: "https://unsplash.com/photos/QpbJe3bprDY",
  },
  /* Verkaufen (/verkaufen) hero only (VerkaufenHero). Unsplash License (free asset, not
     Unsplash+), checked and visually verified 2026-12-16; camera original (Canon EOS R8),
     6000 × 3375 px. Illustrative only (Symbolbild) — no location is claimed and the house
     is not offered on the platform. Exchange the photo here only. */
  verkaufenHero: {
    src: u("1766603636700-e9d80473f40f"),
    alt: "Zeitgenössisches Wohnhaus mit Holz- und Natursteinfassade, großen Glasfronten, Balkon und gepflegtem Rasen im warmen Tageslicht",
    credit: "Alef Morais",
    page: "https://unsplash.com/photos/d2hYqpR0YS0",
  },
  /* Kontakt (/kontakt) contact card only (KontaktView). Unsplash License (free asset, not
     Unsplash+), checked and visually verified 2026-12-17; camera photograph (Sony α7R IIIA),
     3200 × 1945 px. Photographer's caption: "Green eco housing estate." Illustrative only
     (Symbolbild) — not a company property; no location is claimed. Exchange the photo here only. */
  kontaktInterior: {
    src: u("1724652378738-bd6ac3663fa3"),
    alt: "Moderne Wohnanlage mit hellen, terrassenartig versetzten Fassaden, großen Fenstern und begrünten Balkonen über einem üppig bepflanzten Garten",
    credit: "Jakub Żerdzicki",
    page: "https://unsplash.com/photos/AZrkXZO9VDM",
  },
  /* Verkaufen (/verkaufen) "01 — Pfade" cards only (VerkaufenPaths). Unsplash License (free
     assets, not Unsplash+), checked and visually verified 2026-12-19; camera originals.
     Illustrative only (Symbolbild) — no location is claimed. */
  verkaufenPfadSelbst: {
    // Alex Tyson · Nikon D800 · 6000 × 4000 px
    src: u("1721901950363-a1a570d214cf"),
    alt: "Heller Wohn- und Essbereich mit hellem Holzparkett, Holztisch, hellen Polstermöbeln und bodentiefen Fenstern im Tageslicht",
    credit: "Alex Tyson",
    page: "https://unsplash.com/photos/39I_DvP8_to",
  },
  verkaufenPfadProfi: {
    // Dominic Chasse · Sony α7R IIIA · 7952 × 5304 px
    src: u("1780334491147-f41e514daa7e"),
    alt: "Beigefarbenes Altbau-Mehrfamilienhaus mit Ziegeldach und verzierten Fensterrahmungen zwischen hohen Laubbäumen und Wiese im Sonnenlicht",
    credit: "Dominic Chasse",
    page: "https://unsplash.com/photos/MfYXtWJezWQ",
  },
  /* Mieten (/mieten) closing CTA only (MietenClosingCta; shown in grayscale there via CSS).
     Felix Borchardt · Nikon D90 · 4288 × 2848 px. Unsplash License (free asset, not
     Unsplash+), checked and visually verified 2026-12-19. Symbolbild — no location is claimed. */
  mietenClosingFacade: {
    src: u("1797482593529-be1a659e9140"),
    alt: "Historische Natursteinfassade eines Wohnhauses mit hohen Sprossenfenstern, verzierten Fensterbekrönungen und schmiedeeisernen Balkongittern",
    credit: "Felix Borchardt",
    page: "https://unsplash.com/photos/dRU_orNCBBI",
  },
  /* Sign-in preview (/sign-in) only (SignInVisual). Lisa Anna · Sony α7 III · 6000 × 4000 px.
     Unsplash License (free asset, not Unsplash+), checked and visually verified 2026-12-19.
     Symbolbild — no location is claimed. */
  signInInterior: {
    src: u("1722942116386-84a8d233d686"),
    alt: "Heller Altbau-Wohnraum mit Fischgrätparkett, Stuckrosette, hohem Sprossenfenster mit hellen Vorhängen und einem Sofa in Naturtönen",
    credit: "Lisa Anna",
    page: "https://unsplash.com/photos/RxM-dPM8fg8",
  },
} satisfies Record<string, EditorialImage>;

export type ImageKey = keyof typeof images;
