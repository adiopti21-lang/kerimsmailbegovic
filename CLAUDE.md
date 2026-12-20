# kerimsmailbegovic.ba — radna mapa

Ovaj fajl se učitava automatski na početku svake sesije. U njemu su
**skraćenice** za svaki dio stranice i svaku animaciju: umjesto "ono gore
lijevo pored grba" dovoljno je `HERO.EYE`, i ide se pravo na mjesto.

---

## Kako se piše zahtjev

**`ŠIFRA` + šta treba.** Jedna po redu.

```
HERO.MDT   povećaj 2px, pomjeri 5px lijevo
ANIM.GRB   uspori na 10s i smanji nagib
INTRO.CREST   smanji 15%
FTR.CON    dodaj Viber ispod telefona
```

Tri stvari koje pomažu da ne promašim iz prve:

- **Mjere:** `px`, `cm`, `%` ili "malo / duplo / upola". Sve troje je u redu,
  ali "malo" znači da biram ja.
- **Smjer, ne cilj**, kad se ne slažu. Ako napišeš "približi na 3 cm" a
  trenutno je 1,4 cm, ja idem po glagolu (*približi*) i javim brojku.
- **Bez šifre** je isto u redu — opiši normalno, pa dopunim mapu.

Ako nešto ne postoji ili je kontradiktorno, ja **izmjerim pa javim brojku**
umjesto da nagađam. Skripte za mjerenje su u [docs/map-provjere.md](docs/map-provjere.md).

---

# Indeks · gdje je koja šifra

Detalji su u `docs/` i čitaju se **tek kad zatreba** — idi pravo na fajl iz tabele,
ne čitaj sve. Šifra koja se ne nađe: `grep` po šifri u `docs/`.

| šifre | fajl |
|---|---|
| `HDR` `HERO` `MARQ` `STAT` `BIO` `NEWS` `PRI` `COL` `COL.READ` `INI` `SRC` `CTA` `CTA.JRN` `INI.FORM` `HVALA` `FTR` | [docs/map-sektori.md](docs/map-sektori.md) |
| `INTRO.*` (CREST, NAME, TIERS, SPACE, CHARGE, BANG, LAND, GATE, FIT) | [docs/map-intro.md](docs/map-intro.md) |
| `ANIM.*` + `NEWS.IMG` (pravilo naslovnica) + zamke animacija | [docs/map-animacije.md](docs/map-animacije.md) |
| provjere, skripte za mjerenje (`check-*.mjs`, `measure-*.mjs`) | [docs/map-provjere.md](docs/map-provjere.md) |
| naučeno iz zahtjeva (cijela tabela po krugovima) | [docs/map-brze.md](docs/map-brze.md) |
| **odluke koje čekaju odgovor** (jedino mjesto; na početku sesije provjeri, ažuriraj umjesto dupliranja, riješeno sačuvaj s ishodom) | [OPEN.md](OPEN.md) |
| činjenice i zamke (NiP logo, `NEWS`, `COL`, `INI.FORM`, rate limiti) | [docs/map-otvoreno.md](docs/map-otvoreno.md) |
| `TXT` `EMB` `THEME` `CHAT` `API` | ispod (4 · Globalno) |
| komande, deploy | ispod (6 · Komande) |

---

# 4 · Globalno

| šifra | šta | fajl |
|---|---|---|
| `TXT` | **sav tekst stranice** | [content/site.ts](content/site.ts) |
| `EMB` | zvanični linkovi tri tijela (NiP, Kanton, Općina) | `emblems` u site.ts — Kanton ide na `vlada.ks.gov.ba` jer goli `ks.gov.ba` vraća 400 skriptama |
| `THEME` | boje, tipografija, tokeni | [globals.css](app/globals.css) |
| `CHAT` | widget "Pitajte Kerima" — **brzi put** (jedan mod; formalna inicijativa ide kroz `INI.FORM`) | [ChatWidget.tsx](components/ChatWidget.tsx) |
| `API` | primanje poruka + rate limiti | [api/chat/route.ts](app/api/chat/route.ts) |

**Pravilo za sadržaj:** sve vidljivo kao tekst živi u `content/site.ts`. Ništa
činjenično bez izvora.

---

# 6 · Komande

```
npm run dev                                            # dev na 3002
npm run build; if ($?) { npx --no-install vercel --prod --yes --scope ad-ss }
```

`--scope ad-ss` je **obavezan**. **Nikad `npm run build` dok `npm run dev`
radi** — dijele `.next`. Popravak: ugasi dev, `Remove-Item .next -Recurse
-Force`, pa `npm run dev`.

Produkcija: <https://kerimsmailbegovic.vercel.app>

**Deploy pravilo (izmijenjeno 18. 12. 2026, prije: standing od 22. 8. 2026):**
kraj kruga ide kroz `/deploy`. Lokalni URL (`http://localhost:3002`) se
osvježi sam, bez pitanja. **Vercel** pitam da/ne, i posebno **production**
da/ne (bez "da" na production ide samo preview). **GitHub** pitam da/ne, pa ima
li već repo (URL) ili kako da ga nazovem. Ime brancha nosi šta je mijenjano.
Ništa od toga ne pretpostavljam.

---

# Pravila koja važe svaki krug (sažetak; cijela tabela: [docs/map-brze.md](docs/map-brze.md))

- **Screenshot nazvan po šifri** (`HERO.QN.png`), ne `image.png 859x569` — šifra u nazivu = nula mapiranja.
- **Brojka umjesto pridjeva** (`px`, `cm`, `%`; 1 cm = 37,8 px) i **referenca na postojeću šifru** ("kao `HDR.MENU`") umjesto opisa.
- **Uz svaki zadatak "web" / "mobile" / "oboje"**. Slika telefona + samo "FTR" = radim samo mobile i javim.
- **Reci kad ručno mijenjaš fajl** (npr. `roleShort`); ja svaki krug prvo pokrećem `tsc`.
- **Geometrija: izmjeri PRIJE izmjene.** Kad se ista stvar vraća treći put, mijenjam pristup, ne brojke.
- **Izmjena u introu: navedi fazu** (`INTRO.CHARGE`) — idem `grep`-om na blok, ne čitam cijeli `IntroExperience.tsx` (14 KB).
- **Slike/render:** stranicu ne slikam sa GL flagovima; Playwright samo iz fajla (inline `node -e` pada na `$` u PowerShellu); u sharp-u prvo ispiši `info.channels`.
- **"Ne vidi se X na webu"** → reci browser i GPU (compositing bugovi se vide samo na pravom GPU-u).
- **Zvanične assete** (logo, grb) pošalji ili reci gdje su; linkovi iz `EMB` su već provjereni.
- **Zadaci u istom fajlu u istom zahtjevu** (`HDR.NAV` + `HDR.MENU`) = jedno čitanje, jedan typecheck.
