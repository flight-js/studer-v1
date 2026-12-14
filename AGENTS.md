<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Studer: for alle agenter (Codex og Claude)

Gjelder alle agenter som jobber her. Claude leser denne fila via `CLAUDE.md`, og Codex leser den direkte. Eieren bestemmer. Spør heller enn å gjette når noe er uklart.

## Hva Studer er

Studer (studer.no) er en norsk øvingsapp for elever på 8.–10. trinn og videregående. Den har 83 fag og rundt 800 temaer etter LK20. Per tema finnes:

- flashcards, quiz og sammendrag
- miniprøve med skriveoppgaver som rettes av KI
- formelmatch og begrepmatch
- tankekart
- escape room: et huskepalass i Faraoens grav
- repetisjon av hele faget
- «Øv med egne notater»
- studiemetoder (Pomodoro, Blurting, Feynman)
- konkurranse med poeng, rangeringer og merker

Gratisplanen gir øving. Premium (Stripe) gir miniprøve, KI-hjelp og mer.

## Stack og repo

- Next.js 16.3.6 med `output: export` (statisk side), React 19.2, Tailwind 4.3, GSAP og Lenis.
- Supabase:
  - Postgres med RLS. Elevene leser bare egne rader, og all skriving går gjennom `security definer`-funksjoner.
  - Edge-funksjoner i Deno ligger i `supabase/functions`.
  - Migrasjonene ligger i `supabase/migrations`.
- Vercel deployer fra `main`.
- Arbeidsgrenen er `utkast-november` i worktreen `studer-ui-utkast`, og den pushes som `utkast-november:main`.
- Innhold ligger som JSON per tema i `content/<trinn>/<fag>/`. Skriptene i `scripts/` sjekker innholdet og lager det.
- Windows 10, Node 26, PowerShell og Git Bash.
- Det finnes ingen automatiske tester ennå. Sjekkene er:
  - `npx tsc --noEmit`
  - `npx eslint <filer>`
  - `npm run build`
  - `npm run content:check`

## Kodestil

- Alt eleven ser, skal være på norsk bokmål: kort, konkret og vennlig.
- Variabelnavn og kommentarer er også på norsk (`hentPalass`, `svarDor`, `rom`, `plass`). Følg stilen i fila du er i.
- Bruk designtokens fra `src/app/globals.css`, og ikke lag et nytt fargesystem ved siden av:
  - `natt`, `natt-hevet`, `natt-linje`, `lampe`, `merke`, `pa-merke`
  - `.fs-natt` gir mørke flater med lys tekst
  - hovedknapper har `trykk trykk-gul bg-merke text-pa-merke hover:bg-merke-dark`
- `globals.css` har CRLF-linjeskift. Behold dem.
- Lys og mørk modus styres av `data-tema` på `<html>`. Ikke bruk `light-dark()` i CSS.
- Bevegelse (flytting, skalering, rotasjon) skjer med `transform`, aldri med `width`, `height`, `top`, `left` eller `margin`. Unntak: trekkspill (`::details-content`) kan animere høyden.
- Dette er også lov, og er en del av Studers uttrykk. Ikke bytt dem ut med toninger: fargeoverganger på hover og fokus, skyggen i trykkeffekten (`.trykk`), `stroke-dashoffset`/`stroke-dasharray` som tegner opp små SVG-er (ringer, kvister, escape-ruta, katana-glansen), `clip-path`, `background-size` i merkepennen og `filter` på små elementer (regnbueflammen).
- Med `prefers-reduced-motion` vises sluttstillingen med en gang.
- Tilgjengelighet: ekte knapper, synlig fokus og `aria-live` der svar gir tilbakemelding.

## Harde regler (ingen unntak)

1. **Aldri skriv til produksjon.**
   - Ikke kjør migrasjoner, `content:import`, `content:seed` eller SQL som skriver, mot Supabase.
   - Ikke deploy edge-funksjoner uten at eieren har sagt ja.
   - Lag SQL-en eller kommandoen, og skriv at eieren må kjøre den.
2. **Git:**
   - Aldri push eller merge til `main` uten at eieren har sagt ja til akkurat de commitene.
   - Ikke bruk `--amend` eller `git stash` uten navn. Stash-lista deles mellom alle worktreene.
   - Ikke skriv tillegg om hvem som har skrevet commiten.
3. **Commit aldri disse filene:**
   - `.env.local` og `next-env.d.ts`
   - `begreper-*.sql` og `begreper-sammenligning.html`
   - midlertidige testsider i `src/app/zz-*`
4. **Hemmeligheter:** aldri skriv ut, logg, commit eller be om nøkler. Eieren legger dem inn selv.
5. **Ingen betalte API-kall** (KI, bilde, 3D) uten at eieren har sagt ja først.
6. **Ærlig innhold:**
   - Ingen falsk hastverk og ingen udokumenterte påstander om karakterer eller resultater.
   - Ikke skriv at elever kan kjøpe de eksklusive tingene (Sakura, katana, Studer-teamet).
   - Eieren foretrekker håndskrevne faglige tekster. Ikke masseproduser innhold med KI.
7. **Ikke legg til ting i «Nytt i Studer»** (`src/components/Nyheter.tsx`) uten at eieren ber om det.
8. **Prosesser:**
   - Start, stopp eller drep bare prosesser du har startet selv.
   - Claudes utviklingsserver bruker port 3001, og Codex sin bruker 3002.

## Arbeidsdeling

Oppgavene deles etter hva som passer hvor.

**Codex tar** avgrensede oppgaver som kan sjekkes med kommandoer og kan gå i bakgrunnen:
- tester (Vitest for ren logikk i `src/lib`)
- SQL-tester mot migrasjonene i en lokal database, aldri prod. Viktigst er RLS, `gi_poeng` og funksjonene til escape room.
- kodegjennomgang av commitene til Claude, der målet er å finne bugs, ikke å rette på stilen
- ytelse: buntstørrelse, re-rendringer og bilder, målt før og etter
- mekaniske sveip over mange filer: typer, død kode og tilgjengelighetsfeil
- skript i `scripts/` som bare leser

**Claude tar:**
- grensesnitt, design og animasjoner, som må sjekkes i nettleseren
- alt som rører prod via tilkoblingene til Supabase og Vercel (lesing, og deploy når eieren har sagt ja)
- faglig innhold og tekster til elevene
- commit og push til `main` sammen med eieren

## Slik unngår vi å tråkke på hverandre

1. **Codex jobber i sin egen worktree ved siden av `studer-ui-utkast`.** Opprett den slik, og kjør `npm ci` i den nye mappa:
   ```
   git -C ../studer-ui-utkast worktree add ../studer-codex -b codex/<kort-navn> utkast-november
   ```
   Hver oppgave får sin egen gren (`codex/tester-lib`, `codex/sql-tester` og så videre). Commit ofte, med korte norske meldinger.
2. **Ikke rør filer som har ukommitterte endringer i `studer-ui-utkast`.** Der jobber Claude. Sjekk først med `git -C ../studer-ui-utkast status --short`. Trenger du en endring i en slik fil, skriv det i oppsummeringen i stedet.
3. **Merging:** Claude ser grenene direkte med `git log` og `git diff`, fordi worktreene deler repo. Claude gjennomgår dem, og eieren bestemmer hva som merges.
4. **Avslutt hver oppgave med en kort oppsummering:**
   - hva du endret (filer og commits)
   - hvilke kommandoer du kjørte, og resultatet
   - hva som gjenstår
   - hva eieren eller Claude må gjøre
