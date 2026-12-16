# SemifinalVersion2 — pregled promjena

Branch: `Novosti-Tekstovi-IntroDive-SemifinalVersion2`
Baza: `c791aec` (lokalni vrh brancha `Motion-Chat-Forma-V2-SemifinalVersion`).

> Napomena: na GitHubu je `Motion-Chat-Forma-V2-SemifinalVersion` u međuvremenu dobio
> sigurnosni paket (PR #2: CSP headeri, hCaptcha na formi, ključ forme iz env-a,
> test suite). Ta grana **nije** spojena ovdje — ovaj branch nosi samo izmjene
> sadržaja, Novosti i intro animacije.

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

### 6. Forma za inicijative (`components/InicijativaForm.tsx`)
- Upisan TEST Web3Forms ključ (forma `kerim-site-test`, stiže na adi.opti21@gmail.com). **Za produkciju:** nova forma na Kerimov e-mail i zamjena ključa.

### 7. Pomoćne skripte (`scripts/`)
- `scrape-ig*.mjs` — preuzimanje objava i slika sa Instagrama za Novosti.
- `shot-news*.mjs`, `shot-dive-gl.mjs` — screenshotovi za provjeru Novosti i intro animacije.
- `test-initiative-form.mjs` — provjera forme.

---

## Dio 2 — Za netehničkog čitaoca

- Sajt ima novu sekciju **Novosti** sa deset Kerimovih skorašnjih aktivnosti (most Ćumurija, igralište OŠ Vrhbosna, ulica Za Beglukom, Dan državnosti…). Svaka vijest vodi na originalnu objavu.
- Tekstovi o Kerimu, Općinskom vijeću i inicijativama su prepisani — topliji, jasniji i tačniji.
- Uvodna animacija (spuštanje iz svemira na Vijećnicu) je napravljena iznova: ima oblake, atmosferu i radi isto na telefonu kao na računaru.
- Forma za inicijative trenutno šalje na testnu adresu. Prije puštanja u javnost treba je prebaciti na Kerimov e-mail.

## Otvoreno
- Kerim treba potvrditi izbor deset vijesti.
- Produkcijski Web3Forms ključ.
- Spajanje sa sigurnosnim paketom sa GitHuba (PR #2).
