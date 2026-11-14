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
  introCaption: "Kerim Smailbegović · · · Općina Stari Grad",
  /* The same line split for the crest screen, where the name sits ABOVE the
     shield and the two tiers of government below it. */
  introName: "Kerim Smailbegović",
  introTiers: " · Općina Stari Grad ·",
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
    "Moje ime je Kerim Smailbegović - Magistar Političkih Nauka univerziteta u Sarajevu, inače specijalizovan u odsjeku politologije. Obnašam funkciju vijećnika u Općinskom vijeću Stari Grad Sarajevo, izabran na lokalnim izborima u oktobru 2024. godine ispred političke stranke Narod i Pravda. Vijeće opštine je odlučilo da budem izabran za dopredsjedavajućeg OVSG.",
    "Općinsko vijeće broji 31 vijećnika i odlučuje o stvarima koje se vide na ulici: o budžetu općine, o prostornom uređenju, o komunalnoj infrastrukturi i o subvencijama. Stari Grad je površinom najveća općina u gradskom području Sarajeva — 49,69 km², sa 16 mjesnih zajednica koje se protežu od Baščaršije do Mošćanice.",
    "Funkcija dopredsjedavajućeg nije počasna titula. To je mjesto sa kojeg se određuje šta dolazi na dnevni red. Moj posao je da tu dođe i ono što građanin prijavi iz svoje ulice.",
  ],
portrait: "/images/kerim-bio.jpg",
academicLinks: [
  {
    label:
      "Magistarski rad — Ideološke Atribucije i Ciljevi Libertarijanskog Anarhizma u Politici",
    href: "https://fpn.unsa.ba/b/wp-content/uploads/2023/09/IDEOLOSKE-ATRIBUCIJE-I-CILJEVI-LIBERTARIJANSKOG-ANARHIZMA-U-POLITICI-Smailbegovic-Kerim.pdf",
  },
  {
    label: "Odbrana završnog magistarskog rada",
    href: "https://fpn.unsa.ba/b/odbrana-zavrsnog-magistarskog-rada-kandidata-kinje-smailbegovic-kerim/",
  },
],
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
      "Otvoreno i transparentno Općinsko vijeće, s javno dostupnim dnevnim redovima, transparentnim odlukama i jasnim djelovanjem u interesu građana.",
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
      "Uređene, čiste i sigurne mahale kroz redovno održavanje čistoće, javne rasvjete, sanaciju stepeništa i pristupnih puteva te kvalitetno zimsko održavanje.",
    points: [
      "Sanacija stepeništa i pristupnih puteva",
      "Javna rasvjeta u perifernim mjesnim zajednicama",
      "Redovno zimsko održavanje uzbrdica",
    ],
  },
  {
    id: "mladi",
    index: "03",
    title: "Mladi u Starom Gradu",
    summary:
      "Stvaranje boljih uslova za život mladih, privlačenje novih mladih porodica i izgradnja pretpostavki da mladi ostanu, žive i zasnivaju porodice u Starom Gradu.",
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
      "Baščaršija je radno mjesto za stotine ljudi i naša živa baština, a ne samo razglednica. Njegovati ovu baštinu je velika čast, ali i politička odgovornost koju kao Dopredsjedavajući Općinskog vijeća shvatam krajnje ozbiljno. Prioritet je da Baščaršija ostane autentičan dom svojim stanovnicima, a ne samo izlog za turiste.",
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
  heading: "Inicijative i vijećnička pitanja",
  intro:
    "Vijećnička inicijativa je formalni prijedlog koji vijećnik podnosi Vijeću — od sanacije jedne ulice do izmjene općinske odluke.",
  registerLabel: "SPISAK PODNESENIH INICIJATIVA I VIJEĆNIČKIH PITANJA",
  registerUrl: "/spisak-inicijativa.pdf",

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

/* ------------------------------------------------------ INITIATIVE FORM */
/* The formal route: a form whose submission is mailed to Kerim in a fixed,
   ordered layout (the field labels below are the labels in that e-mail).
   The chat is the quick route — see `chatbot`.

   Categories are NOT copied from an official list: none is published by
   Općina Stari Grad. They follow the municipal competences named in the
   Poslovnik Općinskog vijeća (komunalno, saobraćaj, mjesne zajednice…). */

export const initiativeForm = {
  openLabel: "Predložite inicijativu",
  closeLabel: "Zatvori formu",
  title: "Prijava vijećničke inicijative",
  intro:
    "Popunite formular. Prijava stiže direktno Kerimu e-mailom, u unaprijed određenom obliku, i uz vaš kontakt ga možemo obavijestiti o ishodu.",
  submitLabel: "Pošalji inicijativu",
  sendingLabel: "Šaljem...",
  subjectPrefix: "Vijećnička inicijativa",
  fromName: "kerimsmailbegovic.ba — formular za inicijative",
  senderTypes: ["Građanin", "Vijećnik", "Mjesna zajednica", "NVO"],
  categories: [
    "Komunalna infrastruktura (putevi, trotoari, rasvjeta)",
    "Čistoća i otpad",
    "Javne zelene površine i parkovi",
    "Saobraćaj i parking",
    "Vodovod i kanalizacija",
    "Mjesne zajednice",
    "Socijalna i boračka pitanja",
    "Obrazovanje, kultura i sport",
    "Okoliš i komunalni red",
    "Ostalo",
  ],
  /* Why attachments travel separately, said once and plainly: a big file in the
     form can silently fail, and a separate e-mail with the reference number
     stays attached to the right proposal when several arrive. */
  attachmentNote:
    "Fotografije i dokumente šaljete zasebno, e-mailom. Poslije slanja formulara dobijate referentni broj; upišite ga u predmet e-maila s prilogom, da prilog uvijek stigne uz pravu prijavu i ne izgubi se među drugim porukama.",
  consentLabel:
    "Saglasan/saglasna sam s obradom podataka navedenom ispod i potvrđujem da su podaci tačni.",
  /* DRAFT — needs Kerim's approval. Retention (12 mjeseci) is a proposal.
     Web3Forms processes the data outside BiH, so it is disclosed. */
  privacyNotice:
    "Podatke koje unesete (ime, kontakt, adresa, opis) koristi isključivo Kerim Smailbegović, općinski vijećnik Općine Stari Grad Sarajevo, kao kontrolor, u svrhu razmatranja vaše prijave i, po potrebi, podnošenja vijećničke inicijative ili pitanja nadležnim organima. Podaci se šalju putem servisa Web3Forms (obrada izvan BiH) na e-mail kontrolora. Čuvaju se najduže 12 mjeseci ili do povlačenja saglasnosti. Imate pravo na pristup, ispravku, brisanje i povlačenje saglasnosti u svakom trenutku, putem e-maila navedenog ispod, te pravo žalbe Agenciji za zaštitu ličnih podataka u BiH. Slanje podataka je dobrovoljno.",
  notConfigured:
    "Formular još nije povezan s e-mailom. Pokušajte kasnije ili koristite „Pitajte Kerima“.",
  error:
    "Prijava nije poslana. Pokušajte ponovo ili koristite „Pitajte Kerima“ ili e-mail.",
  thanks: {
    title: "Inicijativa je poslana!",
    body: "Hvala vam. Vaša prijava je stigla Kerimu i bit će pročitana. Ako je potrebno, javit će vam se na ostavljeni kontakt.",
    back: "Vrati se na početnu",
    refLabel: "Referentni broj",
    attachHint:
      "Ako imate prilog (fotografiju ili dokument), pošaljite ga na e-mail ispod i upišite ovaj broj u predmet poruke.",
  },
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
  label: "Javni Pozivi",
  title: "Općina Stari Grad Sarajevo",
  description:
    "Pregled aktuelnih javnih poziva, konkursa i informacija od značaja za građane.",
  href: "https://starigrad.ba/kategorija-jp/javni-poziv/",
},
];

/* -------------------------------------------------------------- CONTACT */

export const contact = {
  heading: "Predložite inicijativu",
  intro:
    "Vijećnička inicijativa je formalni prijedlog koji ide pred Općinsko vijeće — od sanacije jednog stepeništa do izmjene općinske odluke. Ako u vašoj ulici, zgradi ili mjesnoj zajednici postoji problem koji općina može riješiti, opišite ga.",
  ctaLabel: "Predložite inicijativu",
  /* The formal route is the form in the Inicijative section; the chat is the
     quick one. Said once here so a citizen picks the right door. */
  chatNote:
    "Za brzo pitanje, bez formulara, koristite „Pitajte Kerima“ u donjem desnom uglu ekrana.",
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

  /* The chat is the quick channel. A formal vijećnička inicijativa goes
     through the form instead — this line points there from inside the chat. */
  formHint: "Treba vam formalna vijećnička inicijativa?",
  formHintCta: "Otvorite formular",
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
