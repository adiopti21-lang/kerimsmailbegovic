# OPEN — odluke koje čekaju Farukov (ili Kerimov) odgovor

Jedino mjesto za odluke koje čekaju odgovor u ovom projektu. **Nije TODO lista** — ovdje ulazi samo pitanje na koje ne mogu odgovoriti sam.
Činjenice i zamke ostaju u [docs/map-otvoreno.md](docs/map-otvoreno.md); tamo se **ne** vodi status odluke, ovdje da.

## Pravila
1. Na početku nove sesije pročitaj ovaj fajl. Ako ima otvorenih zapisa, spomeni ih jednom linijom (broj + naslovi) i ne radi ništa na njima bez odgovora.
2. Novo pitanje: prvo provjeri postoji li već zapis; ako postoji, **ažuriraj ga**, ne dupliraj. Novi zapis dobija sljedeći broj `O-NNN`.
3. Poslije odluke: premjesti zapis u "Riješeno" s datumom i ishodom (šta je odlučeno, šta je promijenjeno, gdje). Ne briši ga.
4. Nikad ne upisuj tajne: ključeve, tokene, lozinke, privatne e-mailove i telefone, lične podatke građana.
5. Format zapisa: odluka · zašto · čeka · opcije · status/datum · izvor.

## Otvoreno

### O-001 · Obrada podataka u inicijativnoj formi (tekst + rok čuvanja)
- **Odluka:** Da li Kerim odobrava nacrt teksta o obradi podataka (`initiativeForm.privacyNotice`) i rok čuvanja od 12 mjeseci?
- **Zašto:** Pravni/GDPR okvir za građane koji šalju podatke; REQS to navodi kao uslov prije lansiranja.
- **Čeka:** Kerimovo odobrenje.
- **Opcije:** odobriti kako stoji · izmijeniti tekst · drugačiji rok.
- **Status:** otvoreno · nacrt, bez roka · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `INI.FORM`; `REQS.md` tabela "Owner-only"

### O-002 · Javni dokumenti s mogućim ličnim podacima građana
- **Odluka:** Ukloniti, anonimizirati ili ostaviti `public/Podnesene Inicijative.docx` i `public/spisak-inicijativa.pdf`?
- **Zašto:** REQS traži ručnu provjeru ličnih podataka; fajlovi su u `public/`, dakle javno dostupni.
- **Čeka:** Farukov pregled i odluka. Uklanjanje i čišćenje git historije samo uz njegovo izričito odobrenje.
- **Opcije:** ukloniti · anonimizirati · ostaviti nakon provjere · čistiti historiju.
- **Status:** otvoreno · provjera nije dokumentovana · zabilježeno 2026-12-18
- **Izvor:** `REQS.md` tabela "Owner-only"

### O-003 · Chat: koji kanal je aktivan i odgovara li čovjek
- **Odluka:** Slack ili Telegram na produkciji, i potvrda da odgovara čovjek (ne AI).
- **Zašto:** `docs/map-otvoreno.md` kaže "CHAT nema relay", a `CHATBOT.md` i `docs/SETUP-FORM-CHAT.md` opisuju relay kao izgrađen. Env varijable na produkciji nisu potvrđene u dokumentaciji.
- **Čeka:** Farukova provjera env varijabli u Vercelu + odluka o kanalu.
- **Opcije:** Telegram (preporuka u `CHATBOT.md`) · Slack. Kod bira Slack ako su oba postavljena.
- **Status:** otvoreno · kontradikcija u dokumentaciji · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `CHAT`; `CHATBOT.md`; `REQS.md` "Chat purpose"

### O-004 · Konačni Web3Forms ključ za Kerimov e-mail
- **Odluka:** Ko kreira konačni ključ i kada se prelazi s testnog.
- **Zašto:** Sada radi privremeni TEST ključ (`_OVERRIDE`); konačni je vezan za kupovinu domena.
- **Čeka:** Kerim kreira ključ ili proslijedi e-mail vlasniku; zatim se postavlja ključ, briše `_OVERRIDE` i radi redeploy.
- **Opcije:** Kerim sam kreira · Kerim prosljeđuje vlasniku.
- **Status:** otvoreno · blokirano domenom (nije potvrđeno da je kupljen) · zabilježeno 2026-12-18
- **Izvor:** `docs/SETUP-FORM-CHAT.md` sekcija 1; `docs/map-otvoreno.md` tačka `INI.FORM`

### O-005 · Inicijativna forma: kategorije i prilozi
- **Odluka:** (a) prihvatiti predložene kategorije ili tražiti zvaničnu listu od Općine; (b) kupiti Web3Forms Pro za priloge ili ostati bez njih.
- **Zašto:** Općina ne objavljuje zvaničnu listu; prilozi su isključeni (`ATTACHMENTS_ENABLED = false`) jer su Pro funkcija.
- **Čeka:** Kerimova odluka (a), odluka o plaćenom planu (b).
- **Opcije:** (a) predložene / zvanična lista · (b) bez priloga / Pro.
- **Status:** otvoreno · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `INI.FORM`

### O-006 · Prava na `HERO.BG` fotografiju i grbove
- **Odluka:** Potvrditi prava ili zamijeniti fotografiju / ukloniti grbove.
- **Zašto:** Pravni rizik objave tuđe fotografije i službenih grbova.
- **Čeka:** Potvrda nosioca prava ili odluka o zamjeni.
- **Opcije:** potvrditi · zamijeniti fotografiju · ukloniti grbove.
- **Status:** otvoreno · nepotvrđeno · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` (tačka o pravima na `HERO.BG`)

### O-007 · `NEWS`: koje od 10 vijesti ostaju
- **Odluka:** Kerim bira koje vijesti zadržava; usput: dodati "Novosti" u `HDR.NAV`?
- **Zašto:** 10 vijesti je prijedlog; IG bez prijave pokazuje samo 12 zadnjih objava (6 radnih), 4 su dopunjene sa starigrad.ba. "Novosti" u navigaciji nije traženo.
- **Čeka:** Kerimov izbor.
- **Opcije:** sve 10 · podskup · zamjena pojedinih.
- **Status:** otvoreno · prijedlog · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `NEWS`

### O-008 · `COL`: datum prve kolumne i ispravka teksta
- **Odluka:** Da li je 18. 12. 2026 ispravan datum objave; da li se ispravlja "rezutata" u 2. pasusu.
- **Zašto:** Datum je postavljen na dan objave na stranici jer ga u tekstu nije bilo; tekst je unesen doslovno.
- **Čeka:** Kerim (autor).
- **Opcije:** datum ostaviti / promijeniti; tekst ostaviti / ispraviti; opcionalno posebna OG kartica po kolumni.
- **Status:** otvoreno · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `COL`

### O-009 · Kada se skida `robots: noindex`
- **Odluka:** Ko i kada odobrava skidanje `noindex`.
- **Zašto:** Sajt je prototip dok sadržaj nije potvrđen.
- **Čeka:** Kerimovo odobrenje sadržaja.
- **Opcije:** skinuti pri objavi · ostaviti dok se sadržaj ne potvrdi.
- **Status:** `noindex` aktivan · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` tačka `robots`; `PRODUCT.md`

### O-010 · Sadržaj koji nedostaje ili je nepotvrđen
- **Odluka:** Facebook URL (`contact.social[1].url`) ili ga ukloniti; logo stranke (NiP) za tamne podloge ili ostaviti prebojenu verziju.
- **Zašto:** Polje je prazno a kontakt sekcija ga prikazuje; logo je zvanični, samo prebojen u bijelo.
- **Čeka:** Link / odgovor stranke.
- **Opcije:** dostaviti · ostaviti kako je.
- **Status:** otvoreno · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` (NiP logo; Facebook URL)

### O-011 · Telefonske sitnice (`HERO.POR`, `FTR.LINE`, chat launcher)
- **Odluka:** (a) je li puni `profile.role` u `HERO.POR` predug, treba li kraći oblik; (b) pomak `FTR.LINE` 1,75 cm samo na telefonu ili i na webu; (c) prolazno prekrivanje `HERO.MDT` trake chat launcherom prihvatljivo ili `top-only`.
- **Zašto:** Sve tri stvari su urađene po jednoj slici telefona; nijedna nije potvrđena na više uređaja.
- **Čeka:** Faruk/Kerim na pravom telefonu (`/ngrok KeraPolit`).
- **Opcije:** (a) puni / kraći · (b) samo telefon / i web · (c) prihvatiti / `top-only`.
- **Status:** otvoreno · niski prioritet · zabilježeno 2026-12-18
- **Izvor:** `docs/map-otvoreno.md` (tačke o `FTR.LINE`, `HERO.POR`, chat launcheru)

## Riješeno

_(prazno — kad se odluka donese, ovdje: `O-NNN · naslov · datum · ishod · gdje je promijenjeno`)_
