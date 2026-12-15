// Åpninger til huskekoblingene: gjenstanden gjør noe med bildet av begrepet.
// «Fra støvlene vokser det» + «grønne blader som lager sukker i sollyset».
//
// Bildet (motivet) er alltid i ubestemt form og står sist, så setningen blir
// riktig på alle 80 stedene. Slaget sier hva motivet er, så verbet passer:
//   t ting · l noe som lever eller beveger seg · v noe som vokser
//   f noe som flyter, lyser eller lyder · s noe man leser eller ser tegnet
//   a alvorlige temaer: ingen gjenstand, se huskesetning()
//
// Høyst fire ord i åpningen og åtte i motivet gir høyst tolv ord til sammen.

export type Slag = "t" | "l" | "v" | "f" | "s" | "a";

// Koblingene ligger som «l en rev på jakt» i public/escape/husk/<fag>/<tema>.json,
// med begrepet som nøkkel. Skriv og sjekk dem med npm run content:huske.
export const huskenokkel = (begrep: string) => begrep.trim().toLowerCase().replace(/\s+/g, " ");

// Rekkefølge: t, l, v, f, s. Nøkkelen er navnet på stedet i kart.ts.
export const apninger: Record<string, [string, string, string, string, string]> = {
  // Faraoens grav
  "den forseglede døra": ["Bak gravdøra ligger det", "Bak gravdøra banker det", "Gjennom dørsprekken vokser det", "Under gravdøra renner det", "Seglet på døra viser"],
  løvesenga: ["Løvene på senga vokter", "På løvesenga hopper det", "Fra løvesenga vokser det", "Fra løvegapet strømmer det", "Løveklørne risser inn"],
  gulltronen: ["På gulltronen ligger det", "På gulltronen sitter det", "Rundt gulltronen vokser det", "Over gulltronen renner det", "Ryggen på tronen viser"],
  stridsvogna: ["Stridsvogna frakter", "Stridsvogna kjøres av", "I stridsvogna vokser det", "Fra vognhjulene spruter det", "Vognhjulene tegner"],
  vokterstatuene: ["Vokterstatuene løfter", "Mellom vokterstatuene danser det", "Mellom vokterstatuene vokser det", "Mellom vokterstatuene strømmer det", "Vokterstatuene peker på"],
  vinkrukkene: ["I vinkrukka ligger det", "Fra vinkrukka klatrer det", "Fra vinkrukka vokser det", "Fra vinkrukka renner det", "Vinkrukka er malt med"],
  brødkurvene: ["I brødkurven ligger det", "I brødkurven sover det", "Fra brødkurven vokser det", "Fra brødkurven siver det", "Brødet er stemplet med"],
  buene: ["Buen skyter ut", "Buen spennes av", "Rundt buen vokser det", "Fra buestrengen drypper det", "Buestrengen tegner"],
  brettspillet: ["På spillbrettet står det", "Over spillbrettet løper det", "Mellom spillbrikkene vokser det", "Over spillbrettet renner det", "Spillbrikkene danner"],
  alabastlampa: ["I alabastlampa ligger det", "Rundt alabastlampa danser det", "Fra alabastlampa vokser det", "Fra alabastlampa strømmer det", "Lampelyset tegner"],
  "den gylne helligdommen": ["I helligdommen står det", "Foran helligdommen danser det", "Fra helligdommen vokser det", "Fra helligdommen strømmer det", "Døra til helligdommen viser"],
  veggmaleriet: ["Figurene på veggen bærer", "På veggmaleriet danser det", "På veggmaleriet vokser det", "Fra veggmaleriet renner det", "Veggmaleriet viser"],
  sarkofagen: ["I sarkofagen ligger det", "Fra sarkofagen klatrer det", "Fra sarkofagen vokser det", "Fra sarkofagen siver det", "Sarkofaglokket er risset med"],
  gullmasken: ["Under gullmasken ligger det", "Gullmasken bæres av", "Fra gullmasken vokser det", "Fra gullmasken drypper det", "Gullmaskens øyne viser"],
  årene: ["På årebladet balanserer det", "Med årene ror det", "Fra årene vokser det", "Fra årene drypper det", "Årebladet er malt med"],
  Anubis: ["Anubis vokter", "På Anubis rir det", "Rundt Anubis vokser det", "Rundt Anubis strømmer det", "Halsbåndet til Anubis viser"],
  kanopeskrinet: ["I kanopeskrinet ligger det", "På kanopeskrinet sitter det", "Fra kanopeskrinet vokser det", "Fra kanopeskrinet siver det", "Gudinnene på skrinet viser"],
  modellbåtene: ["Modellbåten frakter", "I modellbåten ror det", "I modellbåten vokser det", "Rundt modellbåten bølger det", "Seilet på modellbåten viser"],
  smykkeskrinet: ["I smykkeskrinet glitrer det", "Fra smykkeskrinet kryper det", "Fra smykkeskrinet vokser det", "Fra smykkeskrinet strømmer det", "Perlene i skrinet danner"],
  tjenerfigurene: ["Tjenerfigurene bærer", "Tjenerfigurene hjelper", "Tjenerfigurene vanner", "Tjenerfigurene øser opp", "Tjenerfigurene risser inn"],

  // Museet i Paris
  billettluka: ["Billettluka spytter ut", "I billettluka sitter det", "Fra billettluka vokser det", "Fra billettluka strømmer det", "Museumsbilletten viser"],
  garderoben: ["I regnfrakken ligger det", "Regnfrakken brukes av", "Fra regnfrakken vokser det", "Fra regnfrakken drypper det", "Regnfrakken er brodert med"],
  bysten: ["Marmorhodet balanserer", "På marmorhodet sitter det", "Fra marmorhodet vokser det", "Fra marmornesen drypper det", "Marmorhodet er tatovert med"],
  trappa: ["Ned trappa ruller det", "Opp trappa løper det", "I trappa vokser det", "Ned trappa renner det", "Trappetrinnene viser"],
  klokka: ["Under klokka henger det", "På klokkeviserne klatrer det", "Fra klokka vokser det", "Fra klokka strømmer det", "Klokkeviserne tegner"],
  fløyelstauet: ["Bak fløyelstauet står det", "Over fløyelstauet hopper det", "Langs fløyelstauet vokser det", "Under fløyelstauet renner det", "Fløyelstauet former"],
  "den tomme plassen": ["I tomrommet henger det", "I tomrommet poserer det", "I tomrommet vokser det", "Fra tomrommet strømmer det", "I tomrommet lyser det"],
  vaktstolen: ["Under vaktlua ligger det", "På vaktstolen sitter det", "Fra vaktstolen vokser det", "Over vaktstolen renner det", "Vaktlua er merket med"],
  radioen: ["I radioen rasler det", "I radioen synger det", "Fra radioen vokser det", "Fra radioen strømmer det", "Radionåla peker på"],
  avisa: ["Avisa er pakket rundt", "På avisforsiden poserer det", "Fra avisa vokser det", "Fra avisa strømmer det", "Forsiden av avisa viser"],
  staffeliet: ["På staffeliet står det", "Ved staffeliet maler det", "På staffeliet vokser det", "Fra staffeliet drypper det", "Lerretet på staffeliet viser"],
  penselglasset: ["Mellom penslene står det", "Penslene svinges av", "Fra penselglasset vokser det", "Fra penslene drypper det", "Penslene maler"],
  forstørrelsesglasset: ["Under lupa ligger det", "Under lupa kryper det", "Under lupa vokser det", "Under lupa strømmer det", "Lupa avslører"],
  gullbladene: ["Bladgullet dekker", "På bladgullet danser det", "Mellom gullbladene vokser det", "Fra gullbladene drypper det", "I bladgullet skinner det"],
  rammestativet: ["I gullramma henger det", "Gjennom gullramma klatrer det", "Rundt gullramma vokser det", "Fra gullramma renner det", "De tre rammene viser"],
  transportkassa: ["I transportkassa ligger det", "I transportkassa sover det", "Fra transportkassa vokser det", "Fra transportkassa siver det", "Transportkassa er stemplet med"],
  gardinen: ["Bak gardinen står det", "Bak gardinen danser det", "Langs gardinen vokser det", "Gjennom gardinen siver det", "Gardinen er brodert med"],
  "Mona Lisa": ["Mona Lisa holder", "Mona Lisa smiler til", "Mona Lisa vanner", "Mona Lisa beundrer", "Mona Lisa tegner"],
  benken: ["På benken ligger det", "På benken sitter det", "Under benken vokser det", "Under benken renner det", "Avtrykket i benken viser"],
  gjesteboka: ["Mellom boksidene ligger det", "I gjesteboka skriver det", "Fra gjesteboka vokser det", "Fra gjesteboka siver det", "Gjesteboka er fylt med"],

  // Huset i 1986
  støvlene: ["I støvelen ligger det", "Fra støvelen klatrer det", "Fra støvlene vokser det", "Fra støvlene renner det", "Støvelsålene stempler"],
  knaggen: ["På knaggen henger det", "Den lilla jakka kler", "Fra jakkelomma vokser det", "Fra jakkeermet renner det", "Jakkeryggen er brodert med"],
  telefonen: ["På telefonrøret balanserer det", "I telefonen roper det", "Fra telefonrøret vokser det", "Fra telefonrøret strømmer det", "Dreieskiva viser"],
  nøkkelskapet: ["I nøkkelskapet henger det", "I nøkkelskapet bor det", "Fra nøkkelskapet vokser det", "Fra nøkkelskapet siver det", "Ugla på nøkkelskapet viser"],
  skolesekken: ["I skolesekken ligger det", "Fra skolesekken kryper det", "Fra skolesekken vokser det", "Fra skolesekken siver det", "Skolesekken er merket med"],
  kalenderen: ["Bak kalenderarket ligger det", "På kalenderbildet poserer det", "Fra kalenderen vokser det", "Fra kalenderen strømmer det", "Kalenderen viser"],
  brødboksen: ["I brødboksen ligger det", "I brødboksen sover det", "Fra brødboksen vokser det", "Fra brødboksen siver det", "Rullelokket er malt med"],
  vaffeljernet: ["På vaffeljernet ligger det", "Rundt vaffeljernet danser det", "Fra vaffeljernet vokser det", "Fra vaffeljernet strømmer det", "Vaffeljernet preger"],
  kjøkkenvekta: ["På kjøkkenvekta ligger det", "På kjøkkenvekta balanserer det", "Fra kjøkkenvekta vokser det", "Over kjøkkenvekta renner det", "Nåla på kjøkkenvekta viser"],
  matpakka: ["I matpakka ligger det", "Matpakka deles av", "Fra matpakka vokser det", "Fra matpakka siver det", "Matpapiret er stemplet med"],
  "bilderørs-TV-en": ["På TV-en snurrer det", "På TV-en danser det", "Fra TV-en vokser det", "Fra TV-en strømmer det", "TV-skjermen viser"],
  platespilleren: ["På plata snurrer det", "På plata danser det", "Fra platespilleren vokser det", "Fra platespilleren strømmer det", "Plateetiketten viser"],
  sofaen: ["Under sofaputa ligger det", "I sofaen sitter det", "Mellom sofaputene vokser det", "Under sofaen renner det", "Sofateppet er heklet med"],
  lysbildefremviseren: ["I fremviserlyset svever det", "I fremviserlyset danser det", "I fremviserlyset vokser det", "I fremviserlyset bølger det", "Lysbildefremviseren klikker fram"],
  lerretet: ["På lerretet ligger det", "Fra lerretet hopper det", "Fra lerretet vokser det", "Fra lerretet renner det", "Lerretet viser"],
  kofferten: ["I kofferten ligger det", "I kofferten reiser det", "Fra kofferten vokser det", "Fra kofferten siver det", "Klistremerket på kofferten viser"],
  skiene: ["Mellom skiene ligger det", "På skiene suser det", "Langs skiene vokser det", "Fra skiene drypper det", "Skisporene tegner"],
  globusen: ["På globusen balanserer det", "Rundt globusen løper det", "På globusen vokser det", "Rundt globusen strømmer det", "På globusen lyser det"],
  kassettstativet: ["I kassettstativet står det", "I kassettstativet klatrer det", "Fra kassettstativet vokser det", "Fra kassettstativet strømmer det", "Den gule kassetten viser"],
  spilleren: ["I kassettspilleren snurrer det", "Hodetelefonene brukes av", "Fra hodetelefonene vokser det", "Fra hodetelefonene strømmer det", "Kassettbåndet former"],

  // Kaffebaren
  dørbjella: ["Under dørbjella dingler det", "Dørbjella ringes av", "Fra dørbjella vokser det", "Fra dørbjella strømmer det", "Dørbjella er gravert med"],
  avisbunten: ["I avisbunten ligger det", "På avisbunten sitter det", "Fra avisbunten vokser det", "Fra avisbunten siver det", "Den øverste avisa viser"],
  paraplystativet: ["I paraplyen ligger det", "Under paraplyen danser det", "Fra paraplyen vokser det", "På paraplyen regner det", "Paraplyen er malt med"],
  menytavla: ["Menytavla frister med", "Foran menytavla venter det", "Fra menytavla vokser det", "Fra menytavla drypper det", "Krittet på menytavla viser"],
  stumtjeneren: ["Under stråhatten ligger det", "Stråhatten brukes av", "Fra stråhatten vokser det", "Fra stråhatten renner det", "Stråhatten er pyntet med"],
  kverna: ["I kaffekverna rasler det", "Kaffekverna sveives av", "Fra kaffekverna vokser det", "Fra kaffekverna strømmer det", "Kaffebønnene danner"],
  espressomaskinen: ["Espressomaskinen lager", "Espressomaskinen styres av", "Fra espressomaskinen vokser det", "Fra espressomaskinen damper det", "Måleren på espressomaskinen viser"],
  melkekanna: ["I melkekanna flyter det", "I melkeskummet bader det", "Fra melkekanna vokser det", "Fra melkekanna renner det", "Melkeskummet danner"],
  koppetårnet: ["På koppetårnet balanserer det", "På koppetårnet klatrer det", "Fra koppetårnet vokser det", "Over koppetårnet renner det", "Koppene er malt med"],
  kassa: ["I kassaskuffen ligger det", "Bak kassa står det", "Fra kassaskuffen vokser det", "Fra kassaskuffen strømmer det", "Tallvinduet på kassa viser"],
  melsekken: ["I melsekken ligger det", "I melsekken graver det", "Fra melsekken vokser det", "Fra melsekken drysser det", "Trespaden tegner"],
  eltebollen: ["I eltebollen ligger det", "Deigen eltes av", "Fra deigen vokser det", "I eltebollen bobler det", "Deigen former"],
  kjevla: ["Under kjevla ligger det", "Kjevla rulles av", "Bak kjevla vokser det", "Under kjevla renner det", "Kjevla preger"],
  ovnen: ["Foran bakerovnen står det", "Foran bakerovnen danser det", "Rundt bakerovnen vokser det", "Rundt bakerovnen strømmer det", "Brødskorpa er risset med"],
  bakerista: ["På bakerista ligger det", "Ved bakerista venter det", "Rundt bakerista vokser det", "Over bakerista strømmer det", "Hornene på rista danner"],
  sitrontreet: ["I sitrontreet henger det", "I sitrontreet klatrer det", "På sitrontreet vokser det", "Fra sitronene drypper det", "Sitronskallet former"],
  avisbordet: ["På avisbordet ligger det", "Ved avisbordet leser det", "Fra avisbordet vokser det", "Over avisbordet renner det", "Avisene på bordet viser"],
  kurvstolen: ["I kurvstolen ligger det", "I kurvstolen gynger det", "Gjennom kurvstolen vokser det", "Under kurvstolen renner det", "Kurvstolen er flettet med"],
  marmorbordet: ["På marmorbordet står det", "Rundt marmorbordet løper det", "Fra marmorbordet vokser det", "Over marmorbordet renner det", "Årene i marmoren danner"],
  fontenen: ["I fontenen flyter det", "I fontenen bader det", "I fontenen vokser det", "Bronsefisken spruter ut", "Vannstrålen tegner"],
};

const plass: Record<Exclude<Slag, "a">, number> = { t: 0, l: 1, v: 2, f: 3, s: 4 };

// Samme sted og samme bilde gir alltid samme setning. Holocaust, terror, overgrep
// og lignende kobles aldri til en gjenstand: da står bare det nøkterne bildet.
export function huskesetning(sted: string, kobling: string): string | null {
  const slag = kobling[0] as Slag;
  const tekst = kobling.slice(2);
  if (slag === "a") return `Se for deg ${tekst}.`;
  if (!Object.hasOwn(apninger, sted)) return null;
  return `${apninger[sted][plass[slag]]} ${tekst}.`;
}
