# Forkammeret i KV62

Første godkjenningspunkt. Oversikten viser rom 1 med et utsnitt av trappen. Den skal utvides når resten av kartet er klart. Produksjonsspillet og «Gå ruten» bruker fortsatt SVG frem til neste etappe. Kartdata, poeng, tid og lagrede palasser er uendret.

## Bygg lokalt

- Kjør `npm run escape:render -- grav` fra repoet. Blender 5.3.1 ligger i `%USERPROFILE%\tools\blender\blender.exe`. Du kan også angi `BLENDER_BIN` eller legge Blender i PATH.
- Legg til `--prove` for en mindre prøve i `escape-render/prove`. Den nye prøven bruker 40 % oppløsning og 16 samples. Claudes opprinnelige `forkammeret.py` er beholdt separat som sammenligningsgrunnlag.
- Legg til `--pakk` for å kode de eksisterende lokale PNG-filene på nytt etter endring av komprimering. Kjør hele kommandoen uten flagg etter endring av modell, lys eller kamera.
- `sceneverktoy.py` håndterer geometri, materialer, Cycles, kamera og projeksjon. `grav.py` bygger scenen med fast frø og definerer utsnittene. `render.mjs` gjør om bildene til AVIF og WebP med Sharp.
- Råfiler og lokale prøvebilder ligger i `escape-render/` utenfor Git. De statiske filene ligger i `public/escape/grav/`. Ingen teksturer, modeller eller bilder er hentet utenfra.

## Bruk av bildene

`forkammeret.json` inneholder koordinater i området 0–1 med nullpunkt øverst til venstre. Bruk samme bildeflate til SVG og bilde. `oversikt.rom[1]` under `bilder` angir hjørnene på gulvet i rekkefølgen bak til venstre, bak til høyre, foran til høyre og foran til venstre. Hvert nærbilde har kun markøren for det aktuelle stedet. `rom`, `mork` og `apen` har samme kamera for overtoning.

Velg én bildekilde via `picture` med AVIF først og WebP som reserve. Bruk 1× og 2×, også på skjermer med høyere pikseltetthet. De store rombildene er 1512 × 966, og nærbildene er 1224 × 782. Behold bare aktivt bilde og eventuelt bildet som tones inn. Mål på en fysisk iPhone før utrulling.

## Tolkning og kilder

Rommet følger spillets faste plassrekkefølge og proporsjoner. Dette er en spilltolkning. Fakkellys, oppryddet plassering, avstander, fargevalg og deler av ornamentikken er kunstneriske valg. Trappen er forkortet. Ved nærbildet av vokterne er løse gjenstander foran kameraet tatt ut av bildet og rommets avskårne vegg lukket.

- [Theban Mapping Project, KV62](https://thebanmappingproject.com/sites/default/files/plans/KV62_1.pdf) for rom og forbindelser.
- [Griffith Institute, seglavtrykk](https://www.griffith.ox.ac.uk/gri/4tutseals.html) for motivet på seglene. Antall og plassering er illustrerende.
- [Carters kort 035-1](https://www-griffith.ames.ox.ac.uk/gri/carter/035-c035-1.html) og [035-2](https://www-griffith.ames.ox.ac.uk/gri/carter/035-c035-2.html) for løvesengas konstruksjon.
- [Grand Egyptian Museum, gulltronen](https://gem.eg/en/collection/artefacts/golden-throne) for kongeparet under solskiven.
- [Egypt Museum, forkammeret](https://egypt-museum.com/inside-tomb-of-tutankhamun/) for oppdelingen av vognene.
- Grand Egyptian Museum om vokterne med [nemes](https://gem.eg/en/collection/artefacts/guardian-statue-with-nemes-headcloth) og [khat](https://gem.eg/en/collection/artefacts/guardian-statue-with-khat-headdress).

## Bildebudsjett for rom 1

| Motiv | AVIF 1× | AVIF 2× | WebP 1× | WebP 2× |
|---|---:|---:|---:|---:|
| Oversikt | 21 666 | 57 772 | 34 618 | 99 222 |
| Rom | 22 213 | 61 525 | 36 814 | 107 166 |
| Fakkellys | 13 127 | 34 566 | 22 208 | 61 264 |
| Åpen dør | 22 182 | 61 564 | 36 844 | 107 354 |
| Forseglet dør | 15 723 | 46 691 | 23 510 | 66 504 |
| Løveseng | 22 452 | 60 161 | 35 798 | 97 090 |
| Gulltrone | 21 884 | 57 741 | 36 950 | 95 950 |
| Stridsvogn | 25 677 | 71 243 | 42 800 | 116 472 |
| Voktere | 18 310 | 55 566 | 28 234 | 80 066 |
| Sum i byte | 183 234 | 506 829 | 297 776 | 831 088 |

36 bildefiler og manifestet tar 1 827 355 byte på disk. Ved fire byte per piksel er én ukomprimert 2×-romflate 5,57 MiB og ett 2×-nærbilde 3,65 MiB. Dette er beregnet pikselplass. Faktisk minnebruk i Safari inkluderer blant annet dekoder, komposisjon og mellomlager og må måles separat.

## Lokal måling 14. desember 2026

Den midlertidige testsiden brukte ekte Studer-layout med eksempeldata, ett bilde og fem trykkmål. Statisk bygg ble levert på 127.0.0.1:3002 med gzip for tekst, uten mellomlager, uten nettverksstruping og med eksterne forespørsler blokkert. Tiden måles fra navigasjonsstart til dekoding og to tegningsrammer. Byte inkluderer dokumentet og innlastede ressurser ved kontrollen av markørene. På hver skjerm ble alle fem nærbilder åpnet fra riktig markør. Oversikt, mørkt rom og åpen dør ble også kontrollert.

| Motor på Windows | Skjerm | CPU | Kjøringer | Median | Byte |
|---|---|---|---:|---:|---:|
| Chrome, AVIF | 390 × 844 | 4× struping | 5 | 592 ms | 515 073 |
| WebKit, WebP | 390 × 844 | Standard | 3 | 551 ms | 555 404 |
| WebKit, WebP | 844 × 390 | Standard | 1 | 590 ms | 555 404 |
| Chrome, AVIF | 1440 × 900 | Standard | 1 | 286 ms | 515 073 |

Dette er lokale målinger av prøvevisningen. Innlogging, trafikk mot Supabase, skifte mellom flere rom og Safari på fysisk iPhone inngår ikke.
