# Faraoens grav

## Lokalt oppsett

Kjør `npm run escape:render -- grav` for hele kartet, eventuelt med `--prove` for en liten prøve eller `--pakk` for å gjenbruke råbilder. Krever Blender med Cycles. På Windows velges `%USERPROFILE%\tools\blender\blender.exe` automatisk, og `BLENDER_BIN` kan overstyre dette. Bygget trenger ingen nettressurser.

- `sceneverktoy.py` har geometri, materialer, lys, kamera og projeksjon. `grav.py` er inngangen. `kamre.py` bygger rom 2–4 og oversikten. Blender startes på nytt mellom rommene for å frigjøre grafikkminne.
- `render.mjs` validerer treffpunktene og pakker bildene. Råfiler ligger lokalt i `escape-render`. `public/escape/grav/kart.json` er indeksen til spillet. Hvert rom har et eget manifest med filnavn og byte. `kart` viser alle rom. `oversikt` er snittet ved trappa fra [første etappe](escape-forkammeret.md).
- I oversikten følger rommene og gangene grunnplanen i GRAV. I enkeltvisning er rommene brettet ut til samme bredde for at alle fem steder skal være synlige. Fakkellys, dører, innredning, farger, mønstre og avstander er illustrasjoner. Funn som lå inni hverandre står side om side. Veggscenen gjenbruker motivet på tronen. Kisten på tredje plass i Sidekammeret er lukket.
- Alle 20 navn, plassnumre og preposisjoner er bevart. Spillet og «Gå ruten» bruker samme Plan. Ved bildefeil eller treg lasting vises den gamle plantegningen. Minikartet veksler mellom rom og nærbilde. I omvisningen kan eleven velge rom og steder direkte. Vanlig spill viser omvisningen ved første besøk i nettleseren. Lagring skjer per kart når eleven hopper over eller starter runden. Tidsspill starter direkte.
- `node scripts/escape/tell.mjs` leser bare lokalt pensum. Etter avgrensningen i /escape og gruppering på minnenøkkel er det 810 aktuelle temaer inkludert utkast og 12 422 mulige kort. 190 bruker kortets forklaring, ingen av disse har mer enn 14 ord. Forventet ved én tilfeldig trekning per tema er 190 av 12 391. Dette er en beregning basert på lokalt innhold. Ved framtidige lange forklaringer bør man skrive korte definisjoner i pensum og kjøre tellingen på nytt. Svarsjekken bruker fortsatt hele den lagrede betydningen.

## Kilder til omvisningen

- [Carters journal hos Griffith Institute](https://www-griffith.ames.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html) for 4. og 26. november 1922, [Theban Mapping Project](https://thebanmappingproject.com/sites/default/files/plans/KV62_1.pdf) for romforbindelsene og [kildene til Forkammeret](escape-forkammeret.md) for de fem første stedene.
- [Carters tredje bind](https://tutankhamun.griffith.ox.ac.uk/sites/default/files/2026-03/Carter_The_Tomb_of_Tut.ankh_.amen_Volume_III.pdf) og [Murray og Nuttalls katalog](https://tutankhamun.griffith.ox.ac.uk/sites/default/files/2026-03/Murray%20Nuttall%20Handlist-ocr.pdf) for funn fra sidekammeret og skattkammeret. [The Met om senet](https://www.metmuseum.org/art/collection/search/553268) for spillebrettet.
- Egypts antikvitetsmyndigheter om [veggmaleriene](https://egymonuments.gov.eg/monuments/tomb-of-tutankhamun/) og [sarkofagen](https://egymonuments.gov.eg/en/news/gilded-coffin-of-king-tutankhamun/). [Carters andre bind](https://tutankhamun.griffith.ox.ac.uk/sites/default/files/2026-03/Carter_The_Tomb_of_Tut.ankh_.amen_Volume_II.pdf) om gravkammeret.
- Grand Egyptian Museum om [masken](https://gem.eg/en/collection/artefacts/the-golden-burial-mask-of-tutankhamun), [Anubis](https://gem.eg/ar/collection/artefacts/anubis-on-a-chest) og [kanopeskrinet](https://gem.eg/en/collection/artefacts/canopic-shrine-on-a-sledge).

## Måling 15. desember 2026

Det er 34 motiver i AVIF og WebP med to størrelser. De 136 bildefilene tar 2 732 755 byte i AVIF og 4 501 650 byte i WebP. Med seks JSON-filer er summen 7 273 490 byte. Hver besøkende trenger bare én variant per vist motiv. På skjermer til og med 480 CSS-piksler brukes den lille varianten. Maksimal bildestørrelse er 1512 × 966.

Testen brukte statisk Next-bygg med ekte spillkomponenter og lokal prøve-API på 127.0.0.1:3002. Ekstern trafikk ble blokkert. Tekst ble gzip-komprimert. Skjermen på 390 × 844 hadde pikseltetthet 3. Testen trykket gjennom introen uten lesetid. Første rom måles fra navigasjonsstart til dekoding og to tegningsrammer, inkludert to automatiserte knappetrykk. Byte er responsinnhold fra lokal server til dette tidspunktet. Det er ingen innlogging eller nettverksstruping.


| Miljø | Kjøringer | Median til oversikt | Median til første rom | Byte til første rom |
|---|---:|---:|---:|---:|
| Chrome med 4× CPU-struping | 5 | 1 529 ms | 2 108 ms | 594 879 |
| WebKit på Windows | 3 | 1 024 ms | 1 371 ms | 1 044 633 |

Bildeflyt er målt med `requestAnimationFrame` over fem stopp i Forkammeret, med omtrent 370 ms på hvert sted etter innlasting. Ett gjennomløp per miljø. Dette måler tegningstakten i nettleseren, medregnet opphold og klikk. Det måler ikke antall bilder skjermpanelet faktisk viser.

| Miljø | Skjerm | Bilder/s i snitt | 95-persentil per bilde | Bilder over 50 ms |
|---|---|---:|---:|---:|
| Chrome med 4× CPU-struping | 390 × 844 | 60 | 16,8 ms | 0 |
| Chrome | 1440 × 900 | 60 | 16,8 ms | 0 |
| WebKit på Windows | 390 × 844 | 35 | 121 ms | 11 |
| WebKit med redusert bevegelse | 844 × 390 | 26 | 151 ms | 14 |

Før tilpasningen lå stående WebKit på 10 bilder/s. Ved to intervaller over 45 ms i starten av kamerabevegelsen slås kamerakjøring og kortflyvning av i denne visningen. Denne tilpasningen slo inn på stående WebKit. Med redusert bevegelse brukes direkte bytter fra starten.

På mobil er ett dekodet rom på 756 × 483 rundt 1,39 MiB med fire byte per piksel. Et nærbilde på 612 × 391 tar rundt 0,91 MiB. Under et bytte kan spillet ha to synlige bilder og maksimalt to forhåndslastede bilder. Det tilsvarer opptil 5,58 MiB i disse fire pikselflatene på liten mobil. Dekoder, grafikkflater, nettleserens mellomlager og resten av siden kommer i tillegg. Faktisk minnebruk og flyt på fysisk iPhone må fortsatt måles i Safari. Prøv særlig alle 20 stedene etter hverandre, raske bytter fra minikartet og gjentatte flukter.
