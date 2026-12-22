# Fremdrift: studieinnhold

Status for arbeidet med å lage innhold til alle 88 fag (84 på 8. trinn–Vg3 og 4 på påbygg), og hvordan man fortsetter.

## Ferdig (lastet inn i Supabase, publisert som utkast)

| Fag | Temaer |
| --- | --- |
| Kjemi 1 (vg2) | 11 |
| Matematikk 8, 9, 10 | 8 + 8 + 9 |
| Norsk 8, 9, 10 | 7 + 7 + 7 |
| Engelsk 8, 9, 10 | 6 + 6 + 7 |
| Naturfag 8, 9, 10 | 7 + 7 + 6 |
| Samfunnsfag 8, 9, 10 | 7 + 7 + 7 |
| KRLE 8, 9, 10 | 6 + 6 + 7 |
| Engelsk fordypning 8, 9, 10 | 5 + 5 + 5 |
| Tysk, fransk, spansk 8, 9, 10 | 6 per trinn (54) |
| Arbeidslivsfag 8, 9, 10 | 4 + 4 + 4 |
| Utdanningsvalg 9, 10 | 4 + 4 |
| Norsk Vg1 | 9 |
| Matematikk 1P, 1T | 8 + 9 |
| Engelsk Vg1 | 9 |
| Naturfag Vg1 | 11 |
| Geografi Vg1 | 7 |
| Samfunnskunnskap Vg1 | 12 |
| Tysk, fransk, spansk Vg1 (nivå II) | 6 per språk (18) |
| Kinesisk Vg1 (nivå I) | 6 |
| Norsk Vg2 | 8 |
| Historie Vg2 | 9 |
| Matematikk 2P | 7 |
| Tysk, fransk, spansk Vg2 (nivå II) | 6 per språk (18) |
| Kinesisk Vg2 (nivå I) | 6 |
| Fysikk 1 | 10 |
| Biologi 1 | 11 |
| Geofag 1 | 10 |
| Matematikk R1 | 11 |
| Matematikk S1 | 11 |
| Informasjonsteknologi 1 | 11 |
| Teknologi og forskningslære 1 | 9 |
| Sosiologi og sosialantropologi | 13 |
| Historie og filosofi 1 | 12 |
| Politikk og menneskerettigheter | 12 |
| Rettslære 1 | 10 |
| Psykologi 1 | 15 |
| Markedsføring og ledelse 1 | 14 |
| Entreprenørskap og bedriftsutvikling 1 | 12 |
| Samfunnsøkonomi 1 | 14 |
| Norsk (Vg3) | 12 |
| Historie (Vg3) | 14 |
| Religion og etikk | 16 |
| Historie og filosofi 2 | 13 |
| Kjemi 2 | 13 |
| Fysikk 2 | 11 |
| Biologi 2 | 11 |
| Geofag 2 | 11 |
| Matematikk R2 | 15 |
| Matematikk S2 | 13 |
| Rettslære 2 | 12 |
| Psykologi 2 | 12 |
| Sosialkunnskap | 13 |
| Markedsføring og ledelse 2 | 13 |

Hele ungdomstrinnet er ferdig.

Hele Vg1 er ferdig.

Hele Vg2 er ferdig.

Hele Vg3 er ferdig. **Alle 88 fag har innhold**, medregnet påbygg og økonomistyring (egne avsnitt under).

**Fremmedspråk nivå I (FSP01-04 KV965)**, samme slugs for tysk, fransk og spansk (`_fag.json` er laget). Forklaringer på norsk, eksempler og flashcard-termer på målspråket:

- **8**: hilsener-og-presentasjon (2, 6), tall-og-tid (6, 1), familie-og-venner (3, 5), skole-og-fritid (2, 3), grammatikk-grunnlag (6), land-og-kultur (8, 9)
- **9**: mat-og-drikke, hjemmet-og-hverdagen, byen-og-veibeskrivelse, klaer-og-handel, fortid, hoytider-og-tradisjoner
- **10**: reise-og-ferie, helse-og-kropp, framtid-og-planer, ungdom-og-medier, kunst-og-kultur, miljo-og-samfunn

Alle ferdige.

## Arbeidsflyt per fag

```bash
node scripts/innhold/maal.mjs SAF01-05 KV1151                       # les kompetansemålene
node scripts/innhold/nyfag.mjs 8 samfunnsfag-8 SAF01-05 KV1151 slug1 slug2 …   # lag _fag.json
# skriv content/<trinn>/<fag>/NN-<slug>.json, ett tema per fil (se types.ts)
node scripts/check-content.mjs 8/samfunnsfag-8                        # valider
node scripts/innhold/balanser.mjs <fil>                               # ved skjev fordeling av riktig svar
node scripts/innhold/engquotes.mjs content/<trinn>/<fag>              # engelskfag: «» → “”
node scripts/import-supabase.mjs --publiser-utkast samfunnsfag-8      # last inn
```

Til slutt: kjør `node scripts/check-content.mjs` uten filter (skriver full GJENNOMGANG.md) og `node scripts/build-seed.mjs`.

Mal per tema: sammendrag 330–420 ord (`##`-titler, `- `-lister, `**fet**`), 15 flashcards, 10 quiz (4 alternativer, riktig svar spredt på A–D), tankekart med 4–5 greiner, miniprøve med 8 quizRefs + 7 ekstra (4 sant/usant + 3 flervalg), 15 minutter, status «utkast» (eller «sjekkes» med merknader ved tall/fakta som kan endre seg). Forklaringer starter aldri med «Riktig». Bokmål; engelskfag skrives på engelsk.

## Gjeldende læreplaner (høsten 2026) og kompetansemålsett

Kompetansemålene ligger i `scripts/innhold/lk20/` (hent flere med `lk20-hent.mjs`).

| Fag i katalogen | Plan | Sett |
| --- | --- | --- |
| norsk-8/9/10 | NOR01-08 | KV1110 |
| matematikk-8/9/10 | MAT01-06 | KV1027 / KV1028 / KV1029 |
| engelsk-8/9/10 | ENG01-06 | KV1033 |
| engelsk-fordypning-8/9/10 | ENG03-02 | KV13 (etter 10. trinn) |
| naturfag-8/9/10 | NAT01-05 | KV1078 |
| samfunnsfag-8/9/10 | SAF01-05 | KV1151 |
| krle-8/9/10 | RLE01-04 | KV1145 |
| tysk/fransk/spansk-8/9/10 | FSP01-04 | KV965 (nivå I) |
| arbeidslivsfag-8/9/10 | ARB01-03 | KV107 |
| utdanningsvalg-9/10 | UTV01-03 | KV106 |
| norsk-vg1 / vg2 / vg3 | NOR01-08 | KV1113 / KV1112 / KV1114 |
| matematikk-1p | MAT08-01 | KV31 |
| matematikk-1t | MAT09-02 | KV979 |
| engelsk-vg1 | ENG01-06 | KV1035 |
| naturfag-vg1 | NAT01-05 | KV1079 |
| geografi-vg1 | GEO01-02 | KV49 |
| samfunnskunnskap-vg1 | SAK01-01 | KV48 |
| tysk/fransk/spansk-vg1, -vg2 | FSP01-04 | KV966 (nivå II) |
| historie-vg2 / vg3 | HIS01-03 | KV84 / KV85 |
| religion-og-etikk | REL01-02 | KV172 |
| kjemi-1 / kjemi-2 | KJE01-02 | KV532 / KV533 |
| fysikk-1 / fysikk-2 | FYS01-02 | KV466 / KV467 |
| biologi-1 / biologi-2 | BIO01-02 | KV538 / KV539 |
| matematikk-r1 / r2 | MAT03-02 | KV293 / KV294 |
| matematikk-s1 / s2 | MAT04-02 | KV295 / KV296 |
| informasjonsteknologi-1 | INF01-03 | KV977 |
| teknologi-og-forskningslare-1 | TNF01-03 | KV975 |
| sosiologi-og-sosialantropologi | POS04-01 | KV494 |
| politikk-og-menneskerettigheter | POS05-02 | KV891 |
| rettslare-1 / rettslare-2 | RTL01-05 | KV889 / KV890 |
| psykologi-1 / psykologi-2 | PSY01-04 | KV883 / KV884 |
| markedsforing-og-ledelse-1 / -2 | MFL01-04 | KV887 / KV888 |
| samfunnsokonomi-1 | SOK01-04 | KV1000 |
| okonomistyring (utkast) | NOK02-04 | KV1002 – læreplanen heter «næringslivsøkonomi», settet «økonomistyring» |
| kinesisk-vg1 / -vg2 | FSP01-04 | KV965 (nivå I) – valgt fordi de fleste begynner på kinesisk i vgs; bytt til KV966 hvis skolen har kinesisk på ungdomstrinnet |
| entreprenorskap-og-bedriftsutvikling-1 | ENT01-04 | KV885 |
| sosialkunnskap | POS02-02 | KV892 |
| matematikk-2p | MAT05-04 | KV46 |
| geofag-1 / geofag-2 | GFG01-03 | KV972 / KV973 |
| historie-og-filosofi-1 / -2 | HIF01-04 | KV895 / KV896 |
| norsk-pabygg | NOR01-08 | KV1115 |
| historie-pabygg | HIS01-03 | KV86 |
| matematikk-2py | MAT06-04 | KV47 |
| naturfag-pabygg | NAT01-05 | KV1090 |


## Påbygg (oktober 2026)

Trinnet «Påbygg» (Vg3 påbygging til generell studiekompetanse) har de fire fellesfagene norsk, historie, matematikk 2P-Y og naturfag (kroppsøving er ikke med). Temaene er bygd av eksisterende temaer med `node scripts/innhold/lag-pabygg.mjs`, som har én linje per tema med hvilke påbyggmål det dekker, og stopper hvis et kompetansemål mangler tema:

- Norsk: påbyggmålene er Vg2- og Vg3-målene ordrett, så alle 20 temaene er med.
- Historie: 20 av 25 temaer fra Vg2/Vg3. Utelatt fordi målene ikke er i påbygg: «Historie som fag: kilder og periodisering», «Kommunikasjon og kulturmøter», «Mennesket, naturen og ressursene».
- Matematikk 2P-Y: målene er hentet ordrett fra 1P og 2P – 5 temaer fra 1P og 3 fra 2P.
- Naturfag: 10 av 16 Vg1-mål. Metodetemaet er kortet ned (eget forsøk, risikovurdering og avfall er ikke med) og heter «Hypoteser, modeller og teorier».

Repetisjonstemaene er laget med `content:repetisjon`. Endres et kildetema, kjør lag-pabygg på nytt, så `content:repetisjon -- <fag> --pa-nytt` og import.

## Formelmatch (oktober 2026)

Temaer med formler har feltet `formler` (venstre, høyre og navn), som brukes i formelmatchen på `/formler`. Formlene er hentet ut med `npm run content:formler -- <fag …>` for de 27 fagene med formler (matte, fysikk, kjemi, naturfag, biologi, geofag, IT, TOF og samfunnsøkonomi). Bare formler som står ordrett i temaets eget innhold blir med. Etterpå er listene gått gjennom for hånd (`scripts/innhold/formler-rydd.mjs`): regneeksempler med bestemte tall, betingelser som «f′(x) = 0», programlinjer og formler med bare et funksjonsnavn til venstre (f(x), N(t), r(t)) er tatt ut.

- `content:check` gir feil på formler skrevet med ord og formler med bare et funksjonsnavn til venstre.
- Repetisjonstemaet får formlene fra alle temaene i faget ved importen, med hvilket tema hver formel kommer fra.
- Temasiden viser formelmatch når minst tre formler har ulik venstreside (`antall_formler`). Det gjelder 85 temaer.
- Nytt fag med formler: kjør `content:formler`, se gjennom lista, og kjør så `content:import`.

## Økonomistyring (november 2026)

Programfaget **økonomistyring** (Vg2) manglet. I LK20 ligger det under *Læreplan i næringslivsøkonomi* (NOK02-04, gjeldende versjon), kompetansemålsett KV1002 (12 mål). Det andre settet i samme plan, KV1003 «økonomi og ledelse», er ikke laget.

Ferdig og lastet inn i Supabase, med repetisjonstema:

- `katalog.json` og `vg2/okonomistyring/_fag.json` med korte etiketter på målene
- 12 temaer etter malen (sammendrag, 15 flashcards, 10 quiz, tankekart, miniprøve med 15 spørsmål og 6 skriveoppgaver skrevet for hånd), validert med 0 feil og balansert med `balanser.mjs`
- tre temaer har status «sjekkes» med merknad: revisjonsgrenser (02), mva-satser og registreringsgrense (04) og ulike definisjoner av nøkkeltall i lærebøkene (07)

Rekkefølgen for et nytt fag, med økonomistyring som eksempel:

```bash
npm run content:repetisjon -- okonomistyring     # «Repetisjon av hele faget» (bruker AI_API_KEY)
npm run content:niva -- okonomistyring           # kjerne/ekstra (bruker AI_API_KEY)
node scripts/check-content.mjs vg2/okonomistyring
node scripts/import-supabase.mjs --publiser-utkast okonomistyring
npm run content:forside                          # nye tall på forsiden – først etter importen
```

Formler er ikke laget: nøkkeltallene i faget skrives med ord, og Formelmatch tar bare symbolformler.

## Gjenstår

Ingen fag gjenstår. Faktasjekken av «sjekkes»-temaene ble gjort i september 2026: 58 av 62 er rettet og satt til «utkast». De 4 som fortsatt har status «sjekkes» (se merknadene i GJENNOMGANG.md), venter på noe utenfor innholdet selv:

- to sensitive temaer som en lærer bør lese for balanse (KRLE 10 «Kjønn og seksualitet», Samfunnskunnskap «Kjønn, seksualitet og grenser»)
- lov om aldersgrense for sosiale medier – oppdater Samfunnsfag 8 «Digitale spor og personvern» når Stortinget har behandlet den
- ny forvaltningslov – oppdater paragrafnumrene i Rettslære 2 «Forvaltningsrett» når loven trer i kraft

Tall og regelverk som endrer seg jevnlig (G, klimatall, flyktningtall, valgdeltakelse, pågående konflikter) bør sjekkes på nytt rundt hvert skoleårsstart.
