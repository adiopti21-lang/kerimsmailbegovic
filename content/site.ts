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
    "Općina donosi odluke koje oblikuju svakodnevni život u Starom Gradu. Vi odlučujete ko će vas predstavljati. Moj zadatak je da budem vaša veza s Općinom, ne samo kroz rad u Općinskom vijeću, već i svakodnevnim kontaktom s građanima, slušanjem njihovih potreba, prepoznavanjem problema i zalaganjem da se njihovi prijedlozi i inicijative pretvore u konkretna rješenja."
} as const;

/* ------------------------------------------------------------------- NAV */

export const nav = [
  { label: "Početna", href: "/" },
  { label: "Novosti", href: "/#novosti" },
  { label: "Prioriteti", href: "/#prioriteti" },
  { label: "Inicijative", href: "/#inicijative" },
  { label: "Kolumna", href: "/#kolumne" },
  { label: "Biografija", href: "/#biografija" },
  { label: "Kontakt", href: "/#kontakt" },
] as const;

/* ------------------------------------------------------------------ HERO */

export const hero = {
  eyebrow: "Općina Stari Grad · Sarajevo",
  /* Shown under the crest during the intro, where the two coats of arms are
     both in play — so it names him and both tiers of government. */
  introCaption: "Kerim Smailbegović · Općina Stari Grad",
  /* The same line split for the crest screen, where the name sits ABOVE the
     shield and the two tiers of government below it. */
  introName: "Kerim Smailbegović",
  introTiers: "Općina Stari Grad",
  headline: "VAŠ GLAS U VIJEĆU",
  sub: "Dopredsjedavajući Općinskog vijeća Stari Grad Sarajevo. Zastupam interese građana, pokrećem inicijative i zagovaram konkretna riješenja za probleme naše zajednice.",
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
    "Moje ime je Kerim Smailbegović, magistar političkih nauka Univerziteta u Sarajevu, Fakulteta političkih nauka, Odsjek za politologiju, smjer Upravljanje državom.\nObavljam funkciju vijećnika u Općinskom vijeću Stari Grad Sarajevo, na koju sam izabran na Lokalnim izborima u oktobru 2024. godine, kao kandidat političke stranke Narod i Pravda.\nOdlukom Općinskog vijeća Stari Grad Sarajevo izabran sam za dopredsjedavajućeg Općinskog vijeća Stari Grad Sarajevo.",
    "Funkcija dopredsjedavajućeg Općinskog vijeća nije samo formalna odgovornost. Ona podrazumijeva aktivno učešće u organizaciji i usmjeravanju rada Vijeća, uključujući i kreiranje dnevnog reda. Moj cilj je da potrebe građana, njihovi prijedlozi i problemi iz svakodnevnog života budu prepoznati i zastupljeni u radu Općinskog vijeća, a posebno da svaki opravdan zahtjev iz naše mahale dobije priliku da postane konkretna inicijativa i rješenje.",
    "Općinsko vijeće Stari Grad Sarajevo broji 31 vijećnika i donosi odluke koje direktno utiču na svakodnevni život građana.",
    "Stari Grad je površinom najveća općina u gradskom području Sarajeva. Prostire se na 49,69 km² i obuhvata 16 mjesnih zajednica, od Baščaršije do Mošćanice.",
  ],
portrait: "/images/kerim-bio.jpg",
academicLinks: [
  {
    label:
      "Magistarski rad — Ideološke Atribucije i Ciljevi Libertarijanskog Anarhizma u Politici",
    href: "https://fpn.unsa.ba/b/wp-content/uploads/2023/09/IDEOLOSKE-ATRIBUCIJE-I-CILJEVI-LIBERTARIJANSKOG-ANARHIZMA-U-POLITICI-Smailbegovic-Kerim.pdf",
  },
  
],
};

/* ---------------------------------------------------------------- NOVOSTI */
/* Ten recent items, newest first. DRAFT selection — Kerim picks which stay.

   Sources (read 10.12.2026), every text a shortened version of the source,
   nothing added that the source does not say:
     - Kerim's own Instagram (@smailbegovic.kerim). Logged out, Instagram
       shows only his 12 latest posts; personal ones (birthday, Bajram,
       "Sarajevo ❤️", chess photo) are left out. Ćumurija is a collab post
       by Grad Sarajevo that appears on his profile.
     - starigrad.ba news that name him (4 items) — needed to reach ten,
       because the 12 visible posts hold only 6 work items.

   COVERS — PRAVILO: every cover must be sharp and never upscaled.
   scripts/check-news-images.mjs runs before every build and stops it if a
   cover fails. Use the full-size photo (Instagram post page / starigrad.ba
   gallery original), never the 640px grid thumbnail or og:image.
   `focus` = CSS object-position, so the person stays in the portrait crop.

   To add one: newest first, image into /public/images/novosti/. */

export type NewsItem = {
  id: string;
  date: string; // ISO yyyy-mm-dd
  tag: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  /** CSS object-position for the portrait crop; default "50% 40%". */
  focus?: string;
  href: string;
};

export const news: {
  eyebrow: string;
  heading: string;
  intro: string;
  items: NewsItem[];
} = {
  eyebrow: "Novosti",
  heading: "Aktuelne aktivnosti",
  intro:
    "Pregled rada u Općinskom vijeću i aktivnosti u zajednici — sjednice, realizovane inicijative i projekti u Starom Gradu.",
  items: [
    {
      id: "godisnji-izvjestaj-2026",
      date: "2026-12-25",
      tag: "Izvještaj",
      title: "Godišnji izvještaj Općine Stari Grad za 2026. godinu",
      excerpt:
        "U Domu Oružanih snaga BiH održan je godišnji izvještaj Općine Stari Grad Sarajevo za 2026. godinu. Tokom godine realizovane su brojne aktivnosti i projekti proizašli iz vijećničkih inicijativa.",
      image: "/images/novosti/godisnji-izvjestaj-2026-hd.jpg",
      imageAlt: "Kerim Smailbegović na godišnjem izvještaju Općine Stari Grad Sarajevo",
      focus: "50% 40%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/DhRDYjKlLH7/",
    },
    {
      id: "cumurija",
      date: "2026-12-09",
      tag: "Infrastruktura",
      title: "Počela sanacija mosta Ćumurija",
      excerpt:
        "Ozvaničen je početak radova na sanaciji mosta Ćumurija. Grad Sarajevo izdvojio je 200.000 KM, na osnovu Sporazuma o sufinansiranju s Općinom Stari Grad.",
      image: "/images/novosti/cumurija-most-hd.jpg",
      imageAlt: "Most Ćumurija na Miljacki iz zraka, s gradilištem pod zaštitnim šatorom",
      focus: "50% 55%",
      href: "https://www.instagram.com/city_of_sarajevo/p/DguvEaJDQ2P/",
    },
    {
      id: "vrhbosna",
      date: "2026-12-04",
      tag: "Djeca i obrazovanje",
      title: "Završeno igralište OŠ „Vrhbosna“",
      excerpt:
        "Rekonstrukcija školskog igrališta završena je u saradnji s Gradom Sarajevom i federalnim ministarstvima. Početak radova obišli smo s gradonačelnikom početkom godine.",
      image: "/images/novosti/os-vrhbosna-hd.jpg",
      imageAlt: "Kerim Smailbegović i gradonačelnik Sarajeva na igralištu OŠ Vrhbosna",
      focus: "48% 40%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/Dgh-DDBoRi9/",
    },
    {
      id: "za-beglukom",
      date: "2026-11-27",
      tag: "Inicijativa realizovana",
      title: "Asfaltirana ulica Za Beglukom",
      excerpt:
        "Na zahtjev građana podnio sam inicijativu na 11. redovnoj sjednici. Dio ulice od broja 2 do broja 40 je asfaltiran — građani su dobili uređeniju i sigurniju ulicu.",
      image: "/images/novosti/za-beglukom-hd.jpg",
      imageAlt: "Kerim Smailbegović u obilasku asfaltirane ulice Za Beglukom",
      focus: "42% 45%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/DgPZKxOCn60/",
    },
    {
      id: "dan-drzavnosti",
      date: "2026-11-25",
      tag: "Dan državnosti",
      title: "Zastava BiH podignuta na Humu",
      excerpt:
        "Za Dan državnosti Bosne i Hercegovine, predsjedavajući Općinskog vijeća Seid Škaljić i dopredsjedavajući Kerim Smailbegović prisustvovali su podizanju zastave na brdu Hum.",
      image: "/images/novosti/dan-drzavnosti-hd.jpg",
      imageAlt: "Kerim Smailbegović na obilježavanju Dana državnosti BiH",
      focus: "62% 35%",
      href: "https://starigrad.ba/dan-drzavnosti-bih-delegacija-opcine-stari-grad-odala-pocast-na-spomen-obiljezjima-2/",
    },
    {
      id: "takse-kladionice",
      date: "2026-11-24",
      tag: "21. sjednica",
      title: "Veće komunalne takse za kladionice",
      excerpt:
        "Usvojene su izmjene Odluke o visini komunalnih taksi: godišnje takse za prostore s igrama na sreću rastu na 50.000 do 65.000 KM. Prihod ide u projekte za građane.",
      image: "/images/novosti/komunalne-takse-hd.jpg",
      imageAlt: "Kerim Smailbegović glasa „ZA“ na 21. redovnoj sjednici Općinskog vijeća",
      focus: "50% 45%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/DgIyrGhimrU/",
    },
    {
      id: "karpos-tutin",
      date: "2026-11-07",
      tag: "Saradnja",
      title: "Karpoš i Tutin: partnerstva Starog Grada",
      excerpt:
        "Načelnik Irfan Čengić i dopredsjedavajući Kerim Smailbegović prisustvovali su obilježavanju 50 godina Opštine Karpoš u Skoplju. Potpisan je i Sporazum o bratimljenju s Opštinom Tutin.",
      image: "/images/novosti/karpos-tutin-hd.jpg",
      imageAlt: "Svečana akademija povodom 50 godina Opštine Karpoš u Skoplju",
      focus: "45% 40%",
      href: "https://starigrad.ba/podrska-projektu-za-tutin-i-obiljezeno-50-godina-opstine-karpos/",
    },
    {
      id: "komunalno-preduzece",
      date: "2026-10-27",
      tag: "Komunalni red",
      title: "Modernizacija komunalnog preduzeća",
      excerpt:
        "Neke od mojih inicijativa doprinijele su modernizaciji općinskog komunalnog preduzeća. Ulaganje u opremu, vozila i uslove rada je ulaganje u čist Stari Grad.",
      image: "/images/novosti/komunalno-preduzece-hd.jpg",
      imageAlt: "Pranje javnih površina kod Sebilja na Baščaršiji",
      focus: "55% 50%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/DfAp7J5CkKP/",
    },
    {
      id: "djeca-sarajeva",
      date: "2026-10-23",
      tag: "Djeca i obrazovanje",
      title: "81 godina JU „Djeca Sarajeva“",
      excerpt:
        "U ime Općine Stari Grad, svečanom obilježavanju 81. godišnjice ustanove koja decenijama brine o odgoju i obrazovanju najmlađih prisustvovao je Kerim Smailbegović.",
      image: "/images/novosti/djeca-sarajeva-hd.jpg",
      imageAlt: "Kerim Smailbegović na svečanosti 81. godišnjice JU Djeca Sarajeva",
      focus: "38% 35%",
      href: "https://starigrad.ba/obiljezena-81-godisnjica-ju-djeca-sarajeva/",
    },
    {
      id: "mentalno-zdravlje",
      date: "2026-10-08",
      tag: "Zajednica",
      title: "Zahvalnica Općini za podršku",
      excerpt:
        "Na svečanom prijemu povodom Dana mentalnog zdravlja u Brusa Bezistanu, Kerim Smailbegović je u ime Općine primio zahvalnicu Udruženja Menssana za podršku i saradnju.",
      image: "/images/novosti/mentalno-zdravlje-hd.jpg",
      imageAlt: "Kerim Smailbegović prima zahvalnicu Udruženja Menssana",
      focus: "24% 45%",
      href: "https://starigrad.ba/svecani-prijem-povodom-dana-mentalnog-zdravlja/",
    },
    {
      id: "skup-nip",
      date: "2026-04-22",
      tag: "Narod i Pravda",
      title: "Rezultati i pravci djelovanja",
      excerpt:
        "U prepunoj sali Općinskog vijeća održan je skup Narod i Pravda Stari Grad, na kojem su predstavljeni rezultati rada i pravci daljeg djelovanja.",
      image: "/images/novosti/skup-nip-hd.jpg",
      imageAlt: "Kerim Smailbegović za govornicom na skupu Narod i Pravda Stari Grad",
      focus: "58% 35%",
      href: "https://www.instagram.com/smailbegovic.kerim/p/DXcnlbljjbI/",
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

/* --------------------------------------------------------------- KOLUMNE */
/* COL — autorski tekstovi. Svaka kolumna dobija vlastitu stranicu
   /kolumne/[slug] (COL.READ); na naslovnoj stoji u liniji vremena uz zastavu
   (ANIM.FLAG). Zastava je stalna — nova kolumna NE traži novu sliku.

   Kako dodati kolumnu: novi objekat u `columns.items` (redoslijed nije
   bitan, sortira se po datumu, najnovija prva). `slug` = dio URL-a, samo
   mala slova, brojke i crtice, bez dijakritika. `body` = pasusi redom, tekst
   tačno kako ga je autor poslao. Potpis se ne piše u `body`, stranica ga
   ispisuje sama iz `profile.fullName`.

   `date` = datum objave na stranici (ISO). */

export type ColumnItem = {
  id: string;
  slug: string;
  date: string; // ISO yyyy-mm-dd
  title: string;
  body: string[];
};

export const columns: {
  eyebrow: string;
  heading: string;
  intro: string;
  empty: string;
  flagLabel: string;
  readLabel: string;
  back: string;
  articleEyebrow: string;
  prev: string;
  next: string;
  navLabel: string;
  items: ColumnItem[];
} = {
  eyebrow: "Kolumne",
  heading:
    "Moji autorski tekstovi, promišljanja o politici, odgovornom upravljanju i društvenoj zajednici.",
  intro: "",
  empty: "Prva kolumna uskoro.",
  flagLabel: "Zastava Bosne i Hercegovine na vjetru",
  readLabel: "Pročitaj kolumnu",
  back: "Sve kolumne",
  articleEyebrow: "Kolumna",
  prev: "Starija kolumna",
  next: "Novija kolumna",
  navLabel: "Druge kolumne",
  items: [
    {
      id: "politicka-zrelost",
      slug: "bosnjaci-i-politicka-zrelost",
      date: "2026-12-18",
      title: "Bošnjaci i politička zrelost: Imamo li politički kompas?",
      body: [
        "Brojni politički događaji nakon održanih izbora potakli su me da napišem ovaj tekst. Ne toliko zbog rezultata političkih stranaka, promjena odnosa snaga ili međusobnih političkih obračuna, koliko zbog reakcija jednog dijela javnosti na te događaje. Reakcija koje otvaraju mnogo ozbiljnije pitanje od toga ko će obnašati vlast, a ko otići u opoziciju. Pitanje političke pismenosti, kolektivne odgovornosti i kriterija na osnovu kojih biramo ljude kojima povjeravamo upravljanje našom državom.",
        "Budimo iskreni. \"Trojka\" je u prethodnom mandatu propustila brojne prilike. Posebno kada je riječ o jednostavnim, svakodnevnim pitanjima u Kantonu Sarajevo, gdje su građani s pravom očekivali više. Nije bilo pravovremenih reakcija u oblastima kao što je komunalna privreda, bilo je pogrešnih procjena, političkih kompromisa i odluka koje zaslužuju ozbiljnu kritiku. Niko ne treba biti zaštićen od političke odgovornosti, pa ni oni koji se predstavljaju kao alternativa ranijim politikama. Ali, ostalo je dosta mjerljivih rezultata i realizovanih projekata koji se ne mogu ignorisati. Ali, o tome je već dosta ispričano.",
        "Međutim, kritika jedne vlasti ne znači automatski podršku svakoj alternativi. Upravo tu dolazimo do suštine problema.",
        "Kako je moguće da dio bošnjačkog naroda i probosanski orijentiranih građana s oduševljenjem dočekuje i podržava ljude s pravosnažnim krivičnim presudama, ljude čija bi prošlost u svakom ozbiljnom demokratskom društvu predstavljala ozbiljnu prepreku za obavljanje najodgovornijih javnih funkcija? Kako je moguće da se osuđeni pojedinci slave, veličaju i prizivaju na najviše pozicije u političkom sistemu, kao da je njihova politička prošlost nevažna, a odgovornost prema javnosti potpuno nebitna?",
        "Od kada je politički poraz jedne grupacije stranaka postao razlog da zanemarimo elementarne principe odgovornosti, integriteta i dostojanstva javne funkcije?",
        "Da li smo zaista došli do toga da nam više nije važno ko nas predstavlja, kakvu prošlost ima, kakve vrijednosti zastupa i kakav primjer ostavlja generacijama koje dolaze? Je li dovoljno da neko glasno, populistički govori o \"nacionalnim interesima\", da bi mu se unaprijed oprostilo sve ostalo?",
        "Posebno zabrinjava činjenica da se politička podrška sve češće zasniva na emocijama, inatu, strahu i pripadnosti, a sve manje na rezultatima, kompetencijama i odgovornosti. Politički protivnik postaje neprijatelj, a politički saveznik neko čije se greške ne propituju. Tako se gubi mogućnost racionalnog političkog izbora, a javni prostor pretvara u arenu u kojoj je važnije pobijediti protivnika nego izabrati najboljeg predstavnika.",
        "Ovdje se nameće i jedno mnogo teže pitanje: jesu li stoljeća političkog potčinjavanja, diskriminacije, negiranja nacionalnog identiteta i borbe za vlastiti politički subjektivitet ostavila posljedice i na našu sposobnost političkog rasuđivanja?",
        "Ne mislim da se historijsko iskustvo jednog naroda može svesti na političku nepromišljenost. Naprotiv, Bošnjaci su kroz historiju pokazali izuzetnu sposobnost očuvanja identiteta, zajednice i svijesti o pripadnosti. Ali upravo zbog tog iskustva moramo se zapitati jesmo li u političkom smislu ponekad ostali zarobljeni u obrascu odbrane, straha i traženja zaštitnika, umjesto da konačno razvijemo samopouzdanje naroda koji zna šta želi i kakve predstavnike zaslužuje.",
        "\"Populističke galamdžije\" ne bi smjeli biti zamjena za politički razum. Ljubav prema domovini ne znači bezuslovnu podršku onima koji se na nju pozivaju. Naprotiv, što više volimo ovu zemlju, to bi naši kriteriji prema onima koji je predstavljaju morali biti strožiji.",
        "Bošnjacima ne trebaju političke mesije. Ne trebaju nam nedodirljivi lideri, niti ljudi kojima se unaprijed opraštaju neuspjesi zato što se predstavljaju kao zaštitnici nacionalnih interesa. Trebaju nam odgovorni, obrazovani, moralni i sposobni ljudi. Ljudi koji razumiju državu, njene institucije, ekonomiju, obrazovanje, sigurnost i međunarodne odnose. Ljudi koji znaju da patriotizam nije politički slogan, nego svakodnevna odgovornost i ozbiljan strateški pristup.",
        "Isto tako, moramo prestati poistovjećivati kritiku političkih predstavnika s napadom na narod ili državu. To je jedna od najopasnijih manipulacija u našem političkom prostoru. Nijedna stranka, nijedan lider i nijedna politička organizacija nemaju monopol nad patriotizmom. Niko nema pravo da sebe poistovjećuje s narodom, a kritiku vlastitog rada proglašava napadom na nacionalne interese.",
        "Politička zrelost jednog naroda ne mjeri se samo njegovom sposobnošću da prepozna vanjske prijetnje i odbrani svoju državu. Mjeri se i sposobnošću da unutar vlastitih redova prepozna loše politike, odbaci kompromitirane pojedince i izabere one koji mogu ponuditi bolju perspektivu.",
        "Možda je upravo to naš najveći politički izazov. Ne nedostatak političkih stranaka, ne nedostatak lidera, pa čak ni nedostatak političkih prilika. Već nedostatak jasnih kriterija na osnovu kojih ćemo odlučivati kome povjeravamo svoju budućnost.",
        "Bošnjaci ne smiju pristati na to da im politički izbor bude sveden na izbor između manje ili više loših opcija. Imamo pravo zahtijevati najbolje. Imamo pravo tražiti odgovornost, integritet, znanje i rezultate. I imamo obavezu da takve kriterije primjenjujemo bez obzira na to kojoj političkoj opciji neko pripada.",
        "Jer narod koji ne postavlja standarde svojim političkim predstavnicima vremenom počinje prihvatati njihove standarde kao vlastite.",
        "A to je mnogo opasnije od svakog vanjskog neprijatelja. To je autodestrukcija države.",
      ],
    },
  ],
};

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
    "Vijećnička inicijativa je jedan od načina da se problemi s kojima se građani svakodnevno susreću pretvore u konkretne prijedloge za njihovo rješavanje. Bilo da se radi o oštećenoj ulici, neuređenoj javnoj površini ili problemima s komunalnim uslugama, važno je da se svaki opravdan zahtjev građana čuje i pokrene kroz rad Općinskog vijeća. Upravo tako svakodnevni problemi mogu postati konkretne promjene u našim naseljima.",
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
    "Imate problem u svojoj ulici, zgradi ili mjesnoj zajednici? Obratite mi se i podijelite svoj prijedlog. Zajedno ga možemo uputiti nadležnim općinskim službama i pokrenuti aktivnosti na njegovom rješavanju.",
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
      handle: "Instagram",
      url: "https://www.instagram.com/smailbegovic.kerim/",
    },
    {
      network: "facebook" as const,
      label: "Facebook",
      handle: "",
      url: "https://www.facebook.com/share/1DgQPoXvrR/",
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
  url: "https://www.smailbegovic.ba",
  locale: "bs_BA",
};
