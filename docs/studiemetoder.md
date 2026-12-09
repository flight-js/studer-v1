# Studiemetoder

`/metoder` samler tre studiemetoder: Pomodoro, Blurting og Feynman. Alle tre er
Premium. Uten Premium ser eleven hva metodene er og kan åpne «Slik virker det»,
men ikke starte dem. Serveren sjekker også `har_tilgang()` før KI-retting.

## Flyt

1. Metode (fra `/metoder`, startsiden eller temasiden).
2. Intro første gang, med «Ikke vis igjen» (`studer-metode-intro:<id>` i localStorage).
3. Fag og temaer (`?fag=…&temaer=a,b`, så temasiden kan lenke med temaet valgt).
4. Selve metoden.

## Pomodoro

- `lib/pomodoro.ts`: klokka er tidsbasert og ligger i localStorage
  (`studer-pomodoro`), så den overlever navigering, skjulte faner og ny
  innlasting. Faner synkes med en egen hendelse og `storage`-hendelsen.
- Rytmer: Klassisk 25/5, Kort 15/3 og Dyp 50/10. Lang pause etter hver fjerde
  økt.
- Under fokus vises ingen klokke, bare en liten «Fokus · økt N»-pille nederst
  til venstre på alle sider (`Pomodorolag` i rot-layouten).
- Pausen dekker hele skjermen med nedtelling, pustesirkel og tips. Fanetittelen
  viser nedtellingen. De siste ti sekundene tikker det (WebAudio, `lib/lyd.ts`,
  ingen lydfiler), og det kommer et varsel hvis fanen er skjult.
- Dagens økter og minutter: `studer-pomodoro-logg`.
- Testmodus i utvikling: `/metoder/pomodoro?pomodoro=test` (sekunder i stedet
  for minutter).

## Blurting

Les → teksten forsvinner → skriv alt du husker (liming slått av, diktering der
nettleseren støtter det) → KI retter → resultat.

- Edge-funksjonen `studiemetode` deler sammendraget i punkter på serveren
  (`punkter.ts`: hvert listepunkt og hver setning). KI setter status per punkt:
  husket, delvis, glemt eller feil. Klienten sender aldri teksten som skal
  rettes mot, bare temaet.
- Resultatet viser sammendraget med grønt (husket), stiplet gult (delvis), gult
  (glemt) og rødt (feil), og feil i elevens egen tekst med riktig svar.
- «Les det gule og prøv igjen»: samme tekst med det eleven husket dempet.
- Dekning: husket = 1, delvis = ½. 85 % uten feil = «Du kan dette».
- Resultater per tema i `studer-blurting`. `/metoder` foreslår temaer som er
  klare for en ny runde (etter 1, 2 eller 4 dager, etter hvor godt det gikk).

## Feynman

Eleven velger et begrep fra flashcardene og forklarer det så en 12-åring skjønner
det. KI svarer som 12-åringen og gir «skjønte» 1–5, faglig riktig, fagord (gult),
feil (rødt), hva som mangler og et tips. Inntil tre runder. Ferdig når 12-åringen
skjønte det (≥ 4) og det er faglig riktig. Da vises flashcardet som fasit.
Resultater per begrep i `studer-feynman`.

## Server

`supabase/functions/studiemetode` (Deno):

- `index.ts`: innlogging, Premium (`har_tilgang`), tema og flashcard
  (også egne temaer), dagskvoten (`ai_registrer_vurdering`, delt med
  miniprøven) og angring av kvoten ved feil.
- `prompt.ts`: promptene og JSON-skjemaene.
- `punkter.ts`: oppdelingen av sammendraget.

Modell: `AI_MODELL_METODE`, ellers `AI_MODELL_VURDERING` / `AI_MODELL`.
Resonnering: `AI_RESONNERING_METODE` (standard `low`). Bruker samme
`AI_API_KEY` som `vurder`.

Legges ut med:

```
supabase functions deploy studiemetode
```
