# 1 · Sektori (šta se vidi)

> Dio `CLAUDE.md` (bivša sekcija 1), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

### `HDR` — fiksna traka · [Header.tsx](../components/Header.tsx)

| šifra | šta je |
|---|---|
| `HDR.WM` | wordmark "Kerim Smailbegović" — lijeva ivica na 1cm od ruba ekrana; **ispod 360 px 16 px** (inače 19) i desna grupa `gap-2`, jer je na 320 px red bio 20 px širi od ekrana |
| `HDR.NAV` | centrirani meni u providnom panelu, bijela italik slova; **bez animacije**; `mt-[10px]` samo dok je preko hero fotografije, na skrol se centrira |
| `HDR.SW` | theme switch · [ThemeToggle.tsx](../components/ThemeToggle.tsx) |
| `HDR.MOB` | hamburger (ispod `lg`) |
| `HDR.MENU` | mobilni meni: gore **zvanični NiP logo** (`nip-logo-dark.svg`, navy→bijelo, zlato njihovo; svjetlosni sweep) → linkovi (slova ulaze) → dole grb Kantona (**menu varijanta: zvanični oblik, zlatni prsten → bijelo, zvijezde ostaju**) + grb Općine, **statični**, 1,5 cm niže; sve tri su linkovi (`emblems`) |

z-index poredak: header `z-[80]` > meni `z-[70]` > chat `z-[60]`. Ne mijenjati
redoslijed — X za zatvaranje mora ostati iznad menija, meni iznad chata.

### `HERO` — prvi ekran · [Hero.tsx](../components/Hero.tsx)

| šifra | šta je |
|---|---|
| `HERO.BG` | fotografija Sarajeva · [SarajevoBackdrop.tsx](../components/SarajevoBackdrop.tsx) — **telefon: sloj `top-[6%] h-full`** (ne 114 %): greben ispod trake, a kraći sloj = manja fotografija = više grada vidljivo (vidi zamku dolje) |
| `HERO.STRIP` | cijela traka ispod headera |
| `HERO.GRB` | grb Općine (lebdi) |
| `HERO.EYE` | "OPĆINA STARI GRAD · SARAJEVO" bijelo italik + bakrena crtica |
| `HERO.MDT` | "MANDAT 2024–2028" — desktop: centriran na osu `HDR.SW`; **telefon: traka na dnu heroja** sa bakrenim crticama, isti odsjaj |
| `HERO.H1` | naslov "VAŠ GLAS U VIJEĆU" — telefon: sadržaj `pt-4 pb-12` (bilo `py-12`) da naslov stoji iznad grebena |
| `HERO.SUB` | paragraf ispod naslova |
| `HERO.POR` | portret + potpis · [PortraitFrame.tsx](../components/PortraitFrame.tsx) |
| `HERO.QN` | **uklonjeno 18. 12. 2026** (traka Prioriteti · Inicijative · Zvanični izvori · Novosti; linkovi su u `HDR.NAV`/`HDR.MENU`, `hero.quickNav` obrisan). Hero je sada `min-h-[60svh]` + zbijeni razmaci, ~65 % ekrana na webu, ~80 % na telefonu |

### Sekcije redom · [app/page.tsx](../app/page.tsx)

| šifra | sekcija | `id=` | fajl |
|---|---|---|---|
| `MARQ` | pokretna traka | — | [Marquee.tsx](../components/Marquee.tsx) |
| `STAT` | digitalna silueta Sarajeva + refleksija (četiri broja uklonjena; `stats` u site.ts ostaje, nigdje se ne prikazuje) | — | [Stats.tsx](../components/Stats.tsx) · `.sk-*` u `globals.css` |
| `BIO` | Biografija | `#biografija` | [Biography.tsx](../components/Biography.tsx) |
| `NEWS` | Novosti — "Aktuelne aktivnosti", 3D kotač od 10 vijesti (6 s Kerimovog IG-a + 4 sa starigrad.ba); tamna, odmah poslije `BIO` pa `ANIM.DIM` i dalje pada na tamno; **naslovnice pod pravilom** `NEWS.IMG` | `#novosti` | [News.tsx](../components/News.tsx) · sadržaj `news` u site.ts · slike `public/images/novosti/` |
| `PRI` | Prioriteti | `#prioriteti` | [Priorities.tsx](../components/Priorities.tsx) |
| `COL` | Kolumne — **između `PRI` i `NEWS`**, tamna (`bg-surface-deep`, tanka linija na vrhu da se ne stopi s `PRI`); lijevo zastava BiH (`ANIM.FLAG`, `lg:sticky`), desno linija vremena: datum + naslov + izvod + "Pročitaj kolumnu · N min čitanja", najnovija prva; bakrena linija raste uz skrol; telefon: zastava gore, linija ispod; prazan niz = `columns.empty`. Sekcija ima `overflow-x-clip`, **ne** `overflow-hidden` (hidden lomi sticky). `HDR.NAV` "Kolumna" → `/#kolumne` | `#kolumne` | [Columns.tsx](../components/Columns.tsx) · sadržaj `columns` u site.ts · pomoćne [lib/columns.ts](../lib/columns.ts) |
| `COL.READ` | jedna kolumna na vlastitoj stranici: tamna traka (naslov, autor, datum, min čitanja; zastava: `lg+` velika desna kolona, **ispod `lg` mala `COL.READ.FLAG`** — `w-[min(56vw,220px)]` u redu sa autorom/datumom, desno; telefon: ispod reda, desno. Skrivena kopija nema veličinu pa nikad ne učita three.js) → tijelo `max-w-[65ch]`, tema light/dark → potpis → starija/novija → "Sve kolumne" (`/#kolumne`). `generateStaticParams` + `dynamicParams = false`; metadata + OG `article` + JSON-LD `OpinionNewsArticle`; OG slika = opšta `og-image.jpg`. **Odluka (18. 12. 2026): stranica, ne modal** — vlastiti link za dijeljenje, puna širina za čitanje, pravo "Nazad" | `/kolumne/[slug]` | [app/kolumne/[slug]/page.tsx](../app/kolumne/[slug]/page.tsx) |
| `INI` | Inicijative | `#inicijative` | [Initiatives.tsx](../components/Initiatives.tsx) |
| `SRC` | Zvanični izvori — **dvije stalne kolone**, i na telefonu: lijevo "Mandat i sjednice" (`initiatives.mandate`), desno "Gdje provjeriti" (`officialSources`); nisu tabovi. Mandat je izdvojen iz `INI`. Između kolona tanka okomita linija `.col-divider` (`--color-muted` 60 %, bakreni sjaj prolazi 9 s, gasi se uz reduced-motion); iznad naslova nema eyebrow oznaka | `#izvori` | [OfficialSources.tsx](../components/OfficialSources.tsx) |
| `CTA` | Predložite inicijativu | `#kontakt` | [Contact.tsx](../components/Contact.tsx) |
| `CTA.JRN` | animacija "Put inicijative" | `[data-journey]` | [InitiativeJourney.tsx](../components/InitiativeJourney.tsx) |
| `INI.FORM` | formular za vijećničku inicijativu — **formalni put**; **jedino dugme je `CTA` u Kontaktu** (u `INI` nema dugmeta, namjerno), forma se otvara ispod; otvara je i link u chatu; svaka prijava dobija referentni broj `INI-YYMMDD-XXXX` (prilozi idu zasebnim e-mailom s tim brojem); šalje preko Web3Forms | `#inicijativa-forma` | [InicijativaForm.tsx](../components/InicijativaForm.tsx) · `Contact.tsx` |
| `HVALA` | stranica poslije slanja | `/hvala` | [app/hvala/page.tsx](../app/hvala/page.tsx) |

**`CTA.JRN` — kako se kreće.** Naizmjenično: napuni stanicu → putuj do sljedeće
→ napuni nju. Linija je isječena na segmente koji **počinju na rubu jednog
kruga i staju na rubu sljedećeg** — nikad ne prolazi kroz krug. Krug se puni
**odozgo prema dolje** (smjer iz kojeg linija stiže). Razmak među krugovima je
**fiksna visina reda** (`min-h`), ne `space-y`. `check-spacing.mjs` pada ako se
razmaci raziđu.

### `FTR` — podnožje · [Footer.tsx](../components/Footer.tsx)

`FTR.ID` lijeva kolona · `FTR.NAV` "Stranica" · `FTR.CON` "Kontakt"
(mail → adresa → telefon → Instagram) · `FTR.BOT` donji red: copyright ·
**`FTR.EMB`** (samo web, `md+`) Kanton · **NiP logo** (bijeli, bez natpisa, 38 px, centriran na visinu grbova) · Stari Grad na centru shella,
[FooterEmblems.tsx](../components/FooterEmblems.tsx), drift kao `HERO.ID` grb na
pola puta · domena. `FTR.LINE` linija iznad donjeg reda: telefon `pb` =
2.25rem + **1,75 cm**; web `pb-12`.
Telefon: `grid-cols-[auto_auto] justify-between` — Stranica uz lijevi rub,
Kontakt uz desni, simetrično. Kontakt kolona je široka koliko njen najširi
red (email), pa je email 13 px a adresa 24ch na telefonu da kolona bude uža
i dalje od Stranice. **Ispod 360 px** email se lomi (`break-all`) — na 320 px
Stranica + Kontakt su tražili 320 px u 280 px prostora.
