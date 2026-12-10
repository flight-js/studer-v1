# Gratisplan og Premium

Fra desember 2026 er Studer gratis å bruke med konto. Premium (59 kr/mnd,
499 kr/år, 14 dager gratis med kort første gang) låser opp funksjonene som
koster oss penger hver gang de brukes.

| Gratis (innlogget)                                   | Premium                                         |
| ---------------------------------------------------- | ----------------------------------------------- |
| Flashcards, quiz og sammendrag i alle temaer         | Miniprøven (raske spørsmål + skriveoppgaver)    |
| Formelmatch og begrepmatch, også med hele faget      | «Spør KI» og «Forklar med AI»                   |
| Poeng, rekker, rangeringer og skolekonkurransen      | Øv med egne notater                             |
| Repetisjonen på startsiden (/repeter) og «Rapporter» | Repetisjon av hele faget (eksamensmodus)        |
|                                                      | Tankekart                                       |
|                                                      | 50 % ekstra poeng til belønninger (ikke rangeringer) |

Premium = `har_tilgang()`: abonnement eller prøveperiode i Stripe, eller en
gave fra en venn (`gave_til`). Regelen er den samme som før; det som er
endret, er hva som krever den.

Endret 8. desember 2026 (`20261208150000_premium_begrepmatch.sql`): hele
miniprøven ble Premium, Premium fikk poengbonus, og begrepmatch kom til.

## Hvor det håndheves

Databasen (`supabase/migrations/20261208120000_gratisplan.sql`):

- Lesing av flashcards, quizspørsmål og sammendrag: alle innloggede, for
  publiserte temaer. Spørsmål som bare er i miniprøven (`i_quiz = false`) og
  skriveoppgavene krever `har_tilgang()`. Repetisjonstemaet (slug
  `repetisjon`) krever `har_tilgang()`.
- Fasiten til skriveoppgavene er fortsatt skjult med kolonnerettigheter; bare
  `vurder` ser den.
- `tema_innhold`: bare `sammendrag` og `formler` kan leses direkte.
  Tankekartet hentes med `hent_tankekart` (krever Premium), formlene med
  `hent_formler` og begrepene med `hent_begreper` (alle innloggede, også i
  repetisjonstemaet).
- `lagre_resultat` krever Premium for repetisjonstemaet og for miniprøven.
  `start_formelmatch` (begge modusene) krever bare innlogging.
- Poengbonus: `gi_poeng` legger til en rad med grunn `premium` (50 % av
  dagsbonus + øvingspoeng, avrundet) når eleven har Premium. Raden teller i
  saldoen, men ikke i rangeringene, dagstaket, rekka eller «denne uka».
- `rapporter`: alle innloggede kan rapportere.

Serverfunksjonene `chat`, `vurder` og `notater` sjekker fortsatt
`har_tilgang()` og svarer `{ feil: "abonnement" }` uten Premium.

Appen:

- `useTilgang()` (`src/lib/auth.tsx`) gir `premium`.
- `kreverPremium(id)` (`src/lib/pensum.ts`): egne temaer og repetisjonen.
- `src/components/Las.tsx`: `PremiumMerke`, `KreverPremium` (hel side),
  `PremiumTilbud` (kort inne på siden) og `Premiumkort` (banner).
- `useOvingsinnhold(..., { premium })` gjør en øving alltid Premium
  (miniprøven viser låsesiden uten). Miniprøvekortet på temasiden er låst.
- Poengvarselet viser Premium-bonusen ved siden av poengene
  (`premiumBonus` i `src/lib/konkurranse.ts`, samme regning som databasen).

## Begrepmatch

Formelmatch med begreper (`/begreper`, `Formelmatch` med `modus="begrep"`).
Et begrep kobles med en kort, faglig definisjon (høyst 14 ord og 95 tegn) som
eleven kan bruke når begrepet skal forklares på en prøve eller muntlig.

- Innhold: `begreper: [{ begrep, kort }]` i temafilen, skrevet for hånd fra
  desember 2026 (brukeren foretrekker det framfor KI). `npm run content:begreper -- <fag>`
  (KI, se `scripts/lag-begreper.mjs`) finnes fortsatt.
  Bare begreper fra temaets flashcards; forklaringer som er for lange eller
  røper begrepet, forkastes (`kortForklaringFeil` i `scripts/lib/pensum-rader.mjs`,
  også sjekket av `content:check`).
- Importen legger dem i `tema_innhold.begreper` og `temaer.antall_begreper`.
  Repetisjonstemaet får begrepene fra alle temaene.
- Temasiden viser begrepmatch bare når temaet har minst tre begreper.
- Egen toppliste og rekord (`formelmatch_runder.modus = 'begrep'`), 10 poeng
  per runde som formelmatch.

## Utrulling

Migrasjonen og appen må ut samtidig: den gamle appen henter `tankekart`
sammen med `sammendrag`, og det feiler etter migrasjonen. Kjør SQL-en i SQL
Editor og publiser appen rett etterpå. Formelmatch i den gamle appen virker
hele tiden.

`20261208150000_premium_begrepmatch.sql` må kjøres FØR den nye appen
publiseres (appen henter `antall_begreper`). Appen som er ute, virker også
etter migrasjonen. Begreper importeres med `content:import` etter migrasjonen.

Testet lokalt med PGlite (gratis, Premium, gave og utlogget).
