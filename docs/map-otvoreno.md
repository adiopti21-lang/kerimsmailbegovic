# 8 · Otvoreno

> **Status odluka koje čekaju odgovor vodi se samo u [../OPEN.md](../OPEN.md).** Ovdje ostaju činjenice i zamke.
>
> Dio `CLAUDE.md` (bivša sekcija 8), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

- **NiP logo** je zvanični (`LOGONOVNIP.svg` sa narodipravda.ba), navy recoloran
  u bijelo za tamnu podlogu. Ako stranka ima verziju za tamne podloge, zamijeni
  `public/images/nip-logo-dark.svg`.
- **Kanton (meni I intro zadnja strana):** zlatni prsten → bijelo; **zvijezde
  su ostavljene** (heraldički elementi), potvrđeno "kao u HDR.MENU". `RING`
  konstanta u `build-grb-ks.mjs` ako se ikad vraća zlato.
- **FTR.LINE** pomak 1,75 cm je samo na telefonu (slika je bila telefon) —
  web po potrebi.
- `profile.roleShort` je obrisan; `HERO.POR` koristi `profile.role` (puni naziv).
  Postaviti kraći oblik ako je predugačak.
- Chat launcher na telefonu nakratko prekrije `HERO.MDT` traku dok prolazi —
  kao i svaki drugi sadržaj; `top-only` stop drži ga samo na vrhu stranice.
- **`NEWS`:** 10 vijesti je **prijedlog** — Kerim bira. Logged-out IG pokazuje samo 12 zadnjih objava (6 radnih), pa su 4 dopunjene vijestima sa starigrad.ba gdje je imenovan. Pune slike: `node scripts/scrape-ig-post.mjs <url>` (jedna objava po procesu — batch verzija je dvaput visila). Imena fajlova nose `-hd` jer su stari mutni fajlovi imali ista imena, a Next/Vercel keš slika je po URL-u. "Novosti" nije u `HDR.NAV` (nije traženo).
- Facebook URL nedostaje — `contact.social[1].url`
- `robots: noindex` je aktivan
- `CHAT` nema Slack/Telegram relay
- Rate limiti (5/min · 10/dan po IP iz `x-real-ip` / `x-vercel-forwarded-for`) dijele se preko Upstash-a (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`), uz rezervu u memoriji kad nije podešen; `API` provjerava Origin (ugrađeno: `.ba`, `www.ba`, **`kerimsmailbegovic.vercel.app`**, vlastiti `VERCEL_URL`/`VERCEL_BRANCH_URL` svakog deploymenta; dodatno `ALLOWED_ORIGINS`; localhost samo van produkcije), `application/json` (415) i 16 KB (413). **Zamka:** bez vercel.app u listi chat je na živom sajtu vraćao 403 na svaku poruku
- `initiatives.items` je prazan
- **`COL`:** datum prve kolumne je **18. 12. 2026 = dan objave na stranici** (u tekstu ga nije bilo) — promijeni `date` ako je objavljena ranije drugdje. Tekst je unesen doslovno, uključujući "rezutata" (2. pasus) — ispravka je autorova odluka. OG slika kolumne je opšta `og-image.jpg`; posebna kartica po kolumni (naslov + zastava) je moguća kad zatreba.
- **`INI.FORM`:** ključ dolazi iz `NEXT_PUBLIC_WEB3FORMS_KEY` (`NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE` ima prednost i dodaje "[TEST]" u naslov); bez ključa forma piše "nije dostupno" i slanje je onemogućeno. Stvarni ključevi u Vercelu su na vlasniku (`docs/SETUP-FORM-CHAT.md`); sada TEST ključ kao `_OVERRIDE` u Vercel Production + Preview i u `.env.local`. GDPR je pravi checkbox (Da/Ne), slanje blokirano u JS-u dok nije označen; spam: hCaptcha + honeypot (captcha se mora uključiti i u Web3Forms dashboardu). Prilozi su isključeni (`ATTACHMENTS_ENABLED = false`) jer su Web3Forms **Pro** funkcija. Tekst o obradi podataka (`initiativeForm.privacyNotice`) i rok čuvanja od 12 mjeseci su **nacrt** — traže Kerimovo odobrenje. Kategorije su predložene, ne preuzete iz zvanične liste (Općina je ne objavljuje). Web3Forms besplatni plan nema vlastiti HTML šablon: "šablon" e-maila je fiksni redoslijed polja s bosanskim nazivima.
- Prava na `HERO.BG` fotografiju i na upotrebu grbova nisu potvrđena
- **Test na telefonu (18. 12. 2026):** Google Pixel, Chrome — stranica otvorena preko ngrok URL-a (tunel na :3002) i Faruk je potvrdio "dobro". Pravilo: mobilni popravak ne ide na prod bez ovakve provjere na pravom telefonu (`/ngrok KeraPolit`).
