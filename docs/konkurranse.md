# Konkurranse på Studer

Poeng for øving, rangeringer (elever, skoler og formelmatch-tider) og
belønninger som kan løses inn hos partnere.

**Status 22.12.2026:** Databasen, serverfunksjonene og sidene er live på studer.no.
Dokumentet ble skrevet før lanseringen. Det som står om
eksempeldata uten migrasjonen og «Lansering, steg for steg», er historikk.

## Bakgrunn: hva konkurrentene gjør

**Gizmo** (gizmo.ai, over 13 millioner brukere etter egne tall) gjør øving om
til et spill:

- XP, nivåer, ligaer, daglige streaker og «liv» som går tapt ved feil svar
  (livene er en del av betalingsmuren i gratisversjonen)
- rangeringslister og live quizspill mot venner med en kode
- samleobjekter («monster eggs») som gir XP-bonus

Kilder: tredjepartsomtaler (techraisal.com, screensdesign.com, itechguides.com)
og pressedekning av Series A-runden. Gizmos egen forside beskriver ikke
mekanikken. At man kan velge skole og konkurrere med skoler, er brukerens egen
beskrivelse og er ikke bekreftet i kildene.

**Tise** har poeng som vises under profilen («Rewards») og kan brukes til
rabatter, tilbud og prøveperioder hos partnere. Poengene er lojalitetspoeng uten
pengeverdi, kan ikke overføres og utløper etter en tid. Brukeren ønsket samme
måte å løse inn på, men andre måter å tjene poeng på.

## Hva Studer gjør annerledes

- **Poeng for læring, ikke for aktivitet i seg selv.** Quiz, miniprøve og
  formelmatch gir poeng, med mer for bedre resultat. Flashcards gir ikke poeng,
  fordi eleven selv svarer «Kan dette» – det kan ikke sjekkes.
- **Fornavn, eller kallenavn.** Eleven velger skole (i velkomststegene, på
  startsiden eller under Konto). Rangeringene viser fornavn og skole. Krysser
  eleven av for «Ikke vis fornavnet mitt på rangeringene», glir et felt for
  kallenavn fram, og kallenavnet vises i stedet. Uten kallenavn vises eleven
  ikke for andre (bare for seg selv, som «Deg»). Se «Kallenavn» under.
- **Ingen «liv» og ingen straff for feil.** Studer er en betalt tjeneste, og
  feil er en del av å lære.
- **Tak:** hver øving gir poeng én gang per døgn, og maks 150 poeng per døgn.
  Det hindrer farming og gjør ligaene rettferdige.
- **Skoleliga etter snitt per elev**, ikke sum, så små skoler kan vinne.
- **Ingen trekninger eller tilfeldige premier** (se juridisk nedenfor).

## Poengregler

| Øving | Poeng |
| --- | --- |
| Flashcards | 0 (eleven svarer selv) |
| Quizrunde | 10 + opptil 5 etter andel riktige |
| Miniprøve | 15 + opptil 10 etter resultat |
| Formelmatch- eller begrepmatch-runde | 10 |
| Dagens første øving | 5 + 1 per dag på rad (maks 15) |
| Tak per døgn | 150 |
| Premium | +50 % av poengene over (grunn `premium`, bare saldoen) |

Poengene tildeles i `gi_poeng()`, som bare kalles av `lagre_resultat()` og
`avslutt_formelmatch()`. Eleven kan aldri skrive poeng selv.

## Det som er bygd

| Del | Filer |
| --- | --- |
| Database | `supabase/migrations/20261109120000_konkurranse.sql` (kjørt) |
| Skoler fra NSR | `scripts/hent-skoler.mjs` (`npm run skoler`) → `public/skoler.json` (søket) og `supabase/skoler.sql` (tabellen) – se «Skolelista» under |
| Typer | `src/lib/database.types.ts` (lagt inn for hånd – generer på nytt etter migrasjonen) |
| Bibliotek | `src/lib/konkurranse.ts` – med eksempeldata når migrasjonen ikke er kjørt |
| Sider | `/konkurranse` (poeng, ukeliste, skoleliste, regler) og `/belonninger` (innløsning, kodene dine) |
| Velkommen | `/velkommen` rett etter registrering: trinn, skole og preferanser (utseende, fornavn eller kallenavn) |
| Startsiden | «Hvilken skole går du på?»-kort til skolen er valgt (`VelgSkoleKort.tsx`), poengbrikke i menyen |
| Konto | Skole og «Ikke vis fornavnet mitt på rangeringene» med kallenavn (`components/konkurranse/Konkurranseprofil.tsx`) |
| Kallenavn | Ordlister i `src/lib/kallenavn.ts`, serverfunksjonen `supabase/functions/kallenavn` (ordlister + språkmodell, eneste vei til kolonnen) og `kallenavn_feil` i databasen |
| Formelmatch | Runden starter og slutter på serveren; resultatskjermen viser topplista for temaet |
| Varsel | «+12 poeng» nederst på skjermen etter øvinger (`components/Poengvarsel.tsx`) |
| Juridisk | Utkast til punkt 9 i vilkårene og avsnitt i personvernerklæringen |

Uten migrasjonen viser sidene tydelig merkede eksempeldata (oppdiktede navn,
skoler og partnere), så de kan prøves. Skolevelgeren søker likevel i den ekte
skolelista, men skolen lagres ikke før migrasjonen er kjørt. Topplista i formelmatch, poengbrikka og
skolekortet på startsiden og skolesteget i velkomststegene vises ikke i
produksjon før databasen er klar.

## Skolelista

Alle aktive skoler med ungdomstrinn og alle videregående skoler i Norge,
offentlige og private, fra Nasjonalt skoleregister (NSR, Udir, fritt
tilgjengelig under NLOD). Per 9. november 2026: **1 683 skoler** – 1 187 med
ungdomstrinn, 500 videregående (noen har begge) og 23 der trinnene ikke er
registrert.

- `npm run skoler` henter alt på nytt (cirka 3 minutter) og skriver to filer med
  de samme skolene: `public/skoler.json`, som skolevelgeren søker i, og
  `supabase/skoler.sql`, som fyller tabellen `skoler` (`profiles.skole_id`
  peker dit). Kjør skriptet en gang i året eller når noen savner skolen sin, og
  kjør `skoler.sql` på nytt i Supabase etterpå. Den oppdaterer eksisterende
  skoler og legger til nye, men sletter ikke nedlagte, så ingen mister skolen
  sin.
- Søket skjer i nettleseren: lista (cirka 25 kB komprimert) lastes ned når
  søkefeltet får fokus. Hvert ord må finnes i navnet eller kommunen, uten å
  bry seg om store/små bokstaver eller aksenter (karasjok finner Kárášjohka), og
  «vgs» finner «videregående skole». Treff der navnet begynner med søket, kommer
  først.
- Navnene ryddes for juridiske tillegg («Stiftelsen …», «… AS», «… Sti»,
  «avd Undervisning»). Avdelinger med stedsnavn beholdes. Skoler som står dobbelt
  i registeret (samme navn og kommune), slås sammen.
- Rene barneskoler og voksenopplæring er ikke med. Rundt 90 grunnskoler mangler
  trinn i NSR. Av dem tas de som ser ut som skoler med ansatte med (heller en
  barneskole for mye enn en ungdomsskole som mangler). Administrasjon, tiltak og
  enheter uten ansatte holdes utenfor. Skriptet skriver ut begge listene.

## Studers egne belønninger

Krever ingen partner og legges inn med migrasjonen (prisene kan endres der
eller senere med `update public.belonninger set poengpris = …`). Til
sammenligning tjener en elev som øver hver dag, rundt 50–150 poeng per dag.

| Belønning | Poeng | Slik virker den |
| --- | --- | --- |
| En gratis uke | 1 500 | Perioden eleven er i, varer en uke lenger: neste betaling (og de etter) kommer 7 dager senere. Ingen kreditt eller tilbakebetaling |
| Gi en venn en gratis uke | 800 | Eleven skriver vennens e-postadresse, og Studer sender vennen en e-post. Vennen lager konto med adressen, trykker «Løs inn gaven» og får tilgang til alt i en uke – uten kort |
| Rekke-frys | 150 | Holder dager på rad i live en dag eleven ikke øver. Brukes av seg selv; høyst to om gangen |
| Blå / grønn flamme | 200 | Flammen i rekka (quiz, formelmatch) får ny farge |
| Regnbueflamme | 600 | Flammen skifter farge |
| Stjerne- / fjærkonfetti | 300 | Konfettien på resultatskjermene og ved innløsning |
| Fjærpenn / lyspære / stjerne ved navnet | 250 | Vises ved navnet på ukelista og topplistene |
| Tema: Solnedgang / Havdyp / Skog | 500 | Premium-tema for hele nettsiden: egen palett (bakgrunn, kort, tekst, knapper) og en fargeglød bak innholdet. Solnedgang er lyst, de andre mørke |
| Tema: Nordlys | 600 | Som over, mørkt med grønt og lilla nordlys |
| Tema: Galakse | 750 | Som over, lilla med små stjerner |

- **Gratis tid** (typen `kreditt`) går gjennom serverfunksjonen `betaling`
  (`handling: "kreditt"`): poengene trekkes i databasen (`kreditt_start`),
  og slutten på perioden flyttes frem i Stripe med `trial_end` og
  `proration_behavior: "none"` – Stripes måte å flytte betalingsdatoen på.
  Ingen trekk eller tilbakebetaling nå, og senere betalinger kommer på den nye
  datoen. Feiler Stripe, gis poengene tilbake (`kreditt_angre`). Én gang per
  30 dager, bare med et abonnement som ikke avsluttes og ikke har en feilet
  betaling. Abonnementet står som «trialing» i Stripe til den nye datoen, så
  det merkes med metadata `forlenget` («betalt» eller «prove»):
  `stripe-webhook` registrerer det ikke som en ny prøveperiode (ellers ville
  prøveperiodesjekken stoppet det), og «betalt» vises ikke som prøveperiode i
  appen. En ny prøveperiode må være godkjent av webhooken (raden i `provetid`)
  før den kan forlenges.
- **Gaver til venner** (typen `venn`) går gjennom serverfunksjonen
  `vennegave`: poengene trekkes (`vennegave_lag`), e-posten sendes med SMTP
  fra e-postserveren til studer.no, og feiler den, gis poengene tilbake
  (`vennegave_angre`). E-posten har fast tekst – eleven kan ikke skrive en
  egen melding – og bare fornavnet (bokstaver) fra eleven. Ingen kode: gaven
  er knyttet til e-postadressen. Lenken i e-posten går til registrering og så
  `/abonnement`, som viser «Ingrid har gitt deg en gratis uke» med knappen
  «Løs inn gaven» (`vennegave_los_inn`, ingen Stripe og ingen kort). Da settes
  `profiles.gave_til` til en uke fram, og `har_tilgang()` – som låser
  innholdet i RLS og som `chat` og `vurder` spør – slipper eleven inn til da.
  Bare for nye: bekreftet e-post, ikke abonnement nå, ikke hatt prøveperiode
  eller abonnement før (`provetid_brukt` og `provetid_tilgjengelig`), og én
  gave per person – også med «+noe» i adressen eller etter slettet konto
  (`brukt_nokkel` = `provetid_epostnokkel`). Starter eleven prøveperioden mens
  gaveuka varer, begynner de 14 dagene først når uka er over (`trial_end` i
  `betaling`). Høyst tre ubrukte gaver om gangen, ikke til seg selv. Brukes ikke gaven innen 60 dager, eller har vennen brukt en
  annen gave, får giveren poengene tilbake, og adressen skjules
  (`in•••@eksempel.no`) når gaven er ferdig (`vennegaver_rydd`, pg_cron hver
  natt). Svaret sier aldri om adressen har konto hos Studer.
- **Rekordbonus:** ny personlig rekord på tid i formelmatch (en runde som
  teller, og det fantes en tid fra før) gir 15 poeng med grunnen `rekord`.
  Den teller ikke mot taket på 150, så det er noe å spille for også etter at
  taket er nådd – men høyst én per tema og tre per døgn, så det ikke lønner seg
  å spille sakte først for å slå tiden etterpå. Rekordpoeng teller på ukelista,
  skolelista og dager på rad. `min_poengstatus` gir `rekorder_i_dag` og
  `rekordtak`, og konkurransesiden sier hvor mange som er igjen når taket er nådd.
- **Ting** (typen `ting`): eies i `eiendeler`, velges i `profiles`
  (`valgt_flamme`, `valgt_konfetti`, og `valgte_merker` – opptil tre merker
  ved navnet, kjøpte eller tjente, i rekkefølgen de vises); databasen sjekker at
  eleven eier det som velges. Katalogen står i `src/lib/utseende.ts`. Kan
  prøves på belønningssiden før kjøp. Premium-temaene (`valgt_tema`) gjelder
  hele nettsiden: `PremiumTema` i layouten setter `data-premium` på `<html>`,
  og `globals.css` gir hver sitt fulle sett med fargevariabler (bakgrunn, kort,
  tekst, kanter, knappefarge, natt-flatene) og en glød bak innholdet
  (`--premium-bilde` på body og den lyse delen av startsiden). Temaet bestemmer
  selv lys eller mørk. Kontrasten følger mørk modus: tekst over 6:1, knappefargen
  rundt 4,3:1 både mot hvit tekst og bakgrunnen. Valget huskes i nettleseren, så
  skriptet i `<head>` setter det før siden tegnes. «Prøv på hele siden» på
  belønningssiden viser temaet på hele siden til eleven trykker igjen.
  «Samlingen din» på kontosiden (`Samlingen`, `/konto#samling`) viser det eleven eier, gruppert
  etter type (tema, flamme, konfetti, merke), som radiovalg med Standard først;
  et trykk tar tingen i bruk med en gang. Typer eleven ikke eier noe av vises
  ikke, og en rute lenker til resten i Belønninger. Uten migrasjonen vises
  merkede eksempelting som kan prøves (`provTing`), men ikke lagres.
  Samlingen viser også rekke-frysene og alle merkene som kan tjenes. Merkene
  ved navnet er flervalg (opptil tre, nummerert i rekkefølgen), med «Nå:» som
  viser navnet med merkene; `sjekk_valgte_ting` stopper fire, dobbeltvalg og
  merker eleven ikke har. På rangeringene står merkene i en egen boks ved
  navnet (størrelse i em), så de aldri kuttes når navnet forkortes med «…».
- **Eksklusive ting** (`eksklusiv: true` i `TING`): laget for én bestemt
  elev, selges ikke og står ikke i Belønninger. Nå: temaet Sakura
  (`tema-sakura`, hvitt og kirsebærrosa med kronblad) og merket Katana
  (`merke-katana`, animert glans og glød, eget utseende i `globals.css`).
  De gis med én rad i `eiendeler` per ting (SQL Editor):
  `insert into public.eiendeler (bruker_id, ting) select id, 'tema-sakura' from auth.users where email = '…';`
  Databasen lar bare eieren ta dem i bruk (`sjekk_valgte_ting`), og samlingen
  viser «Bare din» under navnet.
- **I menyen:** dager på rad (flamme i elevens flammefarge, grå uten rekke,
  snøfnugg dagen etter at en frys reddet den) ved profilknappen på alle
  sidene (`Rekkebrikke`), og på startsiden også poengene med stjerna
  (`Poengbrikke`). Begge har en tynn ramme og deler én henting
  (`src/lib/poengstatus.ts`, på nytt etter et minutt og når eleven får poeng).
  Skjules i produksjon til migrasjonen er kjørt.
- **Rekke-frys** (typen `frys`, tabellen `rekkefrys`): `los_inn` legger inn en
  ubrukt frys, og `belonning_sperre` stopper kjøp når eleven har to ubrukte.
  `bruk_rekkefrys` (pg_cron hver time, fem over) ser på i går: øvde ikke
  eleven, men rekka var i live dagen før (øvd eller reddet), brukes den eldste
  frysen for i går (`brukt_dag`). Én per dag (unik indeks), så flere kjøringer
  gjør ingenting. `rekker()` regner dager på rad med reddede dager som lim:
  de holder rekka sammen, men telles ikke i lengden (og gir derfor ikke høyere
  dagsbonus). Kjøper eleven en frys dagen etter, redder den også i går.
  `min_poengstatus` gir `frys`, `frys_maks` og `frosset_dag`; konkurransesiden
  viser antallet ved «Dager på rad», og «Frys reddet rekka i går».
- **Merker eleven tjener** (`src/lib/merker.ts`): 7 og 30 dager på rad
  (lengste rekke noensinne), 100 og 1000 kort (repetisjonsminnet), første
  rekord i formelmatch, alt riktig på en quiz, ti temaer og første miniprøve.
  `merke_fremgang` regner fremgangen; `mine_merker` deler ut merkene eleven
  har nådd (rad i `eiendeler` uten belønning) og sier hvilke som er nye.
  Appen kaller den etter hver lagret øving og formelmatch med poeng
  (`sjekkNyeMerker`), og Poengvarsel viser «Nytt merke». Tjente merker vises
  i blått ved navnet (kjøpte i gult) og velges som de kjøpte. Kortmerkene
  bygger på `minne`, som eleven skriver selv (`husk_svar`), så de kan i teori
  jukses frem – de gir ingen poeng. Fremdrift kan nå bare skrives av
  `lagre_resultat` (insert/update tatt fra `authenticated`), så de andre
  merkene kan stoles på.
- Testet i PGlite: ny konto sperres, ting kan kjøpes én gang og bare tas i
  bruk av eieren, reglene for gaver til venner (adresse, tre om gangen, ikke
  til seg selv, ubekreftet e-post, eldste gave brukes, poeng tilbake én gang
  ved sendefeil og når gaven går ut, adressen skjules), én gratis tid per
  måned og at poengene gis tilbake nøyaktig én gang når Stripe feiler.
  Rekke-frys: to kan kjøpes og den tredje stoppes, frysen brukes én gang per
  dag og bare når rekka var i live, rekka holder uten å bli lengre, og en
  ny kan kjøpes når en er brukt. Merker: deles ut én gang, «ny» bare første
  gang, og bare tjente merker kan velges ved navnet.
  Stripe-kallene og e-postsendingen er typesjekket, men ikke kjørt (krever
  testnøkler og SMTP-passord). Test gratis tid i Stripes testmodus med en
  test clock: betalt måned og prøveperiode, sjekk at neste faktura kommer 7
  dager senere, at det ikke kommer noe trekk nå, og at abonnementet ikke
  stoppes av webhooken.

## Kallenavn

For elever som skjuler fornavnet. Svært få rapporterer et stygt navn, så
filteret må stoppe dem selv. Derfor tre lag:

1. **Ordlistene i appen** (`src/lib/kallenavn.ts`) gir svar mens eleven
   skriver.
2. **Serverfunksjonen `kallenavn`** (`supabase/functions/kallenavn`) er
   eneste vei til `profiles.kallenavn` – eleven har ikke lov til å oppdatere
   kolonnen selv. Den kjører ordlistene (`kallenavn_feil` i databasen) og lar
   så en språkmodell vurdere navnet. Modellen fanger det lister ikke kan: nye
   skrivemåter, andre språk («Merde», «Puta»), hets mot personer («Kari er
   feit»), hentydninger («Big D Energy»), rus, fulle navn (kan være en annen
   elev), kontaktinfo («finn meg på sc») og navn som utgir seg for lærere eller
   kjente personer. Instruksjonene står i `prompt.ts`: streng, og i tvil avvises
   navnet.
3. **Databasen** sjekker ordlistene en gang til når navnet lagres (trigger på
   `profiles`).

Kan modellen ikke sjekke navnet (feil, tidsavbrudd eller ikke satt opp),
lagres det **ikke** – eleven får «Prøv igjen om litt». Uendrede navn sjekkes
ikke på nytt. Grenser: 10 sjekker per elev per døgn og 5 000 for hele appen
(`AI_GRENSE_KALLENAVN`, `AI_GRENSE_KALLENAVN_TOTALT`), så ingen kan prøve seg
fram eller drive opp kostnaden med mange kontoer. I tillegg (migrasjonen
`20261111130000_kallenavn_tempo.sql`, funksjonen `kallenavn_tempo`): høyst 3
forsøk per minutt – også de ordlistene stopper – og høyst 3 nye kallenavn per
7 dager, så ingen kan skrive beskjeder på rangeringene ved å bytte navn ord for
ord. Bytte-grensen håndheves også av triggeren `sjekk_kallenavn` når navnet
lagres. Å fjerne kallenavnet er alltid lov. Bare tidspunktene lagres
(`kallenavn_forsok`, `kallenavn_endringer`), og de slettes etter et døgn og 30
dager (`rydd-kallenavntempo`). Kallenavnet logges aldri,
og OpenAI lagrer det ikke (`store: false`). Krever innlogging, ikke abonnement
(kallenavnet velges i velkomststegene).

**Regler:** 2–20 tegn, bare latinske bokstaver (også æøå, aksenter og samiske
bokstaver), tall, mellomrom, - og _, minst to bokstaver og høyst fire tall på
rad (ikke telefonnumre).

**Ordlistene:**

- Tre lister: ord som ikke kan stå noe sted («fuck», «faen», «neger»,
  «snapchat»), forstavelser som ikke kan begynne et ord (norske
  sammensetninger som «kukhue» og «horebukk»), og korte ord som bare stoppes
  alene («ass», «cock», «nazi», «snap», «fakk» – de finnes inni vanlige ord som
  «Kasse», «Hancock», «Nazir», «Snapper» og «Fakkel»). Dekker banning,
  seksuelle ord, slurs, rus, ekstremisme, selvmord, kontaktinfo og navn som
  utgir seg for Studer («admin», «moderator», og «Deg», som er navnet skjulte
  elever ser seg selv med).
- Omveier som fanges: store/små bokstaver, tegn og mellomrom imellom, tall for
  bokstaver («sh1t»), forlengede bokstaver («fuuuck»), ord gjemt i camelCase
  («MatteKuk») og kyrilliske bokstaver som ligner latinske (bare latinske er
  lov).
- Kjente feiltreff (stoppes selv om de er uskyldige): Scunthorpe, Pussycat,
  Shitake, Kukkonen, Faenza og feilstavingen «Fittness».
- **Endre ordlistene:** i `kallenavn.ts`, og kjør `npm run kallenavn:sql`, som
  skriver dem inn i databasefunksjonene i migrasjonen. Er migrasjonen allerede
  kjørt, gir `node scripts/kallenavn-sql.mjs --ny` SQL-en til en ny migrasjon.

**Testet:**

- Ordlistene: 95 navn som skal godtas, 107 som skal stoppes og 9 ugyldige, 0
  feil. Databaseversjonen ga samme svar som appen for alle 229 navnene
  (PGlite, Postgres 17 med C-lokale – bokstavområdene er skrevet ut i SQL-en
  fordi `[[:alpha:]]` og `lower()` ikke kjenner æøå med C-lokale). Triggeren,
  rangeringsnavnet og grensene er også testet der.
- Språkmodellen: **ikke testet ennå** (krever AI_API_KEY). Kjør
  `npm run ai:kallenavn-test` før lansering – 35 navn, både harmløse og slike
  ordlistene ikke fanger. Juster `prompt.ts` hvis den avviser vanlige navn
  eller slipper gjennom stygge.

## Juks: hva som stoppes, og hva som ikke stoppes

Stoppes:

- Poeng kan ikke skrives direkte. Resultater sjekkes (gyldig tema, tilgang,
  0 ≤ resultat ≤ antall).
- Taket på 150 per døgn og én gang per øving begrenser hva juks kan gi.
- Formelmatch-tid kan ikke oppgis kortere enn tiden serveren har målt (minus
  3 sekunder), og under 0,6 sekunder per par teller ikke. Bare standardrunder
  teller på topplista (se under). At runden er en standardrunde, sier appen
  fra om når den startes – en elev som endrer appen kan lyve om det, men tiden
  måles uansett på serveren.

### Topplistene i formelmatch

Med eget utvalg av formler (og flere temaer i repetisjonen) finnes det svært
mange kombinasjoner. En liste per kombinasjon ville hatt nesten ingen på hver,
og én liste for alle utvalg ville vært urettferdig (12 lette formler mot 12
tilfeldige). Derfor:

- **Bare standardrunden teller**: alle formlene i temaet, 12 tilfeldige når
  det er flere (`formelmatch_runder.standard`, `start_formelmatch(tema,
  standard)`). Eget utvalg og «øv på de du bommet på» er øving: vanlige poeng,
  men ikke topplista, rekorden i nettleseren eller rekordbonus. Startskjermen
  sier «Teller på topplista» eller «Eget utvalg – teller ikke …» med «Velg alle».
- **Én liste per tema og én per fag.** «Repetisjon av hele faget» (12
  tilfeldige fra alle temaene) er lista der flest i faget møtes. Formler fra
  flere temaer velges der; i et vanlig tema peker «Velg formler» og et tips dit.
- **Har færre enn tre spilt temaet**, viser resultatskjermen også lista for
  hele faget, med lenke til å spille den (`Toppliste`, prop `faget`).
- Innløsning: kontoen må være minst en uke gammel, én kode per belønning per
  person, og en lås hindrer dobbeltbruk av samme poeng.
- Poeng krever innlogging, og gratisplanen gir poeng som Premium (se
  docs/gratisplan.md). Bare «Repetisjon av hele faget» krever Premium.
  Formelmatch er gratis også der, så rangeringene ikke kan kjøpes.

Stoppes ikke:

- En elev som kjenner API-et, kan rapportere toppresultater i quiz og
  miniprøve uten å svare – men aldri mer enn taket.
- Et skript kan spille formelmatch raskt, men aldri raskere enn sanntid og
  0,6 sekunder per par.

Anbefalt før belønninger med høy verdi: følg med på uvanlige mønstre (maks
poeng hver dag, mange raske formelmatch-tider), og ha en enkel rutine for å
fjerne poeng (`grunn = 'korrigering'`).

## Juridisk og personvern (må vurderes før lansering)

- **Markedsføring mot barn og unge.** Belønninger fra merkevarer til
  13–19-åringer er markedsføring rettet mot mindreårige. Følg
  markedsføringsloven og Forbrukertilsynets veiledning: ingen alkohol,
  tobakk/snus, energidrikk, pengespill, kosmetiske inngrep eller kredittkjøp,
  og ikke press til å kjøpe.
- **Ingen lotteri.** Tilfeldige premier eller trekninger kan kreve tillatelse
  etter lotteriloven. Belønningene er derfor faste og kjøpes med poeng.
- **Personvern – ingen vises før de velger det selv** (endret 11.11.2026 etter
  gjennomgangen under). Rangeringene kan ses av alle med konto, altså et
  ubegrenset antall personer, og art. 25 nr. 2 krever at personopplysninger da
  ikke er synlige uten at personen selv har valgt det. Fornavn som standard
  (brukerens første valg) holdt derfor ikke. Nå: «Hva andre ser på
  rangeringene» med tre likestilte valg (fornavn, kallenavn, ikke vis meg), der
  «Ikke vis meg» er standard (`skjul_fornavn` default true,
  `20261111120000_oppfolging_konkurranse.sql`). Grunnlaget for å vise eleven
  er samtykke (art. 6 nr. 1 a); elever fra 13 år kan samtykke selv
  (personopplysningsloven § 5), og samtykket trekkes med «Ikke vis meg».
  Skolekonkurransen teller alle med valgt skole, men viser bare tall per skole
  og krever minst tre elever. Vurder en DPIA (personvernkonsekvensvurdering).
- **Kallenavn.** Filteret er hovedvernet (se «Kallenavn»), fordi få
  rapporterer. Ha likevel en rutine for å fjerne et navn som skulle slippe
  gjennom (`update profiles set kallenavn = null where id = …` med
  service_role).
- **Gaver til venner på e-post.** E-post med tilbud til noen som ikke har
  samtykket, er markedsføring etter markedsføringsloven § 15. «Tips en
  venn»-løsninger er vanligvis greie når eleven selv velger mottakeren og
  sender én e-post, uten å få noe for det (her betaler eleven med poeng i
  stedet), og det står hvem som sendte. Sjekk Forbrukertilsynets veiledning før
  lansering. Mottakerne kan være under 18, så e-posten er nøktern og har ingen
  reklame utover gaven.
- **Partnere.** Det finnes ingen avtaler ennå. Sidene viser «Belønningene
  kommer snart» til ekte belønninger er lagt inn. Ikke vis logoer eller navn på
  partnere uten avtale. Når de kommer: personvernerklæringen sier «vi viser
  ikke reklame» – partnertilbud er reklame, så den setningen må endres samtidig.

### Gjennomgang av vilkår og personvern, 11.11.2026

Gjort av Claude (ikke en advokat) mot personvernforordningen,
personopplysningsloven, markedsføringsloven og e-handelsloven. Funn og hva som
ble gjort:

- **Fornavn som standard** brøt med art. 25 nr. 2 – endret til «ikke vis meg»
  som standard og samtykke for å vises (se over). Vilkår punkt 9 og
  personvernerklæringen («Rangeringene») sier det samme.
- **E-posten til en venn** (markedsføringsloven § 15, «tips en venn»): greit
  slik den er laget – eleven velger selv mottakeren, én e-post, eleven får
  ingen fordel av å sende (betaler med poeng), adressen brukes ikke til annet
  og skjules etterpå, og den oppfordrer ikke til kjøp. Lagt til nederst i
  e-posten: hvem som står bak (e-handelsloven § 9), hvorfor vi har adressen og
  hvordan den slettes, lenke til personvernerklæringen (art. 14), og at Studer
  er fra 13 år.
- **Markedsføring mot unge** (markedsføringsloven §§ 19–20, og forbudet mot
  direkte oppfordringer til barn om å kjøpe): ingen funn. Poeng kan ikke
  kjøpes for penger, ingen tilfeldige premier (lotteriloven), og
  konkurransefunksjonene oppfordrer ikke til kjøp. Partnertilbud må vurderes
  når de kommer.
- **Lagringstid:** tellerne for kallenavnsjekk ble aldri slettet, selv om
  personvernerklæringen sa 90 dager – nattjobb lagt til.
- **Datoene** i vilkårene og personvernerklæringen er satt til 11. november
  2026. Publiseres de senere, sett datoen til publiseringsdagen
  (`src/lib/juridisk.ts`).
- **Gjenstår:** vilkår punkt 12 lover varsel om større endringer – gi de
  eksisterende brukerne beskjed når konkurransen lanseres (e-post eller en
  melding i appen). En advokat bør se over før lansering i stor skala.

## Lansering, steg for steg

1. Kjør migrasjonen og `supabase/skoler.sql` (Supabase SQL Editor), og last opp
   serverfunksjonene `kallenavn` (AI_API_KEY finnes allerede fra «chat»),
   `vennegave`, `betaling`, `chat` og `vurder` (de to siste spør nå
   `har_tilgang()`, så gaver fra venner gir AI-hjelp og retting). Kjør
   `npm run ai:kallenavn-test` først.
   **Last opp `stripe-webhook` før `betaling`:** den gamle webhooken kjenner
   ikke merket `forlenget` og ville stoppet et betalt abonnement som får
   gratis tid.
   `vennegave` trenger hemmelighetene `SMTP_VERT` (for eksempel
   mail.studer.no), `SMTP_BRUKER` (for eksempel kontakt@studer.no) og
   `SMTP_PASSORD`. Send en gave til deg selv på en annen adresse først, og
   sjekk at e-posten ikke havner i søppelposten (SPF og DKIM for studer.no).
2. Generer `database.types.ts` på nytt og sjekk at det bygger.
3. Test med en testkonto: poeng etter øving, tak, formelmatch-tid, ligaer.
4. Legg inn ekte belønninger og koder (se nederst i migrasjonen).
5. Oppdater datoene i vilkårene og personvernerklæringen.
6. Last opp frontenden.

## Ideer til neste runde

- Poeng for fullført «I dag»-repetisjon.
- Live-dueller i formelmatch eller quiz med kode, mot en venn (som Gizmo Live).
- Ukesutfordringer per fag og klasseligaer som lærere kan lage.
- Flere merker å tjene (for eksempel per fag, eller topp tre på en toppliste).
- Poenghistorikk: hvor poengene kom fra.
- Utløp av poeng etter en periode, som hos Tise, hvis belønningene trenger det.
