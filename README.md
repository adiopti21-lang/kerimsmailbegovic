# kerimsmailbegovic.ba — prototype

Site for **Kerim Smailbegović**, Dopredsjedavajući Općinskog vijeća
Stari Grad Sarajevo (Narod i Pravda).

Next.js 15 · React 19 · Tailwind v4 · Motion · Lenis

---

## Ova verzija — Kolumne-Naslov-SemifinalVersion4

Datum: 18. 12. 2026. Baza: `Kolumne-Zastava-Citanje-SemifinalVersion3`.

**Šta je promijenjeno**

- `content/site.ts` → `columns.heading`: naslov sekcije Kolumne je sada
  "Moji autorski tekstovi, promišljanja o politici, odgovornom upravljanju i
  društvenoj zajednici." (prije: "…o politici, odgovornosti i zajednici.").
- `content/site.ts` → `columns.intro`: potpis "Srdačno, vaš Kerim." uklonjen
  (prazan string).
- `CLAUDE.md`: ažurirano pravilo za deploy (kraj kruga ide kroz `/deploy`).

**Testirano**

- `npm run build` prošao (8/8 statičkih stranica, `/kolumne/[slug]` prerenderan).
- Vercel production: status Ready, aliasirano na www.smailbegovic.ba.

**Otvoreno**

- Test na telefonu je i dalje na listi u `docs/map-otvoreno.md`.

## Verzije

Svaka verzija je svoj branch s vlastitim README-om o tome šta je promijenila.

| Branch | Šta je unijela |
|---|---|
| `V1` | Apple-style motion system |
| `Motion-Chat-Forma-V2-SemifinalVersion` | Motion, chat widget i forma za inicijative |
| `Novosti-Tekstovi-IntroDive-SemifinalVersion2` | Novosti, tekstovi, intro dive; sigurnosni paket (PR #2) |
| `Kolumne-Zastava-Citanje-SemifinalVersion3` | Kolumne: zastava BiH, linija vremena, stranica za čitanje |
| `Kolumne-Naslov-SemifinalVersion4` | Duži naslov Kolumni bez potpisa "Srdačno, vaš Kerim."; production na www.smailbegovic.ba (18. 12. 2026.) |

---

## Run it

```powershell
npm run dev
```

Then open **http://localhost:3002**

## Deploy to Cloudflare Workers

This app uses the OpenNext Cloudflare adapter; deploy the generated Worker
instead of uploading the repository or a static export:

```sh
npm run cf:preview
npm run cf:deploy
```

Set `NEXT_PUBLIC_WEB3FORMS_KEY` (or its override) in the Cloudflare build
environment before building. Runtime delivery credentials belong in Worker
secrets. See [`docs/SETUP-FORM-CHAT.md`](docs/SETUP-FORM-CHAT.md) for the
environment variable names.

---

## Photography

Both slots are filled, derived from the supplied `ks.photo1.jpg.png`:

| File | Size | Where |
|---|---|---|
| `kerim-bio.jpg` | 570×574 | Biography ("Ko sam ja") |
| `kerim-portrait.jpg` | 459×574 | Hero, right column |

`scripts/prep-portrait.mjs` regenerates both from the source: it trims the
screenshot furniture (carousel dots, letterbox strips) and cuts two different
crops so the hero and biography do not show the identical frame twice.

**The frame is format-agnostic.** `PortraitFrame` measures the image's own
aspect ratio on load and takes that shape, clamped to a sane band — so any
replacement photo, square or 4:5 or landscape, fits without re-exporting or
touching the code. Just overwrite the file.

> Resolution note: the source is only 594×607, so both crops are small. They
> are sharp at the rendered size but there is no headroom for a larger layout
> or a retina display. A higher-resolution original would be worth having.

---

## Inicijative — needs his input

Općina Stari Grad runs a **public register of councillor initiatives**, each
titled `IME PREZIME – Inicijativa za …`:

<https://starigrad.ba/?s=Inicijativa+za>

All 17 pages of results for "Smailbegović" on starigrad.ba were checked.
**No entry in that format exists under his name** — the register carries
initiatives by other councillors (Holjan, Garibija, Mekić) but none by him.

So the initiatives list ships empty. He will know what he has filed even
where the municipality has not published it. Add entries to
`initiatives.items` in [`content/site.ts`](content/site.ts):

```ts
{
  title: "Inicijativa za sanaciju stepeništa u ulici …",
  date: "14.05.2026.",
  session: "12. redovna sjednica",
  outcome: "Usvojena jednoglasno; radovi okončani u augustu 2026.",
  status: "usvojena",          // or "u proceduri"
  source: "Općina Stari Grad Sarajevo",
}
```

Until `items` has entries the list does not render at all, and the section
falls back to the verified mandate record. That is deliberate — an empty
"no initiatives filed" state on his own site would say the wrong thing.

Worth raising with him separately: if he has filed initiatives and they are
simply missing from the municipal register, that is worth chasing, because
every other councillor's are published there.

### Still needed from Kerim

- Personal biography — schooling, work before politics. The current text
  states only what is publicly verifiable and stops there.
- His initiatives — see the section above.
- Sign-off on the four Prioriteti. The *areas* are genuine council
  competences and the descriptions say what the Council actually decides;
  the emphasis is his to confirm.

---

## Content is in exactly one file

Everything lives in [`content/site.ts`](content/site.ts). No copy is
hardcoded in components.

Every figure on the page carries its source inline. Verified as of build:

| Fact | Value | Source |
|---|---|---|
| Population, Stari Grad | 36.976 | Popis stanovništva BiH 2013. |
| Mjesne zajednice | 16 | Općina Stari Grad Sarajevo |
| Council seats | 31 | Statut Općine |
| Area | 49,69 km² | Popis 2013. |
| Role | Dopredsjedavajući OV | Općina Stari Grad Sarajevo |
| Party / mandate | Narod i Pravda, od okt. 2024. | Lokalni izbori BiH 2024. |

---

## Design system

Palette **"Miljacka & Bakar"** — the river at night plus Baščaršija copper.
Blue-dominant; copper is the single warm accent, spent only on emphasis.

Tokens come in two layers, defined in [`app/globals.css`](app/globals.css):

- **Brand** (`--color-signal`, `--color-copper`, …) — fixed in both themes
- **Semantic** (`--color-surface`, `--color-body`, `--color-line`, …) —
  swapped by `[data-theme]`

Components only ever reference the semantic layer, which is what makes the
light/dark switch a token change rather than a rewrite.

Type is **Archivo** throughout, loaded with its `wdth` variable axis so
headlines run expanded (campaign-poster presence) while body text stays
normal — one superfamily, two voices, one font download. The `latin-ext`
subset is required for č ć ž š đ.

### Theme switching

Toggle sits top-right in the header. Choice persists to `localStorage`;
first visit follows the OS `prefers-color-scheme`. A blocking inline script
in `layout.tsx` applies it before first paint so there is no flash.

### Hero photograph

Baščaršija and Stari Grad seen from Trebević — the municipality itself.
Parallaxes and scales slowly against the text as you scroll.

> Photo: **Julian Nyča**, CC BY-SA 3.0, via Wikimedia Commons.
> The licence requires visible attribution; the credit renders in the hero.
> If you replace it, update `hero.backdropCredit` in `content/site.ts`.

---

## Accessibility floor

- Skip link to main content
- Visible 3px focus ring on every interactive element
- `prefers-reduced-motion` disables Lenis, parallax, reveals and the marquee
- Decorative imagery is `aria-hidden`
- Both themes meet 4.5:1 on body text
- Body text never below 15px

---

## Screenshots for design review

```powershell
node scripts/shot.mjs
```

Captures **both themes** × desktop + mobile at six scroll positions into
`.shots/`. Uses the system Chrome via `playwright-core` — no browser
download.

---

## Message relay

Questions come in through the chat widget only — the contact form was
removed so there is one inbox and one code path. See [CHATBOT.md](CHATBOT.md).
