# V2-SemifinalVersion — pregled promjena

Branch: `Motion-Chat-Forma-V2-SemifinalVersion`
Baza: `b0b6854` ("V1: Apple-style motion system"), 32 fajla, +1401 / −381 linija.

Ovaj dokument ima dva dijela: prvi je tehnički, drugi je za čitaoca koji nije tehnički.

---

## Dio 1 — Tehnički pregled

### 1. Forma za inicijative (`components/InicijativaForm.tsx`)
- Dugme "Predložite inicijativu" u sekciji Kontakt otvara formu: vrsta podnosioca, kontakt, adresa, kategorija, lokacija, problem, prijedlog, opcionalno obrazloženje, GDPR saglasnost.
- Nema API rute. Forma šalje podatke direktno iz browsera na `api.web3forms.com`.
- Polja se slažu u fiksnom redoslijedu (taj redoslijed je ujedno i šablon e-maila). Referentni broj `INI-YYMMDD-XXXX` generiše se preko `crypto.getRandomValues`.
- Uspjeh vodi na `/hvala?ref=...`. Honeypot polje `botcheck` je vizuelno sakriveno; uz njega radi hCaptcha preko Web3Forms skripte (captcha se mora uključiti i u Web3Forms dashboardu, to radi vlasnik).
- Ključ forme dolazi iz `NEXT_PUBLIC_WEB3FORMS_KEY`; ako je postavljen `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE` (nije prazan), on ima prednost i naslov poruke dobija prefiks "[TEST]". Ako nijedan nije postavljen, forma piše "nije dostupno" i slanje je onemogućeno (`resolveFormKey` u `lib/inicijativa/payload.ts`).
- GDPR saglasnost je pravi checkbox (vrijednost Da/Ne); slanje je blokirano u JS-u dok nije označen.
- Prilozi su isključeni flagom `ATTACHMENTS_ENABLED = false`.

### 2. Stranica `/hvala` (`app/hvala/page.tsx`)
- Potvrda sa referentnim brojem, `mailto` link za slanje priloga (broj ide u naslov) i povratak na početnu.
- Ref iz query stringa se validira regexom `^INI-\d{6}-[A-Z2-9]{4}$` prije prikaza.

### 3. Sarajevo skyline — sekcija Stats (`components/SkyStill.tsx`, `components/Stats.tsx`, `app/globals.css`)
- Sekcija Stats je sada silueta Sarajeva sa refleksijom, sjajem i redom slova "SARAJEVO". Četiri brojčane kartice su uklonjene.
- Animacija je čisto CSS (`.sk-*` klase).
- **Ispravljeno (naknadno):** `SkyStill` je sada uvezen i renderovan u `Stats.tsx`. Dok se skrola, refleksija je prigušena a sjaj jači; kad skrol stane (`scrollend`), refleksija se smiri i postane jasnija.
- **Boja:** plavo-siva, siva dominira. Slika se u CSS-u prevodi kroz filter (tokeni `--sk-tone`, `--sk-ink`, `--sk-line`...), po jedan skup za svijetlu i tamnu temu. Natpis "SARAJEVO" prati istu paletu.
- **Ulazna animacija:** kreće tek kad je ~35% sekcije u ekranu (IntersectionObserver u `SkyStill`, atributi `data-armed` / `data-inview`), jednom. Redoslijed (~2.4 s): horizont se crta od sredine → grad izranja iz horizonta (clip + blur) → odraz se razlije po vodi → linije se crtaju → slova jedno po jedno → prvi prolaz sjaja. Poslije toga tihe petlje (sjaj, disanje, val kroz slova) i blagi paralaks (±10 px).
- **Bez JS-a** scena je odmah vidljiva (nema `data-armed`). Pod `prefers-reduced-motion` sve je odmah vidljivo i mirno.

### 4. Chatbot (`components/ChatWidget.tsx`, `app/api/chat/route.ts`, `CHATBOT.md`)
- "Pitajte Kerima" je sada samo brzi kanal. Link "Otvorite formular" zatvara chat i otvara formu.
- Uklonjeni su mod `initiative`, ograničenje 1 poruka mjesečno, i minimum od 40 znakova.
- Ostaju limiti: 5 poruka u minuti i 10 u 24 sata.
- ChatWidget šalje događaj `open-initiative-form`, koji Contact.tsx sluša.
- Zaštita API-ja: dozvoljeni su samo zahtjevi sa dozvoljenog Origin-a (lista + `ALLOWED_ORIGINS`), samo `application/json` (inače 415), tijelo najviše 16 KB (inače 413). Limit 5/min · 10/dan po IP adresi (iz `x-real-ip` / `x-vercel-forwarded-for`) dijeli se preko Upstash-a (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`), uz rezervu u memoriji kad Upstash nije podešen. U logove ide samo `err.message`.
- Sigurnosna zaglavlja (`lib/security-headers.mjs`): CSP, X-Frame-Options, HSTS (samo produkcija), nosniff, Referrer-Policy, Permissions-Policy. Optimizator slika nema wildcard udaljeni host. `next` 15.5.29, `npm audit` 0.
- Podešavanje ključeva: `docs/SETUP-FORM-CHAT.md`.

### 5. Sadržaj (`content/site.ts`)
- Uklonjeno: reference na političku stranku, Kanton amblem, četiri statistike, blok `chatbot.initiative`.
- Dodato: `initiativeForm` (kategorije, tekst saglasnosti, GDPR obavijest označena kao NACRT), `biography.academicLinks`, `contact.chatNote`.
- Link na registar sada pokazuje na `/spisak-inicijativa.pdf`.

### 6. Javni dokumenti (`public/`)
- `spisak-inicijativa.pdf` (142 KB): registar inicijativa, linkovan iz `registerUrl`.
- `Podnesene Inicijative.docx` (24 KB): nigdje nije referenciran, ali je javno dostupan na `/Podnesene%20Inicijative.docx`.
- `images/wmremove-transformed.webp`: nigdje nije referenciran, vjerovatno ostatak.

### 7. Skripte (`scripts/`)
Sve su samostalne Playwright skripte. Trebaju pokrenut dev server na `:3002` i imaju hardkodiranu putanju do Chrome-a.
- `diag-glint.mjs`, `diag-glint-pixels.mjs`, `shot-sky-glint.mjs`: dijagnostika i snimci sjaja na skyline-u.
- `diag-scrollend.mjs`, `verify-sky-still.mjs`: provjera `data-moving` i `scrollend` (zavise od nerenderovane `SkyStill` komponente).
- `shot-form.mjs`: end-to-end provjera forme (validacija, poruka o nekonfigurisanom ključu, chat link, `/hvala` sa dobrim i lošim refom).
- `test-limits.mjs`: šalje prave zahtjeve na `/api/chat` i provjerava limite.

### 8. `CLAUDE.md`
- Ažurirana tabela sekcija (STAT je skyline, dodani INI.FORM i HVALA, ANIM.SKY, ANIM.MASK označen kao neaktivan).
- Lista poznatih problema za INI.FORM.

### 9. Intro — spuštanje kroz satelitske mape (`components/intro/SatelliteDive.tsx`)
- **Problem:** svi zoom nivoi su bili djelimično prozirni (odlazni 1→0.1, dolazni 0.25→1, zbir ≠ 1), pa se kroz njih vidjela neprozirna pozadina `#03070f` overlaya. Mali dolazni kvadrat je stajao preko velikog sa tvrdom ivicom ("naslagane karte"). Navy vinjeta na rubovima je to dodatno potamnila.
- **Rješenje, base + incoming:** nivo u kojem smo je uvijek opacity 1 i bez maske. Na skali ≥ 1 (128vmax) pokriva cijeli ekran, pa crno ne može da se vidi. Sljedeći nivo izrasta iz sredine preko njega sa mekom radijalnom maskom. Kad mu ivice izađu van ekrana (u ≈ 0.82), maska se otvori do pune, pa preuzimanje uloge base nema skoka. Treći nivo je montiran na opacity 0 samo radi dekodiranja JPEG-a unaprijed.
- **Oblačni veo:** oko sredine spuštanja (p 0.34 → 0.68, vrh na 0.5) dva sloja oblaka (`cloud-drift`, suprotni smjerovi) se zgusnu preko cijele scene, pa se razrijede. Rubni oblaci su ostali kao atmosfera.
- **Vinjeta:** navy na rubu smanjen sa 0.85 na 0.5.
- **Mjereno** (headless Chrome, 16:9 i telefon, udio skoro crnih piksela tokom spuštanja): staro do **62.5%** cijelog kadra pri kraju spuštanja, novo najviše **0.5%**.

---

### Testovi
- `npm test`: svi testovi (unit, component, integration, Playwright). Ništa pravo se ne šalje.
- `npm run test:real`: prave poruke (Telegram dev bot i testni inbox), samo uz `.env.int`. Zaštita u `tests/_guard/dev-only.ts` odbija produkciju. Detalji u `docs/SETUP-FORM-CHAT.md`.

## Poznati problemi i otvorena pitanja

| Stavka | Gdje | Status |
|---|---|---|
| ~~Web3Forms ključ je placeholder~~ | `InicijativaForm.tsx`, `lib/inicijativa/payload.ts` | **Riješeno u kodu** — ključ iz `NEXT_PUBLIC_WEB3FORMS_KEY` (`_OVERRIDE` ima prednost, prefiks "[TEST]"); bez ključa "nije dostupno" i slanje onemogućeno. **Otvoreno (vlasnik):** stvarni ključevi u Vercelu, vidi `docs/SETUP-FORM-CHAT.md` |
| ~~GDPR saglasnost nije stvarna (uvijek "Da")~~ | `InicijativaForm.tsx` | **Riješeno** — pravi checkbox (Da/Ne), slanje blokirano u JS-u dok nije označen |
| ~~`SkyStill` nije renderovan~~ | `components/Stats.tsx` | **Riješeno** — renderovan, provjereno (`data-moving` se pali i gasi) |
| Tekst "izabran ispred političke stranke Narod i Pravda" u biografiji | `content/site.ts` | **Namjerno ostaje** — odnosi se na izbor na poziciju, uklonjene su samo oznake |
| Viseći separatori u `introCaption` i `introTiers` (" · · ·") | `content/site.ts` | Provjeriti izgled |
| Intro se pokazuje na svakoj posjeti | intro | **Namjerno** (potvrdio vlasnik) |
| `Podnesene Inicijative.docx` i `spisak-inicijativa.pdf` javno dostupni | `public/` | **Otvoreno (vlasnik):** pregledati da ne sadrže lične podatke; docx nije nigdje linkovan, pa ga linkovati ili obrisati |
| Hardkodirane lokalne putanje i `localhost:3002` u skriptama | `scripts/` | Samo za lokalnu upotrebu |
| GDPR tekst je NACRT, 12-mjesečni rok čuvanja čeka odobrenje | `content/site.ts` | Čeka Kerimovo odobrenje |
| Spam zaštita: hCaptcha i honeypot u kodu | Web3Forms dashboard | **Otvoreno (vlasnik):** captcha se mora uključiti i u Web3Forms dashboardu |

---

## Dio 2 — Za nekoga ko nije tehnički

**Zamislite web stranicu kao kuću koju renoviramo.** Ova verzija je treća etapa: prva je bila osnovna gradnja, druga je dodala "pokretljivost" (elementi se lijepo pomjeraju kad skrolujete, kao kad vrata glatko klize), a ova donosi nove prostorije i novi namještaj.

- **Forma za inicijative je kao šalter u pošti.** Umjesto da građani pišu pismo na slobodnom papiru, popune pripremljeni obrazac sa pitanjima redom. Svaki obrazac dobije broj predmeta, kao kad predajete zahtjev i dobijete štambilj i protokol.
- **Stranica "hvala" je potvrda o prijemu.** Kad predate obrazac, dobijete papir sa brojem predmeta i uputom gdje da donesete dodatne dokumente. Kao šalterska potvrda koju čuvate.
- **Sarajevo silueta je zamjena za tablicu sa brojkama.** Umjesto četiri kartice sa statistikom, sada je tu panorama grada u plavo-sivim tonovima, kao grad u jutarnjoj magli, koja se lagano "odrazi" u vodi. Scena čeka dok do nje ne dođete, kao zavjesa u pozorištu koja se diže tek kad sjednete: prvo se pojavi linija horizonta, iz nje izranja grad, odraz se razlije po vodi, a natpis "SARAJEVO" se slaže slovo po slovo. Dok skrolujete, voda je malo nemirna, a kad stanete, smiri se, kao površina jezera kad prestane vjetar. Brojke su skinute jer su nosile informacije koje nisu uvijek bile aktuelne.
- **Chat je brzi šalter za pitanja, a formalni predlozi idu u pisarnicu.** Ako pitate nešto kratko, odgovara chat. Ako želite da podnesete formalni prijedlog, chat vas uputi na formular, kao kad vas službenik na informacijama uputi na pravi šalter.
- **Ograničenja (5 poruka u minuti, 10 u danu) su kao red na šalteru.** Sprječavaju da jedna osoba zauzme sve mjesto ili pošalje stotinu poruka odjednom.
- **Dokumenti u `public/` su police sa javnim spisima.** Registar inicijativa je dostupan svima koji ga traže, a jedan dokument je i dalje na polici bez oznake, što treba riješiti.
- **Uvodni "pad" kroz mape je kao zumiranje kroz prozor aviona.** Ranije je izgledalo kao da neko slaže fotografije jednu na drugu, a između njih se vidi crni sto. Sada je jedna fotografija uvijek cijela ispod, a sljedeća, oštrija, izrasta iz sredine kao kad se fokus izoštri. Na pola puta prođemo kroz oblak, kao avion kad se spušta, pa se ispod otvori grad.
- **Skripte u `scripts/` su kontrolne liste za inspekciju.** Prije nego što se nešto predstavi javnosti, neko ih pokrene da provjeri da li svaka prostorija stoji, da li su vrata na mjestu i da li šalter radi.

**Šta još nedostaje prije predstavljanja:** pravi ključevi u Vercelu (bez ključa forma piše "nije dostupno" i ne šalje ništa), potvrda Kerima za GDPR tekst i rok čuvanja, pregled javnih dokumenata zbog ličnih podataka, i čišćenje nekoliko ostataka iz stare verzije.

---

## Git napomena
- `b0b6854` (ranije na branchu `V1`) je predak ovog brancha. Ništa nije izgubljeno.
- Branch `V1` još postoji na GitHubu i lokalno, i nije obrisan.
