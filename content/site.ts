/* ============================================================================
   SINGLE SOURCE OF TRUTH FOR ALL SITE CONTENT

   Facts here are sourced. Where a claim could not be sourced it was rewritten
   to say only what is verifiable, rather than being invented — see NOTE lines.

   Sources used:
     - bs.wikipedia.org/wiki/Stari_Grad_(Sarajevo)  (census, area, council size)
     - starigrad.ba                                  (mjesne zajednice, statut)
     - Lokalni izbori BiH, oktobar 2024
   ========================================================================== */

/* --------------------------------------------------------------- PROFILE */

export const profile = {
  firstName: "Kerim",
  lastName: "Smailbegović",
  fullName: "Kerim Smailbegović",

  role: "Dopredsjedavajući Općinskog vijeća",
  roleShort: "Dopredsjedavajući OV",
  municipality: "Stari Grad Sarajevo",
  party: "Narod i Pravda",
  partyShort: "NiP",

  slogan: "Vaš glas u Vijeću",

  tagline:
    "Vijeće odlučuje o Starom Gradu. Vi odlučujete o Vijeću. Moj posao je da ta dva budu povezana svaki dan, a ne samo na izborima.",
} as const;

/* ------------------------------------------------------------------- NAV */

export const nav = [
  { label: "Početna", href: "/" },
  { label: "Biografija", href: "/#biografija" },
  { label: "Prioriteti", href: "/#prioriteti" },
  { label: "Inicijative", href: "/#inicijative" },
  { label: "Izvori", href: "/#izvori" },
  { label: "Kontakt", href: "/#kontakt" },
] as const;

/* ------------------------------------------------------------------ HERO */

export const hero = {
  eyebrow: "Općina Stari Grad · Sarajevo",
  /* Shown under the crest during the intro, where the two coats of arms are
     both in play — so it names him and both tiers of government. */
  introCaption: "Kerim Smailbegović · Kanton Sarajevo · Općina Stari Grad",
  /* The same line split for the crest screen, where the name sits ABOVE the
     shield and the two tiers of government below it. */
  introName: "Kerim Smailbegović",
  introTiers: "Kanton Sarajevo · Općina Stari Grad",
  headline: "VAŠ GLAS U VIJEĆU",
  sub: "Dopredsjedavajući Općinskog vijeća Stari Grad Sarajevo. Pitanje koje pošaljete danas ide na dnevni red — ne u ladicu.",
  /* PNG, not JPEG: the hero portrait carries a feathered alpha edge so it
     merges with the cityscape instead of sitting on it as a rectangle. */
  portrait: "/images/kerim-portrait.png",
  portraitAlt: "Kerim Smailbegović",
  backdrop: "/images/hero-sarajevo.jpg",
  backdropAlt: "Sarajevo u sumrak — Miljacka, mostovi i Stari Grad",
  /* Credit for the previous Wikimedia photo removed along with it — leaving
     it would have misattributed this image. Set this if the supplied
     photograph needs an attribution line; empty renders nothing. */
  backdropCredit: "",

  /* Grb Općine Stari Grad Sarajevo, from starigrad.ba.
     NOTE: municipal arms are regulated by the Statut. Confirm that use on a
     councillor's personal site is permitted before this goes live. */
  grb: "/images/grb-stari-grad.png",
  grbAlt: "Grb Općine Stari Grad Sarajevo",
  grbKanton: "/images/grb-kanton-sarajevo.png",
  grbKantonAlt: "Grb Kantona Sarajevo",

  /* Replaces the old CTA pair. Citizens arrive wanting one of these three;
     the chat launcher already covers "ask a question". */
  quickNav: [
    {
      label: "Prioriteti",
      href: "#prioriteti",
      note: "Oblasti u kojima tražim rezultat",
    },
    {
      label: "Inicijative",
      href: "#inicijative",
      note: "Mandat, sjednice i podneseno",
    },
    {
      label: "Zvanični izvori",
      href: "#izvori",
      note: "Statut, dokumenti, Općina",
    },
  ],
};

/* --------------------------------------------------- MOBILE MENU EMBLEMS */
/* The three bodies behind the mandate, each linking to its official site.
   Shown in the phone menu above/below the page links.

   Kanton Sarajevo: the bare ks.gov.ba host refuses non-browser requests
   (HTTP 400), so the link goes to the Government portal on the same domain,
   which answers and is the page a citizen actually wants. */
export const emblems = {
  party: {
    label: "Narod i Pravda",
    href: "https://www.narodipravda.ba/",
  },
  kanton: {
    label: "Kanton Sarajevo",
    href: "https://vlada.ks.gov.ba/",
  },
  opcina: {
    label: "Općina Stari Grad Sarajevo",
    href: "https://starigrad.ba/",
  },
};

/* ----------------------------------------------------------- KEY NUMBERS */
/* All four verified. Figures describe the municipality he serves — a
   councillor's personal tallies are not published anywhere citable. */

export const stats: {
  value: string;
  label: string;
  note: string;
  source: string;
}[] = [
  {
    value: "36.976",
    label: "Stanovnika",
    note: "Općina Stari Grad, popis stanovništva 2013.",
    source: "Popis stanovništva BiH 2013.",
  },
  {
    value: "16",
    label: "Mjesnih zajednica",
    note: "Od Baščaršije i Vratnika do Mošćanice i Sedrenika",
    source: "Općina Stari Grad Sarajevo",
  },
  {
    value: "31",
    label: "Vijećnik u Vijeću",
    note: "Ukupan sastav Općinskog vijeća Stari Grad",
    source: "Statut Općine Stari Grad Sarajevo",
  },
  {
    value: "49,69",
    label: "Kvadratnih kilometara",
    note: "Površina općine, najveća u gradskom području",
    source: "Popis stanovništva BiH 2013.",
  },
];

/* -------------------------------------------------------- MJESNE ZAJEDNICE */
/* All 16, per the municipality. Used by the marquee band. */

export const mjesneZajednice = [
  "Babića bašča",
  "Baščaršija",
  "Bistrik",
  "Ferhadija",
  "Hrid – Jarčedoli",
  "Kovači",
  "Logavina",
  "Mahmutovac",
  "Medrese",
  "Mjedenica",
  "Mošćanica",
  "Sedrenik",
  "Širokača",
  "Sumbuluša",
  "Toka-Džeka",
  "Vratnik",
];

/* ------------------------------------------------------------- BIOGRAPHY */
/* NOTE: written strictly from verifiable facts. Personal history (schooling,
   career before politics, family) is deliberately absent rather than guessed
   — Kerim should add it. */

export const biography = {
  heading: "Ko sam ja",
  paragraphs: [
    "Vijećnik sam u Općinskom vijeću Stari Grad Sarajevo, izabran na lokalnim izborima u oktobru 2024. godine ispred političke stranke Narod i Pravda. Vijeće me izabralo za dopredsjedavajućeg.",
    "Općinsko vijeće broji 31 vijećnika i odlučuje o stvarima koje se vide na ulici: o budžetu općine, o prostornom uređenju, o komunalnoj infrastrukturi i o subvencijama. Stari Grad je površinom najveća općina u gradskom području Sarajeva — 49,69 km², sa 16 mjesnih zajednica koje se protežu od Baščaršije do Mošćanice.",
    "Funkcija dopredsjedavajućeg nije počasna titula. To je mjesto sa kojeg se određuje šta dolazi na dnevni red. Moj posao je da tu dođe i ono što građanin prijavi iz svoje ulice.",
  ],
  portrait: "/images/kerim-bio.jpg",
};

/* ------------------------------------------------------------- PRIORITIES */
/* NOTE: these are genuine competences of a Sarajevo municipal council, and
   the descriptions state what the Council actually decides. The emphasis is
   Kerim's to confirm — have him review the wording before launch. */

export const priorities: {
  id: string;
  index: string;
  title: string;
  summary: string;
  points: string[];
}[] = [
  {
    id: "transparentnost",
    index: "01",
    title: "Transparentno Vijeće",
    summary:
      "Vijeće usvaja budžet i općinske odluke. Građanin ima pravo znati šta je usvojeno i zašto, jezikom koji se razumije bez pravnika.",
    points: [
      "Javno objavljen dnevni red prije svake sjednice",
      "Kratko obrazloženje uz svako glasanje",
      "Otvoreni podaci o utrošku općinskog budžeta",
    ],
  },
  {
    id: "komunalno",
    index: "02",
    title: "Komunalni red u mahalama",
    summary:
      "Stari Grad je strm. Rasvjeta, stepeništa, odvoz otpada i zimsko održavanje nisu isti problem na Baščaršiji i na Sedreniku.",
    points: [
      "Sanacija stepeništa i pristupnih puteva",
      "Javna rasvjeta u perifernim mjesnim zajednicama",
      "Redovno zimsko održavanje uzbrdica",
    ],
  },
  {
    id: "mladi",
    index: "03",
    title: "Da mladi ostanu",
    summary:
      "Općina raspolaže poslovnim prostorima i subvencijama. To su konkretne poluge kojima se utiče na to hoće li mlada porodica ostati u Starom Gradu.",
    points: [
      "Podrška zapošljavanju u zanatima Baščaršije",
      "Subvencije za mlade porodice",
      "Namjena praznog općinskog poslovnog prostora",
    ],
  },
  {
    id: "bastina",
    index: "04",
    title: "Baština koja živi",
    summary:
      "Baščaršija je radno mjesto za stotine ljudi, a ne samo razglednica. Prostorno uređenje je u nadležnosti Vijeća.",
    points: [
      "Zaštita zanatskih radnji od istiskivanja",
      "Uređenje javnih prostora u historijskom jezgru",
      "Balans između turizma i života stanovnika",
    ],
  },
];

/* --------------------------------------------------------- INICIJATIVE */
/* ---------------------------------------------------------------------------
   HOW TO FILL THIS IN
   ---------------------------------------------------------------------------
   Općina Stari Grad publishes every councillor's initiatives in a public
   register, titled "IME PREZIME – Inicijativa za …":
       https://starigrad.ba/?s=Inicijativa+za

   All 17 pages of results for "Smailbegović" on starigrad.ba were checked and
   contain NO entry in that format — the register lists initiatives by other
   councillors but none under his name. So none are listed below: writing
   initiatives that are not on the public record would be inventing them.

   Kerim will know what he has filed even where the municipality has not
   published it. Add each one to `items` and it renders immediately.
   `status` drives the badge: "usvojena" | "u proceduri".

   Until `items` has entries the list does not render at all — the section
   shows only the verified mandate record. That is deliberate: an empty
   "no initiatives" state on his own site would say the wrong thing.
   ------------------------------------------------------------------------ */

export type Initiative = {
  title: string;
  date: string;
  session?: string;
  outcome: string;
  status: "usvojena" | "u proceduri";
  source?: string;
};

export const initiatives = {
  heading: "Inicijative u Vijeću",
  intro:
    "Vijećnička inicijativa je formalni prijedlog koji vijećnik podnosi Vijeću — od sanacije jedne ulice do izmjene općinske odluke. Općina objavljuje sve podnesene inicijative u javnom registru.",
  registerLabel: "Registar vijećničkih inicijativa Općine",
  registerUrl: "https://starigrad.ba/?s=Inicijativa+za",

  /* Verified mandate record. Sources checked on starigrad.ba. */
  mandate: [
    {
      year: "2024",
      title: "Izbor u Općinsko vijeće Stari Grad Sarajevo",
      body: "Mandat vijećnika ispred političke stranke Narod i Pravda, nakon lokalnih izbora održanih u oktobru 2024. godine.",
      source: "Lokalni izbori u BiH, oktobar 2024.",
    },
    {
      year: "2024",
      title: "Izabran za dopredsjedavajućeg Vijeća",
      body: "Na konstituirajućoj sjednici Općinskog vijeća Stari Grad Sarajevo, u sazivu od 31 vijećnika.",
      source: "Općina Stari Grad Sarajevo",
    },
    {
      year: "2025",
      title: "Usvojen Budžet Općine za 2026. godinu",
      body: "Na 13. redovnoj sjednici Općinskog vijeća, 30. decembra 2025. godine, usvojen je budžet Općine i planovi rada za 2026. godinu.",
      source: "Općina Stari Grad Sarajevo, 30.12.2025.",
    },
    {
      year: "2026",
      title: "16. redovna sjednica Vijeća",
      body: "Vijeće je u ovom sazivu održalo šesnaest redovnih sjednica, na kojima se odlučuje o općinskim odlukama, prostornim planovima i budžetu.",
      source: "Općina Stari Grad Sarajevo, 09.03.2026.",
    },
  ],

  /* Add Kerim's initiatives here — see the note above. */
  items: [] as Initiative[],
};

/* ------------------------------------------------------- OFFICIAL SOURCES */
/* Replaces the placeholder news feed. These are real, checkable destinations —
   useful to a citizen today. Swap for a live post list once Kerim publishes. */

export const officialSources: {
  label: string;
  title: string;
  description: string;
  href: string;
}[] = [
  {
    label: "Općina",
    title: "Općina Stari Grad Sarajevo",
    description:
      "Zvanična stranica općine: aktuelnosti, javni pozivi, kontakti službi i mjesnih zajednica.",
    href: "https://starigrad.ba/",
  },
  {
    label: "Dokument",
    title: "Statut Općine Stari Grad",
    description:
      "Osnovni akt općine — nadležnosti Vijeća, način odlučivanja i prava građana u postupku.",
    href: "https://starigrad.ba/dokumenti/statut2024/",
  },
  {
    label: "Stranka",
    title: "Narod i Pravda",
    description:
      "Program i zvanična saopćenja političke stranke ispred koje je izabran mandat.",
    href: "https://www.narodipravda.ba/",
  },
];

/* -------------------------------------------------------------- CONTACT */

export const contact = {
  heading: "Predložite inicijativu",
  intro:
    "Vijećnička inicijativa je formalni prijedlog koji ide pred Općinsko vijeće — od sanacije jednog stepeništa do izmjene općinske odluke. Ako u vašoj ulici, zgradi ili mjesnoj zajednici postoji problem koji općina može riješiti, opišite ga.",
  ctaLabel: "Predložite inicijativu",
  /* Stated on the page because the API enforces it — a limit the citizen
     only discovers by hitting it reads as a malfunction. */
  limitNote:
    "Jedan prijedlog mjesečno po osobi, da bi svaki mogao biti stvarno pročitan i razmotren.",
  office:
    "Općina Stari Grad Sarajevo, Zelenih beretki 4, 71000 Sarajevo",
  officeSource: "Sjedište Općine Stari Grad Sarajevo",
  /* Central switchboard as published by the municipality. */
  officePhone: "+387 33 28 23 00",
  officeWeb: "https://starigrad.ba/",

  /* Confirmed directly by Kerim, 19 Aug 2026. Note it is NOT published on
     starigrad.ba — the only address there is the general info@ one, behind
     Cloudflare obfuscation — so it cannot be re-verified from the web. */
  email: "kerim.smailbegovic@starigrad.ba",

  /* Rendered only where a url is filled in, so an unset profile leaves no
     dead icon on the page. */
  social: [
    {
      network: "instagram" as const,
      label: "Instagram",
      handle: "@smailbegovic.kerim",
      url: "https://www.instagram.com/smailbegovic.kerim/",
    },
    {
      network: "facebook" as const,
      label: "Facebook",
      handle: "",
      url: "", // TODO: awaiting the profile URL
    },
  ],
};

/* -------------------------------------------------------------- CHATBOT */

export const chatbot = {
  title: "Pitajte Kerima",
  greeting:
    "Ovdje možete postaviti pitanje o Starom Gradu — o ulici, zgradi, mjesnoj zajednici ili odluci Vijeća. Poruka ide direktno Kerimu.",
  placeholder: "Napišite svoje pitanje…",
  sendLabel: "Pošalji",

  /* Same widget, different framing when opened from the Kontakt section.
     An initiative needs a location to be actionable, so that field stops
     being optional in this mode. */
  initiative: {
    title: "Prijedlog inicijative",
    greeting:
      "Opišite problem koji općina može riješiti: šta je, gdje je, i šta bi trebalo uraditi. Konkretan prijedlog ima veće šanse da dođe na dnevni red.",
    placeholder:
      "Npr. Stepenište u ulici… je oštećeno i neosvijetljeno. Potrebna je sanacija i rasvjeta.",
    sendLabel: "Pošaljite prijedlog",
    successMessage:
      "Prijedlog je zaprimljen. Ako je izvodljiv, javljamo vam se na ostavljeni kontakt.",
  },
  successMessage:
    "Poruka je poslana. Odgovor stiže na kontakt koji ste ostavili.",
  errorMessage:
    "Poruka nije poslana. Pokušajte ponovo ili nazovite ured Općine.",
  consentNote:
    "Slanjem poruke pristajete da vas kontaktiramo na ostavljeni kontakt.",
};

/* ----------------------------------------------------------------- META */

export const siteMeta = {
  title: `${profile.fullName} — ${profile.role}, ${profile.municipality}`,
  description:
    "Zvanična stranica Kerima Smailbegovića, dopredsjedavajućeg Općinskog vijeća Stari Grad Sarajevo. Prioriteti, rad u Vijeću i direktan kanal za pitanja građana.",
  url: "https://kerimsmailbegovic.ba",
  locale: "bs_BA",
};
