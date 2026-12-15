import type { Sted } from "./kart";
import type { Ting } from "./palass";

// Ett mentalt bilde per sted. Bruk navn, ikke rekkefølge i elevens kortstokk.
// Motivet kan være en konkret huskehjelp eller selve teksten på kortet.
const scener: Record<string, (motiv: string) => string> = {
  // Faraoens grav
  "den forseglede døra": m => `Trykk ${m} inn i leirseglet på døra.`,
  løvesenga: m => `Løvene på senga vokter ${m} mellom potene.`,
  gulltronen: m => `Riss ${m} inn i ryggen på gulltronen.`,
  stridsvogna: m => `Vognhjulet tegner ${m} i sanden.`,
  vokterstatuene: m => `Vokterne løfter ${m} mellom seg.`,
  vinkrukkene: m => `Mal ${m} rundt halsen på hver krukke.`,
  brødkurvene: m => `Brødkurven sprekker og avslører ${m}.`,
  buene: m => `Skyggen fra buene danner ${m} på veggen.`,
  brettspillet: m => `Flytt brikkene til de danner ${m}.`,
  alabastlampa: m => `Lampa lyser opp ${m} i taket.`,
  "den gylne helligdommen": m => `Bak den siste gulldøra finner du ${m}.`,
  veggmaleriet: m => `Mal ${m} mellom figurene på veggen.`,
  sarkofagen: m => `Løft steinlokket og finn ${m} i sarkofagen.`,
  gullmasken: m => `Gullmaskens øyne speiler ${m}.`,
  årene: m => `Dypp årene i maling og tegn ${m}.`,
  Anubis: m => `Anubis balanserer ${m} på snuten.`,
  kanopeskrinet: m => `Gudinnene gjemmer ${m} i kanopeskrinet.`,
  modellbåtene: m => `Modellbåtene frakter ${m} over bordkanten.`,
  smykkeskrinet: m => `Perlene i skrinet triller sammen og danner ${m}.`,
  tjenerfigurene: m => `De små figurene bærer ${m} på skuldrene.`,

  // Museet i Paris
  billettluka: m => `Billettluka spytter ut billetter med ${m}.`,
  garderoben: m => `Broder ${m} på den røde regnfrakken.`,
  bysten: m => `Marmorhodet balanserer ${m} på nesen.`,
  trappa: m => `Trappetrinnene lyser opp og viser ${m}.`,
  klokka: m => `Klokkeviserne tegner ${m} over tallene.`,
  fløyelstauet: m => `Bøy det røde fløyelstauet så det former ${m}.`,
  "den tomme plassen": m => `Fyll det tomme feltet på veggen med ${m}.`,
  vaktstolen: m => `Løft lua på vaktstolen og finn ${m}.`,
  radioen: m => `Ut av radioen svever ${m} på en lydbølge.`,
  avisa: m => `Forsiden av avisa fra 1911 viser ${m}.`,
  staffeliet: m => `Mal ${m} midt i landskapet på staffeliet.`,
  penselglasset: m => `De fem penslene maler ${m} helt av seg selv.`,
  forstørrelsesglasset: m => `Gjennom lupa ser du ${m} i en støvflekk.`,
  gullbladene: m => `Klipp ut ${m} i det tynne bladgullet.`,
  rammestativet: m => `Alle tre rammene i stativet viser ${m}.`,
  transportkassa: m => `Pakk ${m} inn i filten i transportkassa.`,
  gardinen: m => `Dra i snora og avslør ${m} bak gardinen.`,
  "Mona Lisa": m => `Mona Lisa tegner ${m} i lufta med fingeren.`,
  benken: m => `Når du reiser deg, viser avtrykket i benken ${m}.`,
  gjesteboka: m => `Det røde lesebåndet peker på ${m} i gjesteboka.`,

  // Huset i 1986
  støvlene: m => `Hvert støvelspor i søla viser ${m}.`,
  knaggen: m => `Sy ${m} på ryggen av den lilla jakka.`,
  telefonen: m => `Snurr telefonskiva til du ser ${m} i midten.`,
  nøkkelskapet: m => `Ugla på nøkkelskapet blunker og viser ${m}.`,
  skolesekken: m => `Åpne spennene og dra ${m} opp av sekken.`,
  kalenderen: m => `Riv av kalenderarket og finn ${m} bak datoen.`,
  brødboksen: m => `Rull opp lokket og finn ${m} mellom brødskivene.`,
  vaffeljernet: m => `Vaffeljernet preger ${m} i hvert hjerte.`,
  kjøkkenvekta: m => `Nåla på kjøkkenvekta peker på ${m} i stedet for tall.`,
  matpakka: m => `Løsne den blå strikken og pakk ut ${m}.`,
  "bilderørs-TV-en": m => `Fargestripene på TV-en smelter sammen til ${m}.`,
  platespilleren: m => `Den svarte plata snurrer med ${m} på etiketten.`,
  sofaen: m => `Mønsteret i sofateppet danner ${m}.`,
  lysbildefremviseren: m => `Hver gang magasinet klikker, viser fremviseren ${m}.`,
  lerretet: m => `På lerretet ser du ${m} ved det røde naustet.`,
  kofferten: m => `Fest et klistremerke med ${m} på kofferten.`,
  skiene: m => `Sporene etter skiene tegner ${m} i snøen.`,
  globusen: m => `Snurr globusen til lyset viser ${m} i havet.`,
  kassettstativet: m => `Tegn ${m} på den eneste gule kassetten.`,
  spilleren: m => `Kassettbåndet krøller seg til ${m} mellom hodetelefonene.`,

  // Kaffebaren
  dørbjella: m => `Hver gang bjella ringer, slipper den ut ${m}.`,
  avisbunten: m => `Knyt opp avisbunten og finn ${m} på forsiden.`,
  paraplystativet: m => `Slå opp den røde paraplyen og se ${m} på innsiden.`,
  menytavla: m => `Tegn ${m} med kritt i koppen på tavla.`,
  stumtjeneren: m => `Løft stråhatten og finn ${m} under bremmen.`,
  kverna: m => `Bønnene i kaffekverna danner ${m} mot glasset.`,
  espressomaskinen: m => `Dampen fra espressomaskinen former ${m}.`,
  melkekanna: m => `Tegn ${m} i skummet i melkekanna.`,
  koppetårnet: m => `Balanser ${m} på toppen av de fem koppene.`,
  kassa: m => `Trykk på kassa og få ${m} på kvitteringen.`,
  melsekken: m => `Bruk trespaden til å tegne ${m} i melet.`,
  eltebollen: m => `Deigen hever seg og former ${m} i bollen.`,
  kjevla: m => `Rull kjevla over deigen og lag et avtrykk av ${m}.`,
  ovnen: m => `Gjennom ovnsåpningen ser du et brød formet som ${m}.`,
  bakerista: m => `Legg hornene på rista så de danner ${m}.`,
  sitrontreet: m => `Skrell en sitron fra treet og form ${m} av skallet.`,
  avisbordet: m => `Spre avisene på bordet til bildene danner ${m}.`,
  kurvstolen: m => `Flett ${m} inn i ryggen på kurvstolen.`,
  marmorbordet: m => `Ta på brillene og se ${m} i marmormønsteret.`,
  fontenen: m => `Bronsefisken tegner ${m} med vannstrålen.`,
};

// Velg bare et faglig motiv når både begrep og betydning passer.
// «Art» kan f.eks. handle om biologi eller være engelsk for kunst.
const motiver: Record<string, [RegExp, string]> = {
  fotosyntese: [/lys|sukker|glukose/, "et blad som lager sukker i sola"],
  klorofyll: [/grøn|lys/, "et grønt nett som fanger sollys"],
  celleånding: [/energi|glukose/, "en celle som henter energi fra sukker"],
  økosystem: [/miljø|levende|organism/, "en hel skog i en vanndråpe"],
  næringskjede: [/spis|energi|eter/, "gress, en hare og en sulten rev"],
  produsent: [/organism|næring|fotosyntese/, "en plante som lager sin egen mat"],
  forbruker: [/organism|næringskjede/, "en hare som tygger gress"],
  nedbryter: [/død|organisk/, "en sopp som bryter ned løv"],
  art: [/avkom|organism|individ/, "to spurver med unger"],
  bestand: [/område|art|individ/, "alle elgene på ei øy"],
  populasjon: [/område|samme art/, "alle ørretene i ett tjern"],
  habitat: [/lever|levested|art/, "en frosk i sin egen dam"],
  symbiose: [/samliv|arter|organism/, "en klovnefisk i en sjøanemone"],
  konkurranse: [/ressurs|mat|føde/, "to ekorn som drar i samme nøtt"],
  rovdyr: [/dyr|jakt/, "en rev på jakt"],
  byttedyr: [/jakt|spist|tatt/, "en hare på flukt fra en rev"],
  arvestoff: [/arv|dna|genetisk/, "en tvunnet DNA-stige"],
  gen: [/dna|arvestoff/, "en markert bit av en DNA-tråd"],
  mutasjon: [/dna|arvestoff|genetisk/, "en DNA-kode med en byttet bokstav"],
  evolusjon: [/arv|generasjon|utvikling/, "fuglenebb som endres gjennom generasjoner"],
  "biologisk mangfold": [/art|natur|variasjon/, "en eng full av ulike arter"],
  fordamping: [/gass|damp/, "en vanndråpe som blir til damp"],
  kondensasjon: [/væske|damp|dråpe/, "damp som blir til vanndråper"],
  friksjon: [/kraft|bevegelse|flater/, "en brems som gnisser mot et hjul"],
  tyngdekraft: [/trekk|tiltrek|masse/, "et eple som faller mot jorda"],
  vannkraft: [/vann|energi/, "en foss som driver en turbin"],
  halveringstid: [/halv/, "åtte prikker som blir fire, så to"],
  atom: [/kjerne|grunnstoff|elektron/, "en kjerne omgitt av elektroner"],
  molekyl: [/atom/, "to sammenbundne atomer"],
  drivhuseffekt: [/varme|stråling/, "jorda under et teppe av gasser"],
  hypotese: [/test|undersøk|antak|prøv/, "et spørsmålstegn i et reagensglass"],
  problemstilling: [/spørsmål|undersøk/, "et spørsmålstegn under en lupe"],
  kildekritikk: [/kild|troverdig|pålitelig/, "en detektiv som gransker en avis"],
  primærkilde: [/første|original|samtid|direkte/, "en dagbok fra et øyenvitne"],
  sekundærkilde: [/kild|andre/, "en bok bygd av andres dagbøker"],
  ekkokammer: [/mening|syn|bekreft/, "en stemme som bare hører seg selv"],
  demokrati: [/folk|valg|stemm/, "folk som legger stemmesedler i en urne"],
  maktfordeling: [/makt|delt/, "en krone delt i tre"],
  urbanisering: [/by/, "en kø av flyttelass inn mot byen"],
  globalisering: [/verden|land|global/, "en jordklode surret inn i tråder"],
  "bærekraftig utvikling": [/framtid|fremtid|generasjon/, "et tre som gir barnebarna frukt"],
  "sirkulær økonomi": [/bruk|ressurs|avfall/, "en flaske som blir til en ny flaske"],
  budsjett: [/plan|inntekt|utgift/, "en sparegris med en handleplan"],
  renter: [/lån|peng|bank/, "en mynt som vokser i banken"],
  "renters rente": [/rent/, "en mynt som får både barn og barnebarn"],
  median: [/midt|sorter/, "den midterste i en høydesortert kø"],
  gjennomsnitt: [/sum|del/, "ulike glass som fylles like høyt"],
  prosent: [/hundre|100/, "én farget rute av hundre"],
  parabel: [/graf|kurve|andregrad/, "en ballbane formet som en bue"],
  nullpunkt: [/null|0|aksen/, "en graf som treffer x-aksen"],
  algoritme: [/steg|trinn|oppskrift/, "en robot som følger en oppskrift"],
  automatisering: [/maskin|automat|oppgav/, "en robot som overtar en jobb"],
  metafor: [/bilde|sammen|overfør/, "et hjerte av stein"],
  allitterasjon: [/lyd|bokstav|rim/, "fire frosker med fløyte"],
  patos: [/følel/, "en tåre på et talekort"],
  etos: [/tillit|troverdig/, "en taler med et tillitsstempel"],
};

// Sitér et holdepunkt fra selve definisjonen. Dette er to ord eleven
// skal se for seg sammen, ikke en påstand om at de betyr det samme.
const fyllord = new Set((
  "alle alene annen annet andre antall bare begge bestemt blant blir blitt bruker brukes bruke brukt " +
  "samme deler denne dette derfor disse eller etter finnes flere fordi form første fram gjennom " +
  "gjøre gjør hele hvert hverandre hvor hvem hvordan ikke ingen kunne laget mange mellom mindre " +
  "mest måten eksempel måles påvirker hver noen ofte omtrent over rundt selv sammen siden skal slik står store større svært " +
  "tallet tiden ulike under uten viser være vært what that with from when where their they which something"
).split(" "));

function holdepunkt(ord: string, svar: string): string {
  // Ved korte ordpar beholdes hele oversettelsen, også småordene.
  if (svar.length <= 22 && svar.split(/\s+/).length <= 3) return svar;
  if (/[=<>±√]/.test(svar)) return "";
  const ordlyd = ord.toLowerCase();
  let valgt = "";
  let best = 0;
  for (const treff of svar.matchAll(/[\p{L}\p{M}]+(?:-[\p{L}]+)*|\b[12]\d{3}(?:-tallet)?\b/gu)) {
    const tekst = treff[0];
    const liten = tekst.toLowerCase();
    if (tekst.length < 4 || fyllord.has(liten) || ordlyd.includes(liten)) continue;
    // Årstall og egennavn er ofte gode kjennetegn. Ved lik score beholdes første ord.
    const poeng = /^\d/.test(tekst) ? 17 : Math.min(tekst.length, 12) +
      (treff.index > 0 && tekst !== liten ? 4 : 0) + (treff.index === 0 ? 2 : 0);
    if (poeng > best) {
      valgt = tekst;
      best = poeng;
    }
  }
  return valgt;
}

export function huskebilde(sted: Sted, kort: Pick<Ting, "begrep" | "betydning" | "type">): string {
  const ord = kort.begrep.trim();
  const navn = ord.toLowerCase();
  const motiv = kort.type === "kort" && Object.hasOwn(motiver, navn) ? motiver[navn] : null;
  const svar = kort.betydning.trim().replace(/\.$/, "");
  let bilde = `«${ord}»`;
  if (motiv && motiv[0].test(svar.toLowerCase())) {
    bilde = motiv[1];
  } else {
    // Behold uttrykket samlet. En enkelt bokstav gir lite hjelp ved formler.
    const hint = kort.type === "formel" ? svar : holdepunkt(ord, svar);
    if (hint && hint.toLowerCase() !== navn && ord.length + hint.length <= 40) {
      bilde += ` og «${hint}»`;
    }
  }
  if (!Object.hasOwn(scener, sted.navn)) return `Se for deg ${bilde} ${sted.hvor}.`;
  return scener[sted.navn](bilde);
}
