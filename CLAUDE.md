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
umjesto da nagađam. Skripte za mjerenje su u dijelu 5.

---

# 1 · Sektori (šta se vidi)

### `HDR` — fiksna traka · [Header.tsx](components/Header.tsx)

| šifra | šta je |
|---|---|
| `HDR.WM` | wordmark "Kerim Smailbegović" — lijeva ivica na 1cm od ruba ekrana; **ispod 360 px 16 px** (inače 19) i desna grupa `gap-2`, jer je na 320 px red bio 20 px širi od ekrana |
| `HDR.NAV` | centrirani meni u providnom panelu, bijela italik slova; **bez animacije**; `mt-[10px]` samo dok je preko hero fotografije, na skrol se centrira |
| `HDR.SW` | theme switch · [ThemeToggle.tsx](components/ThemeToggle.tsx) |
| `HDR.MOB` | hamburger (ispod `lg`) |
| `HDR.MENU` | mobilni meni: gore **zvanični NiP logo** (`nip-logo-dark.svg`, navy→bijelo, zlato njihovo; svjetlosni sweep) → linkovi (slova ulaze) → dole grb Kantona (**menu varijanta: zvanični oblik, zlatni prsten → bijelo, zvijezde ostaju**) + grb Općine, **statični**, 1,5 cm niže; sve tri su linkovi (`emblems`) |

z-index poredak: header `z-[80]` > meni `z-[70]` > chat `z-[60]`. Ne mijenjati
redoslijed — X za zatvaranje mora ostati iznad menija, meni iznad chata.

### `HERO` — prvi ekran · [Hero.tsx](components/Hero.tsx)

| šifra | šta je |
|---|---|
| `HERO.BG` | fotografija Sarajeva · [SarajevoBackdrop.tsx](components/SarajevoBackdrop.tsx) — **telefon: sloj `top-[6%] h-full`** (ne 114 %): greben ispod trake, a kraći sloj = manja fotografija = više grada vidljivo (vidi zamku dolje) |
| `HERO.STRIP` | cijela traka ispod headera |
| `HERO.GRB` | grb Općine (lebdi) |
| `HERO.EYE` | "OPĆINA STARI GRAD · SARAJEVO" bijelo italik + bakrena crtica |
| `HERO.MDT` | "MANDAT 2024–2028" — desktop: centriran na osu `HDR.SW`; **telefon: traka na dnu heroja** sa bakrenim crticama, isti odsjaj |
| `HERO.H1` | naslov "VAŠ GLAS U VIJEĆU" — telefon: sadržaj `pt-4 pb-12` (bilo `py-12`) da naslov stoji iznad grebena |
| `HERO.SUB` | paragraf ispod naslova |
| `HERO.POR` | portret + potpis · [PortraitFrame.tsx](components/PortraitFrame.tsx) |
| `HERO.QN` | **uklonjeno 18. 12. 2026** (traka Prioriteti · Inicijative · Zvanični izvori · Novosti; linkovi su u `HDR.NAV`/`HDR.MENU`, `hero.quickNav` obrisan). Hero je sada `min-h-[60svh]` + zbijeni razmaci, ~65 % ekrana na webu, ~80 % na telefonu |

### Sekcije redom · [app/page.tsx](app/page.tsx)

| šifra | sekcija | `id=` | fajl |
|---|---|---|---|
| `MARQ` | pokretna traka | — | [Marquee.tsx](components/Marquee.tsx) |
| `STAT` | digitalna silueta Sarajeva + refleksija (četiri broja uklonjena; `stats` u site.ts ostaje, nigdje se ne prikazuje) | — | [Stats.tsx](components/Stats.tsx) · `.sk-*` u `globals.css` |
| `BIO` | Biografija | `#biografija` | [Biography.tsx](components/Biography.tsx) |
| `NEWS` | Novosti — "Aktuelne aktivnosti", 3D kotač od 10 vijesti (6 s Kerimovog IG-a + 4 sa starigrad.ba); tamna, odmah poslije `BIO` pa `ANIM.DIM` i dalje pada na tamno; **naslovnice pod pravilom** `NEWS.IMG` | `#novosti` | [News.tsx](components/News.tsx) · sadržaj `news` u site.ts · slike `public/images/novosti/` |
| `PRI` | Prioriteti | `#prioriteti` | [Priorities.tsx](components/Priorities.tsx) |
| `COL` | Kolumne — **između `PRI` i `NEWS`**, tamna (`bg-surface-deep`, tanka linija na vrhu da se ne stopi s `PRI`); lijevo zastava BiH (`ANIM.FLAG`, `lg:sticky`), desno linija vremena: datum + naslov + izvod + "Pročitaj kolumnu · N min čitanja", najnovija prva; bakrena linija raste uz skrol; telefon: zastava gore, linija ispod; prazan niz = `columns.empty`. Sekcija ima `overflow-x-clip`, **ne** `overflow-hidden` (hidden lomi sticky). `HDR.NAV` "Kolumna" → `/#kolumne` | `#kolumne` | [Columns.tsx](components/Columns.tsx) · sadržaj `columns` u site.ts · pomoćne [lib/columns.ts](lib/columns.ts) |
| `COL.READ` | jedna kolumna na vlastitoj stranici: tamna traka (naslov, autor, datum, min čitanja; zastava: `lg+` velika desna kolona, **ispod `lg` mala `COL.READ.FLAG`** — `w-[min(56vw,220px)]` u redu sa autorom/datumom, desno; telefon: ispod reda, desno. Skrivena kopija nema veličinu pa nikad ne učita three.js) → tijelo `max-w-[65ch]`, tema light/dark → potpis → starija/novija → "Sve kolumne" (`/#kolumne`). `generateStaticParams` + `dynamicParams = false`; metadata + OG `article` + JSON-LD `OpinionNewsArticle`; OG slika = opšta `og-image.jpg`. **Odluka (18. 12. 2026): stranica, ne modal** — vlastiti link za dijeljenje, puna širina za čitanje, pravo "Nazad" | `/kolumne/[slug]` | [app/kolumne/[slug]/page.tsx](app/kolumne/[slug]/page.tsx) |
| `INI` | Inicijative | `#inicijative` | [Initiatives.tsx](components/Initiatives.tsx) |
| `SRC` | Zvanični izvori — **dvije stalne kolone**, i na telefonu: lijevo "Mandat i sjednice" (`initiatives.mandate`), desno "Gdje provjeriti" (`officialSources`); nisu tabovi. Mandat je izdvojen iz `INI`. Između kolona tanka okomita linija `.col-divider` (`--color-muted` 60 %, bakreni sjaj prolazi 9 s, gasi se uz reduced-motion); iznad naslova nema eyebrow oznaka | `#izvori` | [OfficialSources.tsx](components/OfficialSources.tsx) |
| `CTA` | Predložite inicijativu | `#kontakt` | [Contact.tsx](components/Contact.tsx) |
| `CTA.JRN` | animacija "Put inicijative" | `[data-journey]` | [InitiativeJourney.tsx](components/InitiativeJourney.tsx) |
| `INI.FORM` | formular za vijećničku inicijativu — **formalni put**; **jedino dugme je `CTA` u Kontaktu** (u `INI` nema dugmeta, namjerno), forma se otvara ispod; otvara je i link u chatu; svaka prijava dobija referentni broj `INI-YYMMDD-XXXX` (prilozi idu zasebnim e-mailom s tim brojem); šalje preko Web3Forms | `#inicijativa-forma` | [InicijativaForm.tsx](components/InicijativaForm.tsx) · `Contact.tsx` |
| `HVALA` | stranica poslije slanja | `/hvala` | [app/hvala/page.tsx](app/hvala/page.tsx) |

**`CTA.JRN` — kako se kreće.** Naizmjenično: napuni stanicu → putuj do sljedeće
→ napuni nju. Linija je isječena na segmente koji **počinju na rubu jednog
kruga i staju na rubu sljedećeg** — nikad ne prolazi kroz krug. Krug se puni
**odozgo prema dolje** (smjer iz kojeg linija stiže). Razmak među krugovima je
**fiksna visina reda** (`min-h`), ne `space-y`. `check-spacing.mjs` pada ako se
razmaci raziđu.

### `FTR` — podnožje · [Footer.tsx](components/Footer.tsx)

`FTR.ID` lijeva kolona · `FTR.NAV` "Stranica" · `FTR.CON` "Kontakt"
(mail → adresa → telefon → Instagram) · `FTR.BOT` donji red: copyright ·
**`FTR.EMB`** (samo web, `md+`) Kanton · **NiP logo** (bijeli, bez natpisa, 38 px, centriran na visinu grbova) · Stari Grad na centru shella,
[FooterEmblems.tsx](components/FooterEmblems.tsx), drift kao `HERO.ID` grb na
pola puta · domena. `FTR.LINE` linija iznad donjeg reda: telefon `pb` =
2.25rem + **1,75 cm**; web `pb-12`.
Telefon: `grid-cols-[auto_auto] justify-between` — Stranica uz lijevi rub,
Kontakt uz desni, simetrično. Kontakt kolona je široka koliko njen najširi
red (email), pa je email 13 px a adresa 24ch na telefonu da kolona bude uža
i dalje od Stranice. **Ispod 360 px** email se lomi (`break-all`) — na 320 px
Stranica + Kontakt su tražili 320 px u 280 px prostora.

---

# 2 · Intro (uvodna animacija)

Redoslijed poslije klika, ukupno ~9,7 s. Tajminzi su svi u jednom fajlu:
[intro/stages.ts](components/intro/stages.ts). **Nema vidljivog "Preskoči"** —
ostaje Escape i sr-only dugme za tastaturu/čitače.

| šifra | faza | trajanje | gdje |
|---|---|---|---|
| `INTRO.CREST` | 3D grb lebdi, **čeka klik** | ∞ | [CrestDiamond.tsx](components/intro/CrestDiamond.tsx) |
| `INTRO.NAME` | "Kerim Smailbegović" IZNAD grba, bold italik, bakreni odsjaj; **jedan span, bez slova-djece** (vidi zamku) | — | `IntroExperience.tsx` → `[data-intro-name]` |
| `INTRO.TIERS` | "Kanton Sarajevo · Općina Stari Grad" + "Kliknite grb" ISPOD | — | `[data-intro-tiers]` |
| `INTRO.SPACE` | zvijezde, maglina, planeta | — | [IntroScene.tsx](components/intro/IntroScene.tsx) · [SpaceBackdrop.tsx](components/intro/SpaceBackdrop.tsx) |
| `INTRO.CHARGE` | loader: bakreni luk + crtice po obodu + kontra-luk + glow, **ispod** grba | 1800 ms | `TIMING.chargingMs` |
| `INTRO.BANG` | bljesak | 500 ms | `TIMING.bangMs` |
| `INTRO.DIVE` | **"iz svemira do krova"** — jedan WebGL shader, prava 3D kamera: globus u svemiru (zvijezde, terminator, sjaj atmosfere) → zaokret + nagib do horizonta na rubu svemira → 3 sloja 3D oblaka sa sjenama na tlu (`LAYERS`) → okomito na Vijećnicu. Satelitski ladder radi kao **clipmap** (svaki piksel uzima najfiniji nivo). Koreografija: `pitchAt` / `headingAt` / `fovDiagAt`; sve je 0 na p=1 pa je zadnji frejm isti kao prije. `DomDive` = fallback (nema WebGL / highp / 7 tex jedinica) | 3200 ms | [SatelliteDive.tsx](components/intro/SatelliteDive.tsx) |
| `INTRO.LAND` | slijetanje na Vijećnicu + predaja stranici | 4200 ms | `TIMING.arrivalMs` |
| `INTRO.GATE` | jednom po sesiji, `?intro=0/1`, reduced-motion; **samo na `/`** (od 18. 12. 2026 — inače bi podijeljen link na kolumnu ili `/hvala` prvo pustio ~9,7 s leta). Provjera putanje je i u `introInitScript` i u `shouldPlay()` — moraju se slagati | — | [IntroGate.tsx](components/intro/IntroGate.tsx) |
| `INTRO.FIT` | kako se grbovi lijepe na 3D štit | — | vidi ispod |

**`INTRO.CREST` — parametri** (vrh `CrestDiamond.tsx`): `SIZE` (0.72) veličina ·
`REST_Y` (0) visina · portret fit: štit ≤ 46 % vidljive širine (automatski).
Tekst: ime desktop `top-[11vh]`, portret `19vh`; tiers/“Kliknite grb”
`bottom = 11vh − 2cm` (portret `17vh − 2cm`, min 8 px); red “Kanton · Općina”
ima `mb-[8vh]` pa stoji bliže grbu (~84 % visine), “Kliknite grb” ostaje dole.
Loader 152 px (SVG skalira preko viewBox 176). Nebo: `SpaceBackdrop` bg
`#080d18`, nebula alfe 0,27/0,21/0,13, prašina 0,62; zvijezde `lum = 0,38 +
bright·0,62`, `size 0,19` (IntroScene). Lebdenje gore-dolje **±0,5 cm ekrana** (`cm` = 37,8 px u world
jedinicama, `canvas.height/viewport.height`) + kamera y-paralaksa 0,12 (≈0,7 cm) →
ukupno < 2 cm. **Nema naginjanja**: `rotation.x/z` prigušeni na 0, samo okret oko Y. Miš: pointer.x preko
**1,5π** (vidi se pozadina svake strane), praćenje 3,0. Prst: **relativni drag
×3**, praćenje 5,0. Tekstura: anisotropy 16 + trilinear mipmape. DPR do 2,5 / 2.

**`INTRO.FIT` — grbovi na štitu.** Prednja strana Općina Stari Grad, zadnja
Kanton Sarajevo. Obje teksture mapiraju **identitet** (zadnja samo zrcaljena,
`repeat.x = -1`) — nema zuma. Kanton tekstura je **izgrađena za geometriju**
skriptom `scripts/build-grb-ks.mjs`: zlatni (20 px) i bijeli (16 px) prsten se
CRTAJU erozijom siluete Starog Grada (= silueta štita), vanjskih 49 px je
rezervisano za bevel (nikad se ne vidi), a iz zvaničnog art-a se uzimaju samo
polje + zvijezde + rozeta. Zato je rub na svakoj tački jednako udaljen od
vidljive ivice — kao na prednjoj strani. Ranije je art bio *contain*-fitan pa
je zlato pratilo NJEGOV obris, ne obris štita; nikakav zum to nije mogao
popraviti. **Ako se slika Kantona ikad mijenja: `node scripts/build-grb-ks.mjs`**
(radi i menu varijantu), pa `measure-crest-fit.mjs` mora dati ~100 % × 100 %.

Preskakanje u razvoju: `?intro=0`. Forsiranje: `?intro=1`.

---

# 3 · Animacije

Sve poštuju `prefers-reduced-motion`.

| šifra | šta se kreće | gdje je brojka |
|---|---|---|
| `ANIM.WM` | slova wordmarka se slažu | `Header.tsx` — `delay: 0.34 + i * 0.035` |
| `ANIM.NAV` | **ničega nema, namjerno** | `Header.tsx` |
| `ANIM.MENU` | mobilni meni: slova linkova ulaze, NiP okvir rotira, grbovi lebde fazno pomaknuto | `Header.tsx` |
| `ANIM.GRB` | grb u heroju lebdi | `Hero.tsx` — `duration: 7.5` |
| `ANIM.RULE` | bakrena crtica se rasteže 32→46 px | `Hero.tsx` |
| `ANIM.MDT` | bakreni odsjaj kroz "MANDAT" + disanje | `globals.css` `@keyframes mandate-glint` (6 s) |
| `ANIM.HERO` | ulazak elemenata heroja | `Hero.tsx` — `enter()`, `duration: 1.25` |
| `ANIM.HEAD` | riječi naslova se dižu | `Hero.tsx` — `duration: 1.15` |
| `ANIM.REVEAL` | pojavljivanje sekcija pri skrolu | [Reveal.tsx](components/Reveal.tsx) — **tierovi**, vidi dolje |
| `ANIM.RULE2` | hairline sekcije se **crta** umjesto da se pojavi | [RuleTick.tsx](components/RuleTick.tsx) |
| `ANIM.MASK` | **trenutno nigdje ne koristi** (bili brojevi u `STAT`) | [MaskReveal.tsx](components/MaskReveal.tsx) |
| `ANIM.SKY` | `STAT` silueta: zgrade "izrastu" scroll-driven (`animation-timeline`, samo gdje je podržano; reduced-motion ga gasi izričito jer scroll animacije ne slušaju globalno 0.001ms), prozori trepere, refleksija lebdi 56 s | `globals.css` `.sk-*` |
| `ANIM.DIM` | `BIO` uzmiče dok `PRI` ulazi | [SectionDim.tsx](components/SectionDim.tsx) |
| `ANIM.SWEEP` | tema se briše u krugu iz sklopke | `ThemeToggle.tsx` + `globals.css` `.theme-sweep` |
| `ANIM.SHEET` | chat kao bottom sheet na telefonu | `ChatWidget.tsx` |
| `ANIM.JRN` | 4 stanice "Put inicijative" | `InitiativeJourney.tsx` — `TICK_MS = 1000` |
| `ANIM.LINK` | podvlaka pri hoveru | `globals.css` `.link-underline` (260 ms) |
| `ANIM.CLOUD` | oblaci u dive-u | `SatelliteDive.tsx` → `LAYERS` (pass = trenutak prolaska, thick, scale, cover, alpha, field); šum iz **teksture** `buildNoise()`, ne iz matematike; `cloud-drift` u `globals.css` koristi samo DOM fallback |
| `ANIM.MARQ` | pokretna traka | `Marquee.tsx` |
| `ANIM.NEWS` | kotač novosti: srednja kartica naprijed, bočne rotateY/scale/z + tamni veo, izvod i bakrena linija samo na srednjoj; drift zdesna nalijevo **od učitavanja, ne od ulaska u ekran** (nema ulaznog zamaha — on je bio nagli skok + 5 s čekanja; uklonjen 18. 12. 2026); brzina iz stvarnog vremena frejma, ne Motion `delta` (taj je ograničen na 40 ms pa je kotač usporavao na sporim frejmovima); riječi naslova se dižu; staje na hover/dodir/fokus, nastavlja poslije 3,2 s; prve 3 naslovnice `loading=eager`, ostale lazy; drag sa zamahom; klik na bočnu karticu je centrira; **bez "Povuci" mjehura** (uklonjen 10. 12. 2026); parallax + zoom naslovnice | `News.tsx` — konstante na vrhu (`TILT_DEG 16`, `SHRINK 0.08`, `SINK_PX 70`, `VEIL 0.34`, `DRIFT_PX_PER_S 38`) |
| `ANIM.FLAG` | **zastava BiH na vjetru — stalna slika za `COL`**, nikad nova slika po kolumni. Sirovi three.js (ne R3F), učitava se dinamički tek kad je kutija 600 px od ekrana; radi samo dok je na ekranu i tab vidljiv; canvas svjež u efektu, dispose bez `loseContext()`. Tekstura = canvas 4096 px nacrtan vektorski po zvaničnoj konstrukciji (16×8, trougao od x=4,24, 9 zvijezda r=0,85) → oštro na svakoj rezoluciji, DPR do 2,5 (i plafon 4,6 MP). Vertex: 4 putujuća talasa, šum iz **half-float** CPU teksture (8-bitna je davala mrlje), nabori uz dužinu, opuštanje bez vjetra; normale iz centralnih razlika. Fragment: wrap diffuse, svilen anizotropni odsjaj **obojen bojom tkanine i nizak** (aniso 0,07 + blinn 0,03, plafon 0,08), prosijavanje, bakreni rub, tkanje niti koje se samo gasi kad je zastava mala (`fwidth`) i ne dira zvijezde, Neutral tone mapping (exposure 0,85). Vertex ima i sitne nabore koji prate velike (amplituda u mm). **Kvalitet po uređaju:** tekstura 1024–4096 po širini drawing buffera (telefon max 2048), telefon/tablet mreža 150×75 i DPR ≤ 2 / 2,4 MP, regulator frejmova spušta DPR (do 0,6×) kad frejm > 26 ms i vraća ga ispod 15 ms. Reduced-motion = jedan mirni frejm; nema WebGL2 = poster. `?flagT=<s>` zamrzne trenutak | [flagScene.ts](components/flag/flagScene.ts) — konstante `FLAG` na vrhu (`WIND`, `SPEED`, `YAW 0.42`, `POSTER_T 2.35`, `DPR_MAX`); [FlagStage.tsx](components/flag/FlagStage.tsx); poster `public/images/kolumne/zastava-poster.webp` |
| `NEWS.IMG` | **pravilo naslovnica:** nikad uvećana (kutija kartice 844×986 px na 2× ekranu) i oštra (Laplacian ≥ 80; stari 640px thumbnaili su davali 11–38). `prebuild` pokreće provjeru — build pada ako ijedna ne prođe. Uvijek puna slika sa stranice objave / originala galerije, nikad grid thumbnail ili og:image | [check-news-images.mjs](scripts/check-news-images.mjs) |
| `ANIM.TOK` | **spring tokeni + gesture fizika** | [lib/motion.ts](lib/motion.ts) |
| `ANIM.PRESS` | press feedback na svako dugme | `globals.css` `.press` |
| `ANIM.THROW` | zamah grba u introu poslije otpuštanja prsta | `IntroExperience.tsx` `onUp` + `CrestDiamond.tsx` `GLIDE_RATE` |

**`ANIM.FLAG` — zamke (koštale krug):** (1) `pow(u, 1.3)` za pričvršćenje je ugasio talase na cijeloj prvoj polovini — sad `1 − e^(−7u)`; (2) talasna dužina mora biti kraća od zastave (k ≈ 4,2 na dužini 2), inače zastava ima jedan blagi luk umjesto nabora; (3) prosijavanje popunjava tamne strane nabora i ubije formu — drži ga slabim; (4) ključno svjetlo skoro u ravni zastave = nema kontrasta; (5) odsjaj dodat kao **bijela** boja (`uKeyCol * spec`) je izbijelio plavu i žutu u široke blijede trake duž svakog nabora — odsjaj se uvijek množi sa `base`; (6) `build-flag-poster.mjs` pada na `load` timeoutu kad dev optimizator slika zaglavi (portret `w=1080` je visio >170 s) — restart deva, pa jedno "toplo" učitavanje, pa poster. **Svaka izmjena `flagScene.ts` → `node scripts/build-flag-poster.mjs`** (dev mora raditi), inače poster i živa zastava nisu isti. Gledanje: `node scripts/shot-flag.mjs` (SwiftShader, DPR 1 — 2× traje minutama).

**`ANIM.TOK` — dvije opruge, ne četrdeset trajanja.** Sve što se *dira* ide na
oprugu iz `lib/motion.ts`; sve što se *gleda* (intro, Reveal, ulazak heroja)
ostaje na `cubic-bezier(0.22,1,0.36,1)` jer koreografiju niko ne prekida.

| token | damping / response | gdje |
|---|---|---|
| `SPRING_UI` | 1.0 / 0.4 → `{bounce:0, duration:0.4}` | default, bez prebacivanja |
| `SPRING_SHEET` | 0.8 / 0.3 → `{bounce:0.2, duration:0.3}` | chat panel; overshoot samo gdje je gest već nosio zamah |
| `SPRING_TRACK` | 1.0 / 0.3 | povratak nečega što je prst držao |

`project()` je Appleova eksponencijalna projekcija zamaha (`decelerationRate
0.998`), **ne** `v²/2a` iz udžbenika. `damperRate()` prevodi response u `k` za
R3F `useFrame` lag filtere — zato je praćenje grba `k ≈ 9.9`, a ne nekadašnjih
3.0/5.0 (to je bilo ~1,3 s do cilja, pa je štit uvijek stizao poslije ruke).

**`ANIM.THROW`.** `pointerup` uzme brzinu iz **četiri zadnja sempla** (jedan
delta je šum — prst koji se već diže javi skoro nulu, pa bi zamah ispao
zaustavljanje), projektuje gdje bi grb stao, pomjeri `pointer.x` tamo i
prebaci follow na `GLIDE_RATE 2.4`. `pointercancel` **ne** baca — browser je
uzeo pointer, korisnik nije ništa pustio.

**`ANIM.PRESS` — zamka.** `.press` je **dupla klasa** (`.press.press`) iz istog
razloga kao `.link-underline`: jedna klasa gubi od bilo koje `transition-*`
utility, a skoro svako dugme nosi `transition-colors`. Zato deklaracija nosi i
boje, ne samo `transform`. **Nikad na `motion.*` element** — Motion piše
`transform` inline i inline pobjeđuje stylesheet; tamo ide `whileTap`.
Press **preživljava** `prefers-reduced-motion`: 100 ms scale nije vestibularni
pokret, a bez njega svaka kontrola djeluje pokvareno.

**`ANIM.REVEAL` — tierovi.** Bilo je `y:28 / 750ms` za svih ~30 reveal-ova, pa
je sekcija stizala istom težinom kao pasus u njoj. Sad: `heading` 18px/0,5s ·
`body` 24px/0,55s · `card` 28px/0,65s (vrijednosti u `lib/motion.ts`). Krivulja
ostaje expo — reveal niko ne prekida, pa je tween ispravan alat.

**`ANIM.MARQ` — više nije CSS petlja.** Vezan na `useVelocity(scrollY)`: ubrza
niz stranicu, uspori i **okrene smjer** uz stranicu. Brzina u mirovanju
`50/46 %/s` = identična staroj 46 s petlji. Hover i dalje parkira.

**`ANIM.SWEEP` — zamka.** Radi samo uz View Transitions (Chrome/Edge/Safari).
Firefox i reduced-motion padaju na obični swap atributa — to je tačno ono što
je bilo prije, pa nema regresije. `html.theme-sweep body { transition: none }`
je **obavezan**: bez njega 300 ms `body` color transition razmaže ivicu kruga.

**`ANIM.SHEET` — zamka.** `layout` i `drag` se biju oko transforma, pa je
`layout={!dragging}`. Odluka o zatvaranju ide po **znaku brzine**
(`velocity.y > 420`), ne po pređenom putu; put (`offset.y > 130`) je samo
rezerva za otpuštanje bez brzine. `dragElastic` je asimetričan —
`{top: 0.03, bottom: 0.55}`.

**Materijali.** `.material-chrome` / `.material-pill` / `.material-quicknav` /
`.material-panel` su hvatišta za `prefers-reduced-transparency` i
`prefers-contrast: more` na dnu `globals.css`. Header je bio `surface/92` +
`blur-md` — 92 % alfe nema šta miješati, pa je blur bio čista GPU cijena; sad
je `/65` + `blur-[20px] saturate-180%`. Nav pill preko heroja je materijal,
**poslije skrola je proziran** — `surface/70` preko `surface/92` je bio
light-on-light i panel se gubio.

**Zamke (već nas koštale):**

- `.link-underline` deklariše vlastiti `transition`. Bilo koja `transition-*`
  klasa na istom elementu ga **zamijeni u cijelosti**. Navedi i `background-size`.
- Motion piše `transform` inline → Tailwind `translate`/`scale` na istom elementu
  biva prebrisan. Ugnijezdi: vanjski nosi Motion, unutrašnji CSS hover.
- **`object-position` Y na telefonu ne radi ništa** za `HERO.BG`: fotografija
  1920×1366 vs portret box → `cover` veže visinu, nema vertikalne zalihe.
  Jedina poluga je pomak samog sloja (`top-[6%]`). Izmjereno, ne pretpostavljeno.
- `filter: blur()` na velikim slojevima (150vw) **ubija** softversko renderovanje
  i košta stvarni telefon isto — gradijent je dovoljno mek bez njega.
- **`background-clip: text` (`.mandate-glint`) + animirana djeca = nevidljiv tekst**
  na pravom GPU-u (u SwiftShader snimcima radi!). Djeca sa transform animacijom
  su posebni slojevi, ispadaju iz clipa, a `color: transparent` ih sakrije.
  Animiraj RODITELJA glint elementa, nikad njegovu djecu. Tako je nestalo ime
  u introu na webu.
- **`next/image` `quality={...}`** u Next 15.5 baca runtime error ako vrijednost
  nije u `images.qualities`. Ne koristi prop; default je dovoljan.
- **sharp na jednokanalnim maskama:** (1) `blur()` vraća **3 kanala** — uvijek
  čitaj `info.channels` iz `toBuffer({resolveWithObject:true})`; (2) `extend()`
  sa bojom promoviše masku u 3 kanala — paddaj ručno u JS-u; (3) sharp
  primjenjuje operacije **fiksnim internim redom**, ne redom poziva (`extract`
  ide prije `extend`) — razdvoji u dva `sharp()` poziva. Sva tri su me koštala
  po jedan krug u `build-grb-ks.mjs`.
- **INTRO.DIVE crni pravougaonici samo na telefonu** = mobilni Chrome rasterizuje ogromne skalirane slojeve (128vmax × 4, `mask-image` koja se mijenja svaki frejm) u pločicama; nespremna pločica pokaže `#03070f` ispod. Brojkama se ne popravlja — zato je pad prebačen u WebGL. **Nikad više full-screen `<img>`/maske skalirane per-frame na telefonu.** Provjera: `node scripts/shot-dive-gl.mjs` (lažni sat, broji tamne frejmove; `SHOT_DEV=phone|desktop`).
- **Šum u shaderu nikad iz hash matematike** (`fract(x*456.21)`): mobilni GPU (Mali/Adreno) to računa manjom preciznošću i oblaci se raspadnu u fasete "razbijenog stakla" — samo na telefonu. Šum = tekstura generisana na CPU-u. Ray-sfera presjek uvijek stabilnom formom `t = c/(-b+sqrt(b²-c))`.
- **R3F canvas grba se gasi (`frameloop="never"`) od descenta** — bio je ispod neprozirnog pada i trošio GPU na DPR 2,5.
- **WebGL + React StrictMode:** `loseContext()` u cleanupu + isti canvas = drugi mount dobije mrtav kontekst. Canvas se kreira svjež u efektu.
- **PowerShell + `node -e "..."`**: PowerShell guta `$` (`$eval`, `$('...')`).
  Za Playwright uvijek fajl u `scripts/`, nikad inline.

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

# 5 · Provjere

Izmjereno, ne procijenjeno. Skripte padnu ako se pokvari:

```
node scripts/check-mandate-axis.mjs    # HERO.MDT centriran na HDR.SW, 5 širina
node scripts/check-nav-clickable.mjs   # HDR.NAV klikabilan
node scripts/check-underlines.mjs      # podvlake prate tekst
node scripts/check-spacing.mjs         # HERO.QN jednake ćelije + CTA.JRN jednaki razmaci
node scripts/test-intro-gate.mjs       # INTRO.GATE, 8 slučajeva
node scripts/test-limits.mjs           # rate limiti API-ja
```

Gledanje i mjerenje:

```
node scripts/measure-header.mjs        # geometrija headera u px i cm
node scripts/measure-crest-fit.mjs     # INTRO.FIT
node scripts/shot-round2.mjs           # SVE iz jednog kruga: stranica (bez GL) + intro (GL)
node scripts/shot-menu.mjs             # mobilni meni
node scripts/diag-phone.mjs            # mobilna stranica: console/pageerror + stanje DOM-a
node scripts/diag-dive.mjs             # stanje satelitskih slika kroz pad
node scripts/diag-transition.mjs       # prelaz intro → stranica, frame po frame
node scripts/shot-flag.mjs             # ANIM.FLAG iz pravog shadera (GL flagovi), SHOT_T="1,2.35"
node scripts/shot-columns.mjs          # COL + COL.READ, desktop + telefon (BEZ GL flagova)
node scripts/build-flag-poster.mjs     # poster zastave iz shadera → public/images/kolumne/
```

**Pravilo za snimke (koštalo cijeli krug):** stranicu i dive slikaj **bez**
SwiftShader flagova — pod njima se GPU-kompozitovani slojevi (Motion, transform,
will-change) u mobilnoj emulaciji **uopšte ne slikaju**, pa sve izgleda
pokvareno a nije. Intro (WebGL) **mora** sa flagovima. `shot-round2.mjs` to već
razdvaja.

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

**Deploy pravilo (standing, od 22. 8. 2026):** **svaki krug završavam sa
build → deploy na Vercel → restart lokalnog deva** i u odgovoru dajem oba URL-a
(lokalni `http://localhost:3002`, produkcija). Ne pitam, ne čekam riječ
"deploy". Ako neki krug NE treba deployati, reci unaprijed.

---

# 7 · Brže · jeftinije · lakše — naučeno iz zahtjeva

Ažurira se svaki krug. Cilj: manje tokena, manje krugova, manje nagađanja.

**Krug sa 9 zadataka (grb, QN, loader, oblaci, BG, JRN, nav, meni, footer):**

| šta bi bilo brže | zašto |
|---|---|
| **Screenshot nazvan po šifri** (`HERO.QN.png`), ne `image.png 859x569` | Svaki sam mapirao po dimenzijama; šifra u nazivu = nula mapiranja. |
| **Brojka umjesto pridjeva** gdje je lako: "smanji 15 %" vs "medium smaller" | Pridjev = moja procjena + tvoj drugi krug ako promašim. 0.88→0.78 je bio pogodak, ali je mogao i ne biti. |
| **"web i mobile" / "samo mobile" uz svaki zadatak** — kao što si radio | Ovo je bilo odlično, zadrži. Štedi cijeli krug. |
| **Reci kad ručno mijenjaš fajl** (`roleShort`, `measure-header.mjs`) | Ukloniti `roleShort` mi je srušilo build usred posla. Ja sad svaki krug prvo pokrećem `tsc`, ali jedna rečenica je jeftinija od dijagnoze. |
| **Ja: izmjeri PRIJE izmjene kad je geometrija u pitanju** | `HERO.BG` object-position sam prvo promijenio pa tek onda izračunao da na telefonu ne radi ništa. Jedan račun unaprijed = jedan krug manje. |
| **Ja: stranicu nikad ne slikaj sa GL flagovima** | Pola prvog kruga snimaka je bilo "crno" i izgledalo kao katastrofa. Sad je pravilo u skripti. |
| **Zadaci u istom fajlu u istom zahtjevu** (`HDR.NAV` + `HDR.MENU` oba u Header.tsx) | Bilo je tako — jedno čitanje, jedan typecheck. Zadrži. |
| **Linkovi na zvanične stranice — jednom provjereni, zapisani** (`EMB`) | Ne provjeravam ponovo. Ako se promijene, reci. |
| **Standing pravilo za deploy** (gore u 6) | Prošli put "pitaj", ovaj put "deploy odmah" — sad je zapisano pa ne trošim pitanje. |

**Šta JA trošim najviše i kako to režem:** čitanje velikih fajlova poslije
kompaktiranja konteksta (IntroExperience 14 KB). Mapa šifri već vodi do fajla;
komentari u kodu su dovoljno gusti da ne moram čitati sve. Kad tražiš izmjenu u
introu, navedi fazu (`INTRO.CHARGE`) — idem `grep`-om na taj blok, ne čitam fajl.

**Krug 7 stavki (ime na webu, razmak, Kanton margine, pokret, oblaci, BG, footer, meni):**

| šta bi bilo brže | zašto |
|---|---|
| **"Ne vidi se X na webu" + koji browser/GPU** | Ime je nestajalo samo na pravom GPU-u; u mojim snimcima je radilo. Da sam znao "Chrome, desktop, diskretna grafika" prvi bih posumnjao u compositing. |
| **Ja: kad se jedna stvar vraća 3. put (Kanton fit), prestani štimati brojke i popravi uzrok** | Dva kruga sam zumirao teksturu; uzrok je bio oblik, i tek izgradnja teksture po geometriji ga je riješila. Pravilo: treći put = promijeni pristup. |
| **Ja: prije bilo kakve obrade slike u sharp-u, ispiši `info.channels`** | Tri kruga izgradnje teksture otišla su na pretpostavku "1 kanal ulaz = 1 kanal izlaz". |
| **Za "ukloni boju X sa grba" reci da li misliš i na heraldičke elemente** | "Ukloni žutu" sam pročitao kao prsten (zvijezde ostaju) — ako si mislio i na zvijezde, jedna linija u `build-grb-ks.mjs`. |
| **Zvanične assete šalji ili reci gdje su** (NiP logo) | Našao sam ga na njihovom CDN-u sam — ali ako imaš fajl, to je nula pretrage i nula rizika da uzmem pogrešan. |
| **Ja: Playwright samo iz fajla** | Dva inline `node -e` pokušaja propala zbog `$` u PowerShellu. |

**Krug 3 stavke (Kanton prsten bijeli, tiers 2 cm, float, FTR linija, FTR grbovi):**

| šta bi bilo brže | zašto |
|---|---|
| **Mjere u cm** ("2 cm", "1,75 cm") — odlično, zadrži | 1 cm = 37,8 px; pretvorim i upišem u klasu, nema procjene. |
| **"Kao u HDR.MENU" / "kao grb na vrhu HERO"** — referenca na postojeću šifru umjesto opisa | Kopirao sam postojeću animaciju i samo prepolovio amplitudu. Nula dizajnerskog nagađanja. |
| **Standing pravilo deploy+lokal** — sad zapisano u 6 i u memoriji | Više ga ne moraš ponavljati. |
| **Screenshot po šifri** i dalje vrijedi | `image.png 778x739` = telefon FTR, `1739x502` = web FTR — mapirao sam po dimenzijama; ime `FTR-m.png` bi bilo trenutno. |
| **Crvena linija na slici kao ciljna pozicija** (INTRO tiers) — odlično | Izmjerio sam 83 % visine sa slike i pogodio iz prvog puta. Zadrži. |
| **HERO.H1 na telefonu iznad brda:** rečeno "samo to" — samo `pt` smanjen | Naslov je na užim telefonima u dva reda i drugi red i dalje dodiruje greben; ako smeta, sljedeći korak je manji `--text-mega` na telefonu ili greben niže (`HERO.BG`). |
| **Kad zahtjev ima sliku telefona, a kaže samo "FTR"** — reci "samo mobile" ili "oboje" | Liniju sam pomjerio **samo na telefonu** (slika je bila telefon; na webu bi 1,75 cm napravilo rupu od 11 cm ispod Kontakta). Ako hoćeš i web — jedna klasa. |

---

# 8 · Otvoreno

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
