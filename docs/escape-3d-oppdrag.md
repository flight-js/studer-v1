# Oppdrag: escape room i 3D-utseende, alle fire kart, og omvisning med historien

Eieren har gitt dette oppdraget til Codex. AGENTS.md sier at Claude vanligvis tar
design og tekster, men her gjelder eierens beslutning. Resten av AGENTS.md gjelder
fullt ut (ingen push, ingen skriving til prod, ingen betalte kall, ingen
nedlastinger uten ja, ikke rør Claudes ukommitterte filer).

Start fra grenen `claude/escape-3d-start`. Den har Claudes prøveskript og denne
fila. Jobb på `codex/escape-3d`, og bruk port 3002.

## 1. Slik er escape room i dag (live på studer.no siden 14.12.2026)

- Koden ligger i `src/components/escape/`:
  - `Escape.tsx` styrer flyten.
  - `Plan.tsx` er 2D-planen i SVG, med viewBox 360 × 230. `zoomTil(rom)` er kameraet, fakkelen viser hvor eleven er, dørene svinger opp med GSAP, mørke rom tennes, og det er et minikart nede til høyre.
  - `Rute.tsx` er «Gå ruten», repetisjonen etter 1 dag, 1 uke og 1 måned.
  - `Escape.test.tsx`.
- Kartdataene ligger i `src/lib/escape/kart.ts` (`GRAV`), og serverkallene i `src/lib/escape/palass.ts`.
- Databasen er satt opp av migrasjonene `20261214120000_escape_room.sql` og `20261214180000_escape_svar.sql`. Begge er kjørt i prod.
  - Tabellen `escape_plasser` har sjekken `kart in ('grav', 'salen', 'huset', 'kaffebar')`, 4 rom per kart og 5 plasser per rom.
  - Bare `grav` har rader.
- Flyten i dag:
  1. Intro.
  2. «Legg det på plass»: kortet flyr til stedet som lyser, rom for rom.
  3. Døra: eleven husker hva som lå hvor.
  4. Neste rom, og til slutt finalen i mørket.
  5. Resultat.
  - Runden kan spilles på tid. Poengene regnes ut på serveren.
- Edge-funksjonen `scener` (KI-scener) er ikke i bruk lenger. Ikke ta den i bruk.
- **De fleste elevene bruker iPhone.** Test og optimaliser for Safari på iPhone først. Android er en veldig liten andel.

## 2. Valgt retning: forhåndsrendret 2,5D, ikke 3D i sanntid

Rommene rendres i Blender (Cycles) som ferdige bilder. Spillet glir og zoomer
mellom stedene i bildene, med SVG oppå for markører, fakkel og minikart.

Hvorfor:
- Kameraet går på skinner, så sanntids-3D gir lite ekstra.
- Bildene gir maksimal realisme uten belastning på skjermkortet i mobilen.
- Safari har en minnegrense per fane.

Vil du heller ha sanntids-3D eller en blanding, må du begrunne det med målinger
fra 390 × 844 med 4× CPU-struping før du bygger det.

### Claudes start: `scripts/escape/forkammeret.py`

- Bygger rom 1 i graven (Forkammeret) som et dukkehus sett skrått ovenfra, uten tak og uten veggen mot kameraet.
- Stedene står der `kart.ts` sier: 1 meter = 1/0,045 planenheter.
- Kjør slik:
  ```
  C:\Users\fligh\tools\blender\blender.exe -b --factory-startup -P scripts/escape/forkammeret.py -- --ut <mappe> [--prove]
  ```
  `--prove` gir 40 % oppløsning og 48 samples.
- Lager `forkammeret.png` (2400 × 1534, gjennomsiktig bakgrunn, samme forhold som planen) og `forkammeret.json` med stedene 1–5 i bildet (0–1 fra øvre venstre hjørne).
- Maskinen har Blender 5.3.1 og et RTX 4060 Ti med 8 GB. OptiX virker. En full rendring tar ca. 50 sekunder.
- Det som er svakt:
  - Alle gjenstandene er primitive former (kuler, bokser, sylindre), så løvene og statuene ser ut som leketøy.
  - Bakveggen og gulvet er tomme.
  - Lyset er flatt.
  - Ingen detaljer er historisk riktige.
- Lærdommer:
  - En volumboks for støv mørkla alt bak seg. Lag støvet som 2D-partikler i spillet i stedet.
  - Lys må ha `visible_camera = False`, ellers ses baksiden av flatelysene.
  - Kjør `bpy.context.view_layer.update()` før `world_to_camera_view`, ellers blir koordinatene feil.
  - `use_nodes` gir advarsel om at det fjernes i Blender 6.
  - HIP-advarselen i loggen er ufarlig.

## 3. Oppdraget

### 3.1 Pipeline

- Del opp i en felles modul (materialer, lys, kamera, eksport) og ett skript per kart.
- Skriptene er kilden. Ikke commit `.blend`-filer eller rå rendringer (legg mappa i `.gitignore`).
- Én kommando bygger et helt kart, for eksempel `npm run escape:render -- grav`.
- Gjør så mye som mulig deterministisk.

### 3.2 Bilder per kart

- **Oversikt:** alle fire rom og gangene som ett dukkehus, slik at dagens `zoomTil(rom)` kan zoome til hvert rom i bildet.
- **Ett bilde per rom**, med eget kamera.
- **Ett nærbilde per sted (20 per kart).** Dette er kjernen i huskepalasset: hvert sted skal være lett å kjenne igjen og lett å se for seg. Nærbildet brukes når kortet legges på plass og når døra spør.
- **Lystilstander:** mørkt rom (bare fakkel) og tent rom, så spillet kan tone over når rommet tennes. Døra lukket og åpen, enten som eget lag eller som to bilder.
- **JSON** med stedene (0–1) i hvert bilde, rommets ramme i oversikten og posisjonene til dørene.
- **Format:** AVIF med WebP som reserve, i 1× og 2×. Ikke over 4096 px på noen side.
  - `sharp` finnes allerede i `node_modules`.
  - Siden er statisk eksport (`output: "export"`), så bildene legges i `public/escape/<kart>/` uten Next-bildeoptimalisering.
- **Budsjett:**
  - høyst ca. 2 MB før første rom vises
  - høyst ca. 12 MB per kart totalt
  - neste rom forhåndslastes i bakgrunnen
  - mål minnebruken i Safari

### 3.3 Realistisk og detaljert

- Modeller gjenstandene ordentlig i Blender med `bpy`: kurver, bevels, subdivision, displacement og riktige proporsjoner. Ikke bare primitive former.
- Hvert sted skal ha en tydelig silhuett som kan leses på en iPhone-skjerm. Markøren til et sted må aldri skjules bak noe.
- Rommene skal ha rot og liv som ikke stjeler oppmerksomheten fra de fem stedene.
- Materialer:
  - Bruk prosedyriske PBR-materialer først.
  - CC0-teksturer og modeller (Poly Haven, ambientCG) bare etter at eieren har sagt ja. Oppgi filnavn, kilde, størrelse og lisens.
  - Alt som lastes ned, føres i `ASSETS_LICENSES.md`.
- KI-3D (Higgsfield) bare etter ja fra eieren, med antall kreditter oppgitt på forhånd.
- **Graven skal være tro mot KV62** (Tutankhamon) slik den er dokumentert.
  - Beskrivelsene i `escape_plasser.gjenstand` er fasiten for hvert sted.
  - Navn, rekkefølge og plassnummer i graven ligger i prod og i elevenes palasser. De skal **ikke** endres.
- **Ingen kjennetegn fra filmer, serier eller spill.** Huset skal ikke ligne Stranger Things, og kaffebaren skal ikke ligne Central Perk. Lag egne steder.
- Lys:
  - Bruk AgX og varme fakler.
  - Bruk myk refleksjonslys og tydelige lyspunkter rundt hvert sted.
  - Rommene skal være stemningsfulle uten å bli for mørke på en mobil i dagslys.

### 3.4 Alle fire kart

Graven finnes. De tre nye er `salen`, `huset` og `kaffebar`. Arbeidstankene fra
planen:
- **Salen:** museumssal med Mona Lisa, som er public domain. Tyveriet i 1911 passer med merket «tyven». Vakta vises ikke som person; stolen, lua og radioen forteller det samme.
- **Huset:** et hus i 1986.
- **Kaffebaren:** en kaffebar.

For hvert nytt kart:
1. **Foreslå først, som tekst:** de fire rommene, de fem stedene i hvert rom (`navn`, `hvor`, `gjenstand`), ruten, og historien med kilder.
2. **Vent på eierens ja** før du modellerer.
3. Legg kartet inn i `kart.ts` med samme form som `GRAV`.
4. Skriv en ny migrasjon som setter inn radene i `escape_plasser`. Eieren kjører den selv.
5. Sjekk hvordan appen velger kart, og hvilke merker som finnes i `src/lib/merker.ts`. Foreslå det som mangler.

### 3.5 Omvisning med historien, før begrepene

Den første versjonen hadde en omvisning. Se `Omvisning` i `Escape.tsx` og
`fakta` i `kart.ts` i commit `4035d37`. Den ble fjernet i `377651d` fordi teksten
ble for lang og for poetisk. Eieren vil ha den tilbake i bedre form:

- Før eleven legger begreper, kommer en omvisning gjennom hele kartet.
  - Først en kort historie. For graven: Howard Carter fant det første trinnet 4. november 1922 og så inn i forkammeret 26. november, og så videre.
  - Deretter glir kameraet rom for rom og sted for sted, med en kort setning om hver ting.
- Tekstene skal være faktiske, konkrete og korte, med setninger eleven leser på et par sekunder.
  - Ingen poetisk stil og ingen udokumenterte påstander.
  - Før kildene i commit-meldingen eller i en kildeliste i `kart.ts`.
  - Sitater med usikker ordlyd («Wonderful things») skal enten merkes eller droppes.
- Omvisningen vises automatisk første gang eleven spiller et kart. Den kan alltid hoppes over og ses igjen («Se omvisningen igjen»).
- Den teller aldri med i tiden når runden spilles på tid.
- Med `prefers-reduced-motion` hopper kameraet rett til hvert sted.

### 3.6 Begrepene: kort og lett å huske

- Når kortet legges på plass, ser eleven:
  - stedet (nærbildet)
  - begrepet med stor skrift
  - **én kort linje** med betydningen, høyst ca. 14 ord
  - ingen annen tekst enn en kort instruks
- Betydningen kommer fra `start_escape`.
  - Den bruker de håndskrevne begrepsdefinisjonene (`tema_innhold.begreper`, høyst 14 ord) når de finnes.
  - Ellers bruker den flashcardets `forklaring`, som kan være lang.
- Lag et lesende skript som teller hvor ofte forklaringen brukes, og hvor mange av dem som er for lange.
- Foreslå en løsning som ikke dikter opp nytt innhold. For eksempel: kort av forklaringen ved første setning bare i visningen, eller la `start_escape` foretrekke begreper med kort definisjon. Det siste krever en migrasjon som eieren kjører.
- Svarsjekken på døra må fortsatt sammenligne med den lagrede betydningen.

### 3.7 Inn i spillet

- Erstatt SVG-bakgrunnen med bildene. Behold SVG oppå til markører, fakkel, fokusringer og minikart.
- Behold 2D-planen som reserve hvis bildene ikke lastes.
- Kameraet:
  - Samme logikk som `zoomTil`, men over bildet.
  - Ved stedene tones det over til nærbildet.
  - Dørene: tone over eller animer et eget lag.
- Bevegelse bare med transform og opacity (se reglene i AGENTS.md), og sluttstillingen vises med en gang ved redusert bevegelse.
- «Gå ruten» (`Rute.tsx`) skal bruke de samme bildene.
- Ikke ødelegg det som allerede virker: poeng, svar på dørene, tid og toppliste.
- Test på en midlertidig `src/app/zz-*`-side med eksempeldata. Den skal ikke committes. Bruk port 3002.

## 4. Rekkefølge og stoppunkter

1. Pipelinen og Forkammeret i endelig kvalitet. **Stopp og vis eieren** bilder (oversikt, rom og 5 nærbilder), måletall og filstørrelser.
2. Resten av graven, omvisningen og innbyggingen i spillet. Vis skjermbilder i 390 × 844 og 1440 × 900.
3. Forslag til de tre nye kartene som tekst. **Stopp og vent på ja.**
4. Ett kart om gangen, hvert med egne commits og en migrasjon.

Spør eieren før:
- hver nedlasting
- betalte kreditter
- alt som skal kjøres mot prod

## 5. Sjekk før hver oppsummering

- `npx tsc --noEmit`
- `npx eslint <endrede filer>`
- `npm run test`
- `npm run build`
- Skjermbilder på mobil og PC.
- Mål filstørrelser og tid til første rom med 4× CPU-struping.

Avslutt med oppsummeringen som AGENTS.md beskriver.
