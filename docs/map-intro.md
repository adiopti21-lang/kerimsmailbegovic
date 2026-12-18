# 2 · Intro (uvodna animacija)

> Dio `CLAUDE.md` (bivša sekcija 2), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

Redoslijed poslije klika, ukupno ~9,7 s. Tajminzi su svi u jednom fajlu:
[intro/stages.ts](../components/intro/stages.ts). **Nema vidljivog "Preskoči"** —
ostaje Escape i sr-only dugme za tastaturu/čitače.

| šifra | faza | trajanje | gdje |
|---|---|---|---|
| `INTRO.CREST` | 3D grb lebdi, **čeka klik** | ∞ | [CrestDiamond.tsx](../components/intro/CrestDiamond.tsx) |
| `INTRO.NAME` | "Kerim Smailbegović" IZNAD grba, bold italik, bakreni odsjaj; **jedan span, bez slova-djece** (vidi zamku) | — | `IntroExperience.tsx` → `[data-intro-name]` |
| `INTRO.TIERS` | "Kanton Sarajevo · Općina Stari Grad" + "Kliknite grb" ISPOD | — | `[data-intro-tiers]` |
| `INTRO.SPACE` | zvijezde, maglina, planeta | — | [IntroScene.tsx](../components/intro/IntroScene.tsx) · [SpaceBackdrop.tsx](../components/intro/SpaceBackdrop.tsx) |
| `INTRO.CHARGE` | loader: bakreni luk + crtice po obodu + kontra-luk + glow, **ispod** grba | 1800 ms | `TIMING.chargingMs` |
| `INTRO.BANG` | bljesak | 500 ms | `TIMING.bangMs` |
| `INTRO.DIVE` | **"iz svemira do krova"** — jedan WebGL shader, prava 3D kamera: globus u svemiru (zvijezde, terminator, sjaj atmosfere) → zaokret + nagib do horizonta na rubu svemira → 3 sloja 3D oblaka sa sjenama na tlu (`LAYERS`) → okomito na Vijećnicu. Satelitski ladder radi kao **clipmap** (svaki piksel uzima najfiniji nivo). Koreografija: `pitchAt` / `headingAt` / `fovDiagAt`; sve je 0 na p=1 pa je zadnji frejm isti kao prije. `DomDive` = fallback (nema WebGL / highp / 7 tex jedinica) | 3200 ms | [SatelliteDive.tsx](../components/intro/SatelliteDive.tsx) |
| `INTRO.LAND` | slijetanje na Vijećnicu + predaja stranici | 4200 ms | `TIMING.arrivalMs` |
| `INTRO.GATE` | jednom po sesiji, `?intro=0/1`, reduced-motion; **samo na `/`** (od 18. 12. 2026 — inače bi podijeljen link na kolumnu ili `/hvala` prvo pustio ~9,7 s leta). Provjera putanje je i u `introInitScript` i u `shouldPlay()` — moraju se slagati | — | [IntroGate.tsx](../components/intro/IntroGate.tsx) |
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
