// Flashcardene som vises på sidene for innlogging, feil og 404 (components/Kortvifte.tsx).
// De er hentet ordrett fra content/, og kortsett.test.ts passer på at de fortsatt
// står der. Det første kortet i hvert sett ligger øverst.

export type Viftekort = { fag: string; term: string; def: string };

// Det eneste kortet som ikke er fra et fag.
export const UTENFOR = "Ikke i pensum";

export const KORTSETT = {
  ovinger: [
    { fag: "Samfunnsfag", term: "Inflasjon", def: "At prisene stiger, slik at pengene er mindre verdt." },
    { fag: "Biologi 1", term: "Osmose", def: "Diffusjon av vann gjennom en membran." },
    { fag: "Norsk", term: "Kontrast", def: "Motsetninger som settes opp mot hverandre, som lys og mørke." },
  ],
  fag: [
    { fag: "Kjemi 1", term: "Amfolytt", def: "Stoff som både kan virke som syre og som base, for eksempel H₂O og HCO₃⁻." },
    { fag: "Norsk", term: "Metafor", def: "Noe beskrives som noe annet, uten «som»: Livet er en reise." },
    { fag: "Historie", term: "Merkantilisme", def: "Politikk om å eksportere mer enn man importerer og samle gull og sølv." },
  ],
  repeter: [
    { fag: "Psykologi 1", term: "Glemselskurven", def: "Ebbinghaus: vi glemmer mye raskt og deretter langsommere." },
    { fag: "Naturfag", term: "Hukommelsesceller", def: "Celler som husker smittestoffet og gir rask reaksjon neste gang." },
    { fag: "Psykologi 1", term: "Korttidsminnet", def: "Omtrent 15–30 sekunder og rundt sju enheter." },
  ],
  konkurranse: [
    { fag: "Psykologi 1", term: "Motivasjon", def: "Det som setter i gang, gir retning til og opprettholder atferd." },
    { fag: "Samfunnskunnskap", term: "Selvtillit", def: "Troen på hva man får til." },
    { fag: "Samfunnsøkonomi 1", term: "Konkurranseevne", def: "Evnen norske bedrifter har til å konkurrere med utenlandske." },
  ],
  belonninger: [
    { fag: "Psykologi 1", term: "Belønningssystemet", def: "Gir lyst til å gjenta nyttige handlinger, styres blant annet av dopamin." },
    { fag: "Samfunnsøkonomi 1", term: "Insentiv", def: "Noe som motiverer til en handling, som å jobbe mer." },
    { fag: "Psykologi 1", term: "Dopamin", def: "Signalstoff for belønning, motivasjon og bevegelse." },
  ],
  notater: [
    { fag: "Norsk", term: "Nøkkelord", def: "De viktigste ordene i en tekst, som bærer hovedinnholdet." },
    { fag: "KRLE", term: "Kildekritikk", def: "Å vurdere avsender, formål, tid og ensidighet i en kilde." },
    { fag: "Norsk", term: "Parafrase", def: "Andres tanker gjengitt med egne ord." },
  ],
  konto: [
    { fag: "Samfunnsfag", term: "Identitet", def: "Hvem du er og opplever deg som, og hvordan andre ser deg." },
    { fag: "Informasjonsteknologi 1", term: "Personvern", def: "Retten til privatliv og til å bestemme over opplysninger om seg selv." },
    { fag: "Psykologi 1", term: "Selvbilde", def: "Hvordan vi oppfatter oss selv – sentralt hos Rogers." },
  ],
  metoder: [
    { fag: "Psykologi 1", term: "Metakognisjon", def: "Å tenke over egen tenkning og læring." },
    { fag: "Utdanningsvalg", term: "Mestring", def: "Følelsen av å få til noe." },
    { fag: "Psykologi 1", term: "Arbeidsminnet", def: "Baddeley og Hitch: aktivt korttidslager der vi bearbeider informasjon." },
  ],
  forslag: [
    { fag: "Samfunnsfag", term: "Ytringsfrihet", def: "Retten til å si og skrive det man mener. Voltaire kjempet for den." },
    { fag: "Politikk og menneskerettigheter", term: "Høring", def: "Organisasjoner og andre får uttale seg om forslag." },
    { fag: "Samfunnskunnskap", term: "Demokrati", def: "Folkestyre med frie valg, ytringsfrihet og maktfordeling." },
  ],
  // Noe kunne ikke hentes.
  nett: [
    { fag: "Informasjonsteknologi 1", term: "Ruter", def: "Sender data mellom nettverk." },
    { fag: "Utdanningsvalg", term: "Nettverk", def: "Personer man kjenner, som kan hjelpe med jobb og kontakter." },
    { fag: "Fysikk 2", term: "Treghet", def: "Legemers tendens til å fortsette i rett linje." },
  ],
  // Det man lette etter, finnes ikke.
  ukjent: [
    { fag: "Matematikk", term: "Ukjent", def: "Bokstaven i en likning som står for tallet vi skal finne, ofte x." },
    { fag: "Naturfag", term: "Hypotese", def: "En mulig, testbar forklaring eller forutsigelse." },
    { fag: "Informasjonsteknologi 1", term: "Variabel", def: "Navngitt lagringsplass for en verdi." },
  ],
  "404": [
    { fag: UTENFOR, term: "404", def: "Feilkoden du får når nettsiden ikke finnes." },
    { fag: "Matematikk", term: "Ukjent", def: "Bokstaven i en likning som står for tallet vi skal finne, ofte x." },
    { fag: "Informasjonsteknologi 1", term: "DNS", def: "Oversetter domenenavn til IP-adresser." },
  ],
} satisfies Record<string, [Viftekort, Viftekort, Viftekort]>;

export type Kortsett = keyof typeof KORTSETT;
