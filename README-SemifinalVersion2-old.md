# SemifinalVersion2 — pregled promjena

Branch: `Novosti-Tekstovi-IntroDive-SemifinalVersion2`
Baza: `c791aec` + spojen sigurnosni paket (PR #2) sa `Motion-Chat-Forma-V2-SemifinalVersion`.
Ide nazad u `Motion-Chat-Forma-V2-SemifinalVersion` kroz Pull Request.

---

## Dio 1 — Tehnički pregled

### 1. Nova sekcija Novosti (`components/News.tsx`, `content/site.ts` → `news`)
- "Aktuelne aktivnosti": 3D kotač od deset vijesti, od najnovije. Srednja kartica naprijed, bočne zakrenute i zatamnjene; sam se pomjera zdesna nalijevo, staje na hover/dodir, može se povući prstom ili mišem. Svaka kartica: slika, datum, oznaka, naslov, kratki tekst, link na izvor.
- Izvori: Kerimov Instagram (`@smailbegovic.kerim`) i vijesti sa starigrad.ba u kojima se spominje. Svaki tekst je skraćena verzija izvora. Izbor je NACRT — Kerim bira šta ostaje.
- Slike u `public/images/novosti/*-hd.jpg` (pune rezolucije, ~2.2 MB ukupno). `focus` polje = CSS `object-position` za portretni isječak.
- Sekcija stoji između Biografije i Prioriteta (`app/page.tsx`).

### 2. Provjera slika prije builda (`scripts/check-news-images.mjs`, `package.json`)
- `prebuild` skripta zaustavlja build ako je neka naslovna slika Novosti mutna ili uvećana iz manje rezolucije.

### 3. Hero — četvrta brza kartica (`components/Hero.tsx`, `content/site.ts`)
- Kartica "Novosti" (`#novosti`) dodana uz Prioritete, Inicijative i Zvanične izvore.
- `md` = 4 kolone sa zbijenim razmacima, puni razmak od `xl`.

### 4. Tekstovi (`content/site.ts`, `components/Priorities.tsx`)
- Novi tekstovi: tagline, podnaslov u heroju, biografija (četiri pasusa), uvod u Inicijative, uvod u Kontakt.
- Prioriteti: naslov "Četiri stvari koje mjerim:", uvodni pasus uklonjen, dodana linija razdvajanja.

### 5. Intro — spuštanje iz orbite (`components/intro/SatelliteDive.tsx`, `IntroScene.tsx`)
- DOM slojevi zamijenjeni jednim full-screen fragment shaderom: Zemlja kao kugla, atmosfera, prolaz kroz tri sloja oblaka, spuštanje na Vijećnicu.
- Satelitski snimci se koriste kao clipmap (svaki nivo 4x finiji, centriran na Vijećnicu).
- Ispravljena dva bug-a sa telefona: crne pločice dok se slojevi rasterizuju i "razbijeno staklo" u oblacima (šum sada dolazi iz teksture, ne iz aritmetičkog hash-a).
- Zadnji kadar je isti kao prije, pa prelaz na hero fotografiju ostaje netaknut.
- `IntroScene` gasi render grba (`frameloop="never"`) od početka spuštanja — oslobađa GPU za shader.

### 6. Spojen sigurnosni paket (PR #2) + popravke da forma i chat ne puknu
- Iz paketa: CSP i sigurnosni headeri, chat API provjere (Origin, JSON, 16 KB, rate limit), hCaptcha + honeypot na formi, ključ forme iz env-a, test suite.
- **Konflikt** samo u `InicijativaForm.tsx`: ostala je verzija iz paketa. Testni ključ više nije u kodu, nego u env-u. Vrijednost je ista kao na Vercelu (Production + Preview: `NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE`), pa forma šalje na isto mjesto kao prije.
- **Popravka chata (`lib/chat/guards.ts`):** chat je primao poruke samo sa `kerimsmailbegovic.ba`, localhosta i ručnog spiska `ALLOWED_ORIGINS` (postavljen samo za Preview). Na **kerimsmailbegovic.vercel.app** bi svaka poruka dobila 403, a isto i na svakom novom preview linku. Sada su dozvoljeni još `https://kerimsmailbegovic.vercel.app` i vlastite adrese svakog deploymenta (`VERCEL_URL`, `VERCEL_BRANCH_URL`, `VERCEL_PROJECT_PRODUCTION_URL` — postavlja ih Vercel, ne korisnik). Tuđe adrese se i dalje odbijaju; 3 nova testa u `u2-chat-guards.test.ts`.
- **Lokalno:** `.env.local` (gitignored) dobio je isti testni ključ forme. Chat lokalno bez Telegram ključa piše u `.messages/inbox.jsonl`, ne puca.
- **Testovi na Windowsu:** e2e je pokretao `node_modules/.bin/next` i `npm` bez shella (radi samo na Linux/Mac). Sada ide preko `node node_modules/next/dist/bin/next` i `shell` na Windowsu. Test buildovi prazne i `..._KEY_OVERRIDE`, da im `.env.local` ne podmetne ključ.
- **W6.03** je provjeravao da se u `site.ts` od `c791aec` mijenjao samo intro red. Novi tekstovi su namjerni, pa sada čuva samo GDPR tekstove (`privacyNotice`, `consentLabel`), koji su netaknuti.
- Provjereno: `tsc` čist · `npm run test:unit` 238 prošlo / 1 preskočen · Playwright 43 prošlo / 3 preskočena (pravo slanje maila i Telegrama) · `check-repo-hygiene` ok · `npm audit` bez high/critical · prebuild provjera slika Novosti ok.

### 7. Pomoćne skripte (`scripts/`)
- `scrape-ig*.mjs` — preuzimanje objava i slika sa Instagrama za Novosti.
- `shot-news*.mjs`, `shot-dive-gl.mjs` — screenshotovi za provjeru Novosti i intro animacije.
- `test-initiative-form.mjs` — provjera forme.

---

## Dio 2 — Za netehničkog čitaoca

- Sajt ima novu sekciju **Novosti** sa deset Kerimovih skorašnjih aktivnosti (most Ćumurija, igralište OŠ Vrhbosna, ulica Za Beglukom, Dan državnosti…). Svaka vijest vodi na originalnu objavu.
- Tekstovi o Kerimu, Općinskom vijeću i inicijativama su prepisani — topliji, jasniji i tačniji.
- Uvodna animacija (spuštanje iz svemira na Vijećnicu) je napravljena iznova: ima oblake, atmosferu i radi isto na telefonu kao na računaru.
- Sajt je dobio zaštitu: forma ima "nisam robot" provjeru, chat odbija sumnjive i prevelike zahtjeve, a browser dobija stroža sigurnosna pravila.
- Forma i dalje šalje na testnu adresu (sa "[TEST]" u naslovu). Prije puštanja u javnost treba je prebaciti na Kerimov e-mail.

## Otvoreno
- Kerim treba potvrditi izbor deset vijesti.
- Produkcijski Web3Forms ključ (Kerimov e-mail) → Vercel `NEXT_PUBLIC_WEB3FORMS_KEY`, obrisati `_OVERRIDE`; captcha uključiti i u Web3Forms dashboardu.
- Upstash env za dijeljene rate limite (bez njih chat radi, limiti su po instanci).
- Pravi submit forme (captcha) provjerava se rukom na preview-u.
