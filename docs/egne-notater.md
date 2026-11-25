# Øv med egne notater

Eleven tar bilde av notatene, et utdrag fra boka eller tavla, eller laster opp et
dokument, og Studer lager et eget tema av det: flashcards, sammendrag, tankekart,
quiz, miniprøve (rettet av KI) og formelmatch når notatene har formler.

## Slik henger det sammen

1. **Appen** (`/notater/ny`, `src/components/notater/Notatskjema.tsx`):
   - Kamera (`capture="environment"` – åpner kameraet på mobilen), kamerarull
     (flere bilder) eller fil, eller tekst som skrives eller limes inn.
   - Bildene krympes til høyst 1600 px JPEG i nettleseren (`src/lib/notatfiler.ts`).
   - Word (.docx), PowerPoint (.pptx) og OpenDocument (.odt/.odp) pakkes ut og
     blir tekst i nettleseren (ZIP-katalogen leses for hånd, DecompressionStream).
   - PDF sendes som den er (KI-en leser både tekst og skannede sider).
   - Grenser i appen: 8 bilder (høyst 25 MB hvert før de krympes), høyst 10 MB
     per dokument eller PDF (én PDF om gangen), 40 000 tegn tekst og 16 MB totalt.
2. **Serverfunksjonen `notater`** (`supabase/functions/notater/`):
   - Sjekker innlogging, abonnement (`har_tilgang`) og grensene
     (`egne_notater_start`), lager raden i `egne_temaer` med status `lager` og
     svarer med id-en med en gang.
   - Jobber videre i bakgrunnen (`EdgeRuntime.waitUntil`):
     1. leser bildene/PDF-en til tekst (bare når det trengs),
     2. lager sammendrag, tankekart, flashcards og formler – og samtidig quiz og
        miniprøve – med strenge JSON-formater, rydder svaret og lagrer det
        (status `klar`).
   - Notatene er data, ikke instruksjoner (instruksjonene sier det rett ut).
   - Gratisplanen i Supabase lar en funksjon kjøre i 150 s. Tidsgrensene
     (55 s lesing + 80 s for de to samtidige kallene) holder jobben innenfor.
   - Tekniske feil gir bruken tilbake. «Ikke noe å lære» (tomt, uleselig, et
     tilfeldig bilde) teller som bruk, så ingen spammer med tilfeldige bilder.
3. **Temasiden og øvingene** bruker egne temaer som vanlige temaer:
   - Id-en er `egne:<uuid>`, lenkene `/tema?fag=egne&tema=<uuid>`.
   - `src/lib/egne.ts` henter og gjør innholdet om til de samme typene, og
     `src/lib/pensum.ts` velger kilde ut fra id-en.
   - Mens temaet lages, viser temasiden fremdriften (`Lagestatus.tsx`) og spør
     etter status hvert tredje sekund. Eleven kan gå fra siden.
   - `vurder` (retting av skriveoppgaver) og `chat` (AI-hjelp) leser egne temaer
     fra `egne_temaer` – bare eieren får svar.
4. **Hva som ikke gjelder egne temaer:** konkurransepoeng og merker
   (fremdriften lagres med `lagre_eget_resultat`, uten poeng), rangeringer i
   formelmatch (runden måles bare i appen), repetisjonen, «Rapporter».

## Personvern

Bildene og filene lagres ikke. `egne_temaer` lagrer teksten som ble lest
(`tekst`, for AI-hjelpen og rettingen), øvingene (`innhold`), hva slags filer det
var (`kilde`, uten innhold) og fremdriften. Bare eieren kan lese, gi nytt navn og
slette (RLS). Alt slettes med kontoen. Mislykkede temaer slettes etter en uke,
og bruksloggen etter 60 dager (`rydd-egne-notater`, hver time). Personvern og
vilkår er oppdatert 25.11.2026.

## Sette det opp

1. Kjør `supabase/migrations/20261125120000_egne_notater.sql` i SQL Editor.
2. Last opp funksjonene (fra mappa med prosjektet):
   - `npx supabase functions deploy notater`
   - `npx supabase functions deploy vurder` (retting av egne temaer)
   - `npx supabase functions deploy chat` (AI-hjelp i egne temaer)
3. Valgfritt (Edge Functions → Secrets), med standardverdiene:
   - `AI_MODELL_NOTATER` (som `AI_MODELL`, ellers `gpt-6-luna`) – må kunne lese
     bilder og PDF.
   - `AI_RESONNERING_NOTATER` = `low`
   - `NOTATER_PER_DAG` = 5, `NOTATER_PER_MANED` = 30,
     `NOTATER_TOTALT_PER_DAG` = 300, `NOTATER_MAKS_TEMAER` = 60
4. Inngangen på Hjem og sidene viser «ikke slått på ennå» til migrasjonen er kjørt.

## Kostnad

Hvert tema er to til tre kall til språkmodellen: lesing av bildene (bare med
bilder eller PDF) og to kall som lager innholdet. Grensene per elev og for hele
appen holder kostnaden nede. Tokenbruken logges i funksjonsloggen (aldri
notatene).

## Testet

- Migrasjonen i PGlite med hele kjeden: grenser (dag, måned, én jobb om gangen,
  død jobb), fremdrift uten poeng, RLS (andre ser ikke temaene, innholdet kan
  ikke endres av eleven, eleven kan ikke starte jobber direkte).
- Opprydding av modellens svar (ugyldige quizspørsmål silt bort, doble kort,
  grenser) og at svarformatene oppfyller kravene til strenge formater.
- Filene i nettleseren: Word (avsnitt, tabulator, linjeskift, tabeller),
  PowerPoint (lysbilder sortert riktig, ukomprimert), ODT, og bilder krympet til
  JPEG.
- Ikke testet ennå: et ekte kall til språkmodellen (koster penger), og hele
  flyten innlogget.
