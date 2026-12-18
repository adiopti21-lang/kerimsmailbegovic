# V1 — Motion system (Apple-style)

Verzija koja uvodi jedinstven sistem kretanja preko cijele stranice. Do sada je
sve animirano išlo kroz jednu krivu `cubic-bezier(0.22, 1, 0.36, 1)` s fiksnim
trajanjem — tačno za koreografiju (intro, scroll reveal), pogrešno za sve što
prst dotakne, jer se tween s fiksnim trajanjem ne može uhvatiti u letu ni
preusmjeriti bez vidljivog šava.

Deployano na Vercel prije ovog commita. Stanje odgovara onome što je bilo live.

---

## Novo

### `lib/motion.ts` — motion tokeni
Jedno mjesto za sve vrijednosti. Springovi su izraženi kao Appleov par
(damping ratio + response) preslikan na Motionov `{ bounce, duration }`:

| Token | Za što | Ponašanje |
|---|---|---|
| `SPRING_UI` | otvaranja/zatvaranja bez zamaha | kritično damped, bez overshoota |
| `SPRING_SHEET` | sheetovi i drawer-i | stiže brže, smije malo preskočiti |
| `SPRING_TRACK` | ono što korisnik drži ili je upravo pustio | prati momentum |
| `EASE_EXPO` | koreografija (intro, reveal) | projektna expo kriva, ostaje tween |
| `REVEAL` | tri reveal tiera | heading / body / grid |

Tracking i `--press-scale` polovina sistema živi u `app/globals.css` — mijenjaju
se u paru.

### `components/Reveal.tsx` — reveal tierovi
Ranije je svaki reveal bio `y: 28 / 750ms / expo`, tridesetak elemenata duboko,
pa je cijela stranica imala jedan tempo i ništa se nije moglo naglasiti jer je
sve već bilo naglašeno. Sada tri tiera: heading putuje najmanje, body ga prati,
grid je najsporiji i nosi stagger. `tier` je preferirani prop; eksplicitni
override ostaje za izuzetke.

### `components/MaskReveal.tsx`
Tip koji se izdiže iza vlastite ivice — idiom koji je već postojao u
`Hero.tsx` (svaka riječ u `overflow-hidden` spanu, translate iz 108%), izvučen
i namjerno primijenjen samo još na četiri broja u `Stats`. To su jedini drugi
veliki numerali na stranici, dakle jedino mjesto gdje je mask reveal čitljiv a
ne kićen.

### `components/RuleTick.tsx`
Hairline s bakrenim tickom koji razdvaja svaku veću sekciju sada se **iscrtava**
umjesto da se pojavi. Tick vodi, linija ide za njim, lijevo → desno. Oba s
lijevim origin-om namjerno: crtanje iz centra čita se kao dekoracija, crtanje s
margine kao konstrukcija.

### `components/SectionDim.tsx`
Svijetla sekcija se povlači dok dolazi tamna (Biografija → Prioriteti). Appleova
formulacija je "dim to focus". Konzervativno: maksimum 0.38 i samo preko zadnjeg
dijela sekcije. Postavljen unutar svijetle sekcije jer Prioriteti imaju
`overflow-hidden` za svoj lattice.

---

## Promijenjeno

- **`components/Marquee.tsx`** — traka sada reagira na scroll velocity umjesto da
  ide na tajmer. Smjer prati scroll; brzina se dodaje preko izglađene velocity
  vrijednosti (`clamp:false`, da jak flick smije proći mapirani maksimum).
  Hover je i dalje parkira — imena su tu da se čitaju. Modulo je vlastiti jer JS
  `%` čuva predznak.
- **`components/ChatWidget.tsx`** — ispod `sm` bottom sheet, iznad corner
  popover; drag, origin i ulaz se razlikuju. Dodan focus trap, dismiss klikom
  van, animirana visina između koraka. Izlaz je asimetričan: nadolje je put
  van. Otpuštanje sudi po **velocity**, ne po poziciji.
- **`components/ThemeToggle.tsx`** — View Transitions wipe: nova tema se
  upisuje kao krug koji raste iz samog dugmeta. Klasa scope-uje keyframe da
  buduće view tranzicije ne naslijede wipe. Chrome/Edge/Safari imaju API;
  Firefox još ne — tip je deklarisan lokalno.
- **`app/globals.css`** — tracking tokeni, `--press-scale`, prateći dio motion
  sistema (+205 linija).
- **`components/intro/*`** — `IntroExperience`, `IntroScene`, `CrestDiamond`
  prebačeni na tokene iz `lib/motion.ts`.
- **Reveal sweep** — `Biography`, `Contact`, `Header`, `Hero`,
  `InitiativeJourney`, `Initiatives`, `OfficialSources`, `Priorities`,
  `SectionHeading`, `Stats` prebačeni na tierove.

---

## Reduced motion
Svaki novi komponent poziva `useReducedMotion()` i gasi kretanje umjesto da ga
skraćuje.

## Prvo za skidanje
`SectionDim` — jedina promjena koja mijenja kako postojeći sadržaj *izgleda*, a
ne kako se kreće. Ako se čita kao bug a ne kao dubina, ide prva.
