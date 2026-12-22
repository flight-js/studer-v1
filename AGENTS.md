<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Studer: for alle agenter (Codex og Claude)

Gjelder alle agenter som jobber her. Claude leser denne fila via `CLAUDE.md`, og Codex leser den direkte. Eieren bestemmer. Spør heller enn å gjette når noe er uklart.

## Hva Studer er

Studer (studer.no) er en norsk øvingsapp for elever på 8.–10. trinn, videregående og påbygg. Den har 88 fag og 810 temaer etter LK20, og ett repetisjonstema per fag i tillegg. Fagene står i `content/katalog.json`. De fleste elevene bruker iPhone, så test mobil og Safari først. Studer har:

- flashcards, quiz og sammendrag
- miniprøve med skriveoppgaver som rettes av KI
- formelmatch og begrepmatch
- tankekart
- escape room: huskepalasser i fire kart (Faraoens grav, Museet i Paris, Huset i 1986 og Kaffebaren)
- repetisjon av hele faget
- «Øv med egne notater»
- studiemetoder (Pomodoro, Blurting, Feynman)
- konkurranse med poeng, rangeringer og merker

Gratisplanen gir øving. Premium (Stripe) gir blant annet miniprøve, KI-hjelp, tankekart, egne notater, studiemetoder og escape room. Reglene står i `docs/gratisplan.md`.

## Stack og repo

- Next.js 16.3.6 med `output: export` (statisk side), React 19.2, Tailwind 4.3, GSAP og Lenis.
- Supabase:
  - Postgres med RLS. Elevene leser bare egne rader, og all skriving går gjennom `security definer`-funksjoner.
  - Edge-funksjoner i Deno ligger i `supabase/functions`. De deployes for seg og følger ikke med når `main` pushes.
  - Migrasjonene ligger i `supabase/migrations`. Eieren kjører dem i SQL Editor, så historikken i Supabase stopper ved `20260930201321` selv om de senere er kjørt. Sjekk om tabellen eller funksjonen finnes i stedet for å stole på historikken, og ikke bruk `supabase db push`.
  - Appen går mot prod også lokalt (`src/lib/supabase.ts`). En innlogget test skriver derfor ekte rader.
- KI-en i appen er OpenAI (`gpt-6-luna` som standard), ikke Claude. Instruksjonene ligger i `prompt.ts` i hver Edge-funksjon.
- Vercel deployer fra `main`.
- Innhold ligger som JSON per tema i `content/<trinn>/<fag>/`. Skriptene i `scripts/` sjekker innholdet og lager det.
- Sjekkene er:
  - `npx tsc --noEmit` (kjør `npx next typegen` først i en fersk klone, ellers mangler `LayoutProps`)
  - `npx eslint <filer>`
  - `npm test` (Vitest, `*.test.ts` og `*.test.tsx` ved siden av koden)
  - `npm run test:sql` når du endrer migrasjoner (lokal PGlite, rører aldri prod)
  - `npm run content:check` når du endrer innhold
  - `npm run build`

## Hvor du jobber

**På eierens PC** (Windows 10, Node 26, PowerShell og Git Bash): Arbeidsgrenen er `utkast-november` i worktreen `studer-ui-utkast`, og den pushes som `utkast-november:main`.

**I en skyøkt** (Claude Code på nett eller mobil, Linux):
- Worktreene, `utkast-november` og `.env.local` finnes ikke her. Start fra `main`, og jobb på grenen økten har fått.
- Kjør `npm ci` først.
- Push arbeidsgrenen når du er ferdig, for containeren blir slettet. `main` krever fortsatt et ja fra eieren.
- Upushet arbeid på PC-en er usynlig herfra. Minn eieren på å hente endringene inn i `utkast-november` før arbeidet fortsetter der.
- Eieren følger ofte med fra mobilen. Vis endringer i grensesnittet med skjermbilder i mobilbredde.

## Kodestil

- Alt eleven ser, skal være på norsk bokmål: kort, konkret og vennlig.
- Variabelnavn og kommentarer er også på norsk (`hentPalass`, `svarDor`, `rom`, `plass`). Følg stilen i fila du er i.
- Bruk designtokens fra `src/app/globals.css`, og ikke lag et nytt fargesystem ved siden av:
  - `natt`, `natt-hevet`, `natt-linje`, `lampe`, `merke`, `pa-merke`
  - `.fs-natt` gir mørke flater med lys tekst
  - hovedknapper har `trykk trykk-gul bg-merke text-pa-merke hover:bg-merke-dark`
- Git lagrer alle tekstfiler med LF, men på Windows kan arbeidskopien ha CRLF (blant annet `globals.css`). Behold linjeskiftene fila har der du jobber.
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
5. **Ingen betalte API-kall** (KI, bilde, 3D) uten at eieren har sagt ja først. Det gjelder også `npm run ai:*` og `content:skriv`, `content:repetisjon`, `content:formler`, `content:begreper`, `content:alternativer` og `content:niva`, som bruker `AI_API_KEY`.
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
- SQL-tester mot migrasjonene i en lokal database (`scripts/sql`), aldri prod. Viktigst er RLS, `gi_poeng` og funksjonene til escape room.
- kodegjennomgang av commitene til Claude, der målet er å finne bugs, ikke å rette på stilen
- ytelse: buntstørrelse, re-rendringer og bilder, målt før og etter
- mekaniske sveip over mange filer: typer, død kode og tilgjengelighetsfeil
- skript i `scripts/` som bare leser

**Claude tar:**
- grensesnitt, design og animasjoner, som må sjekkes i nettleseren
- alt som rører prod via tilkoblingene til Supabase og Vercel (lesing, og deploy når eieren har sagt ja)
- faglig innhold og tekster til elevene
- commit og push til `main` sammen med eieren

## Slik unngår vi å tråkke på hverandre (på PC-en)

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
