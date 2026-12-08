# Gratisplan og Premium

Fra desember 2026 er Studer gratis å bruke med konto. Premium (59 kr/mnd,
499 kr/år, 14 dager gratis med kort første gang) låser opp funksjonene som
koster oss penger hver gang de brukes.

| Gratis (innlogget)                                  | Premium                                        |
| --------------------------------------------------- | ---------------------------------------------- |
| Flashcards, quiz og sammendrag i alle temaer        | Skriveoppgaver i miniprøven, rettet av KI      |
| Miniprøve med raske spørsmål (10 stk., ~10 min)     | «Spør KI» og «Forklar med AI»                  |
| Formelmatch, også «Formelmatch med hele faget»      | Øv med egne notater                            |
| Poeng, rekker, rangeringer og skolekonkurransen     | Repetisjon av hele faget (eksamensmodus)       |
| Repetisjonen på startsiden (/repeter) og «Rapporter»| Tankekart                                      |

Premium = `har_tilgang()`: abonnement eller prøveperiode i Stripe, eller en
gave fra en venn (`gave_til`). Regelen er den samme som før; det som er
endret, er hva som krever den.

## Hvor det håndheves

Databasen (`supabase/migrations/20261208120000_gratisplan.sql`):

- Lesing av flashcards, quiz, skriveoppgaver, miniprøver og sammendrag: alle
  innloggede, for publiserte temaer. Repetisjonstemaet (slug `repetisjon`)
  krever `har_tilgang()`.
- Fasiten til skriveoppgavene er fortsatt skjult med kolonnerettigheter.
  Eleven kan lese oppgaveteksten (brukes i Premium-smakebiten), men bare
  `vurder` ser fasiten.
- `tema_innhold`: bare `sammendrag` og `formler` kan leses direkte.
  Tankekartet hentes med `hent_tankekart` (krever Premium), formlene med
  `hent_formler` (alle innloggede, også i repetisjonstemaet).
- `lagre_resultat` krever Premium bare for repetisjonstemaet.
  `start_formelmatch` krever bare innlogging.
- `rapporter`: alle innloggede kan rapportere.

Serverfunksjonene `chat`, `vurder` og `notater` sjekker fortsatt
`har_tilgang()` og svarer `{ feil: "abonnement" }` uten Premium.

Appen:

- `useTilgang()` (`src/lib/auth.tsx`) gir `premium`.
- `kreverPremium(id)` (`src/lib/pensum.ts`): egne temaer og repetisjonen.
- `src/components/Las.tsx`: `PremiumMerke`, `KreverPremium` (hel side),
  `PremiumTilbud` (kort inne på siden) og `Premiumkort` (banner).
- Miniprøven uten Premium har bare raske spørsmål; skriveoppgavene vises som
  et tilbud på start- og resultatskjermen.

## Utrulling

Migrasjonen og appen må ut samtidig: den gamle appen henter `tankekart`
sammen med `sammendrag`, og det feiler etter migrasjonen. Kjør SQL-en i SQL
Editor og publiser appen rett etterpå. Formelmatch i den gamle appen virker
hele tiden.

Testet lokalt med PGlite (gratis, Premium, gave og utlogget).
