# 5 · Provjere

> Dio `CLAUDE.md` (bivša sekcija 5), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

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
