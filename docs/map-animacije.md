# 3 · Animacije

> Dio `CLAUDE.md` (bivša sekcija 3), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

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
| `ANIM.REVEAL` | pojavljivanje sekcija pri skrolu | [Reveal.tsx](../components/Reveal.tsx) — **tierovi**, vidi dolje |
| `ANIM.RULE2` | hairline sekcije se **crta** umjesto da se pojavi | [RuleTick.tsx](../components/RuleTick.tsx) |
| `ANIM.MASK` | **trenutno nigdje ne koristi** (bili brojevi u `STAT`) | [MaskReveal.tsx](../components/MaskReveal.tsx) |
| `ANIM.SKY` | `STAT` silueta: zgrade "izrastu" scroll-driven (`animation-timeline`, samo gdje je podržano; reduced-motion ga gasi izričito jer scroll animacije ne slušaju globalno 0.001ms), prozori trepere, refleksija lebdi 56 s | `globals.css` `.sk-*` |
| `ANIM.DIM` | `BIO` uzmiče dok `PRI` ulazi | [SectionDim.tsx](../components/SectionDim.tsx) |
| `ANIM.SWEEP` | tema se briše u krugu iz sklopke | `ThemeToggle.tsx` + `globals.css` `.theme-sweep` |
| `ANIM.SHEET` | chat kao bottom sheet na telefonu | `ChatWidget.tsx` |
| `ANIM.JRN` | 4 stanice "Put inicijative" | `InitiativeJourney.tsx` — `TICK_MS = 1000` |
| `ANIM.LINK` | podvlaka pri hoveru | `globals.css` `.link-underline` (260 ms) |
| `ANIM.CLOUD` | oblaci u dive-u | `SatelliteDive.tsx` → `LAYERS` (pass = trenutak prolaska, thick, scale, cover, alpha, field); šum iz **teksture** `buildNoise()`, ne iz matematike; `cloud-drift` u `globals.css` koristi samo DOM fallback |
| `ANIM.MARQ` | pokretna traka | `Marquee.tsx` |
| `ANIM.NEWS` | kotač novosti: srednja kartica naprijed, bočne rotateY/scale/z + tamni veo, izvod i bakrena linija samo na srednjoj; drift zdesna nalijevo **od učitavanja, ne od ulaska u ekran** (nema ulaznog zamaha — on je bio nagli skok + 5 s čekanja; uklonjen 18. 12. 2026); brzina iz stvarnog vremena frejma, ne Motion `delta` (taj je ograničen na 40 ms pa je kotač usporavao na sporim frejmovima); riječi naslova se dižu; staje na hover/dodir/fokus, nastavlja poslije 3,2 s; prve 3 naslovnice `loading=eager`, ostale lazy; drag sa zamahom; klik na bočnu karticu je centrira; **bez "Povuci" mjehura** (uklonjen 10. 12. 2026); parallax + zoom naslovnice | `News.tsx` — konstante na vrhu (`TILT_DEG 16`, `SHRINK 0.08`, `SINK_PX 70`, `VEIL 0.34`, `DRIFT_PX_PER_S 38`) |
| `ANIM.FLAG` | **zastava BiH na vjetru — stalna slika za `COL`**, nikad nova slika po kolumni. Sirovi three.js (ne R3F), učitava se dinamički tek kad je kutija 600 px od ekrana; radi samo dok je na ekranu i tab vidljiv; canvas svjež u efektu, dispose bez `loseContext()`. Tekstura = canvas 4096 px nacrtan vektorski po zvaničnoj konstrukciji (16×8, trougao od x=4,24, 9 zvijezda r=0,85) → oštro na svakoj rezoluciji, DPR do 2,5 (i plafon 4,6 MP). Vertex: 4 putujuća talasa, šum iz **half-float** CPU teksture (8-bitna je davala mrlje), nabori uz dužinu, opuštanje bez vjetra; normale iz centralnih razlika. Fragment: wrap diffuse, svilen anizotropni odsjaj **obojen bojom tkanine i nizak** (aniso 0,07 + blinn 0,03, plafon 0,08), prosijavanje, bakreni rub, tkanje niti koje se samo gasi kad je zastava mala (`fwidth`) i ne dira zvijezde, Neutral tone mapping (exposure 0,85). Vertex ima i sitne nabore koji prate velike (amplituda u mm). **Kvalitet po uređaju:** tekstura 1024–4096 po širini drawing buffera (telefon max 2048), telefon/tablet mreža 150×75 i DPR ≤ 2 / 2,4 MP, regulator frejmova spušta DPR (do 0,6×) kad frejm > 26 ms i vraća ga ispod 15 ms. Reduced-motion = jedan mirni frejm; nema WebGL2 = poster. `?flagT=<s>` zamrzne trenutak | [flagScene.ts](../components/flag/flagScene.ts) — konstante `FLAG` na vrhu (`WIND`, `SPEED`, `YAW 0.42`, `POSTER_T 2.35`, `DPR_MAX`); [FlagStage.tsx](../components/flag/FlagStage.tsx); poster `public/images/kolumne/zastava-poster.webp` |
| `NEWS.IMG` | **pravilo naslovnica:** nikad uvećana (kutija kartice 844×986 px na 2× ekranu) i oštra (Laplacian ≥ 80; stari 640px thumbnaili su davali 11–38). `prebuild` pokreće provjeru — build pada ako ijedna ne prođe. Uvijek puna slika sa stranice objave / originala galerije, nikad grid thumbnail ili og:image | [check-news-images.mjs](../scripts/check-news-images.mjs) |
| `ANIM.TOK` | **spring tokeni + gesture fizika** | [lib/motion.ts](../lib/motion.ts) |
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
