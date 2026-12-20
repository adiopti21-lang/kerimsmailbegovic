# 7 · Brže · jeftinije · lakše — naučeno iz zahtjeva

> Dio `CLAUDE.md` (bivša sekcija 7), premješteno doslovno. Indeks šifri: [CLAUDE.md](../CLAUDE.md). Relativni linkovi idu preko `../` jer fajl živi u `docs/`.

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
| **Standing pravilo za deploy** (u `CLAUDE.md`, "6 · Komande") | Prošli put "pitaj", ovaj put "deploy odmah" — sad je zapisano pa ne trošim pitanje. |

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
