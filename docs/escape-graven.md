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

De 34 motivene har to størrelser i både AVIF og WebP. De 136 bildefilene tar 3 766 732 byte i AVIF og 6 062 178 byte i WebP. Med seks JSON-filer er summen 9 868 008 byte.

Målt med [samme oppsett som de tre andre kartene](escape-kartforslag.md#lastetid-og-bildeflyt) og én kjøring per miljø. Tiden gjelder første rom etter to automatiske klikk. Bildeflyten gjelder de fem stoppene i Forkammeret. P95 og antall intervaller over 50 ms er målt mellom tegningsrammer i nettleseren.

| Miljø og skjerm | Til rom 1, byte | Fra navigasjon | Fra start av omvisning | Bilder/s | P95 | Over 50 ms |
|---|---:|---:|---:|---:|---:|---:|
| Chrome 4×, 390 × 844 | 626 270 | 1 593 ms | 93 ms | 60 | 16,8 ms | 0 |
| Chrome, 1440 × 900 | 817 989 | 849 ms | 69 ms | 60 | 16,8 ms | 0 |
| WebKit, 390 × 844 | 691 007 | 1 554 ms | 312 ms | 43 | 110 ms | 12 |
| WebKit med redusert bevegelse, 844 × 390 | 691 007 | 1 527 ms | 300 ms | 44 | 65 ms | 11 |

WebKit gikk over til direkte bytter i stående format. Med redusert bevegelse brukes direkte bytter fra starten.

På mobil tar ett dekodet rom på 756 × 483 rundt 1,39 MiB ved fire byte per piksel. Et nærbilde på 768 × 491 tar rundt 1,44 MiB. Med to synlige bilder og to forhåndslastede bilder kan tre nærbilder og ett rom kreve omtrent 5,71 MiB. Dekoder, grafikkflater, nettleserens mellomlager og resten av siden kommer i tillegg. Flyt og minnebruk på fysisk iPhone må fortsatt måles i Safari. Prøv særlig alle 20 stedene etter hverandre, raske bytter fra minikartet og gjentatte flukter.
