// Kartene i escape room. Stedene (rom, plass, navn, hvor) må stemme med
// escape_plasser i supabase/migrations/*_escape_*.sql – rett
// begge steder. x og y er koordinater i planen (viewBox 0 0 360 230), brukt av
// 2D-visningen (components/escape/Plan.tsx).

export type KartId = "grav" | "salen" | "huset" | "kaffebar";

export type Sted = { plass: number; navn: string; hvor: string; fakta?: string; x: number; y: number };

// omrade: rommet i planen. dor: åpningen eleven kommer inn gjennom.
export type Rom = {
  nr: number;
  navn: string;
  omrade: { x: number; y: number; b: number; h: number };
  dor: { x: number; y: number };
  steder: Sted[];
};

export type Kart = {
  id: KartId;
  navn: string;
  bestemt: string; // «graven», til «Gå inn i graven»
  ingress: string;
  historie?: string;
  omRom?: string[];
  utgang: { x: number; y: number };
  rom: Rom[];
};

export const BREDDE = 360;
export const HOYDE = 230;

// Faraoens grav, tegnet etter planen av graven til Tutankhamon (KV62): trapp og
// gang ned til forkammeret, sidekammeret innenfor til venstre, gravkammeret
// bak vokterstatuene og skattkammeret innerst.
// Kilder til historie og fakta, samt avvik i utstillingen, står i docs/escape-graven.md.
// https://www-griffith.ames.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html
// https://gem.eg/collection/tutankhamun-galleries/artefacts/
export const GRAV: Kart = {
  id: "grav",
  navn: "Faraoens grav",
  bestemt: "graven",
  ingress: "Legg begrepene på steder i graven. Husk hvor de ligger, ellers kommer du deg ikke ut.",
  historie: "4. november 1922 fant laget til Howard Carter det første trappetrinnet. 26. november så Carter inn i forkammeret.",
  omRom: [
    "Trappa og gangen førte til dette rommet.",
    "En lav åpning førte fra forkammeret til sidekammeret.",
    "Bak vokterne lå rommet der Tutankhamon ble gravlagt.",
    "Fra gravkammeret var det åpent inn til skattene.",
  ],
  utgang: { x: 65, y: 10 },
  rom: [
    {
      nr: 1,
      navn: "Forkammeret",
      omrade: { x: 30, y: 62, b: 180, h: 68 },
      dor: { x: 65, y: 62 },
      steder: [
        { plass: 1, navn: "den forseglede døra", hvor: "ved den forseglede døra", fakta: "Seglene ble trykket inn i våt leire.", x: 64, y: 76 },
        { plass: 2, navn: "løvesenga", hvor: "på løvesenga", fakta: "To forgylte løver danner sidene på senga.", x: 92, y: 116 },
        { plass: 3, navn: "gulltronen", hvor: "på gulltronen", fakta: "På ryggstøet sitter Tutankhamon foran dronningen.", x: 126, y: 82 },
        { plass: 4, navn: "stridsvogna", hvor: "i stridsvogna", fakta: "Vognene lå i deler da graven ble åpnet.", x: 160, y: 116 },
        { plass: 5, navn: "vokterstatuene", hvor: "mellom vokterstatuene", fakta: "De to statuene voktet inngangen til gravkammeret.", x: 196, y: 90 },
      ],
    },
    {
      nr: 2,
      navn: "Sidekammeret",
      omrade: { x: 36, y: 158, b: 104, h: 62 },
      dor: { x: 58, y: 158 },
      steder: [
        { plass: 1, navn: "vinkrukkene", hvor: "blant vinkrukkene", fakta: "På krukkene står årgangen og navnet på vingården.", x: 50, y: 178 },
        { plass: 2, navn: "brødkurvene", hvor: "i brødkurvene", fakta: "Kongen fikk med seg mat i flettede kurver.", x: 70, y: 206 },
        { plass: 3, navn: "buene", hvor: "ved buene", fakta: "Sidekammeret var fullt av kister og annet utstyr.", x: 94, y: 180 },
        { plass: 4, navn: "brettspillet", hvor: "på brettspillet", fakta: "Spillet senet har tre rader med ti felt.", x: 112, y: 207 },
        { plass: 5, navn: "alabastlampa", hvor: "i alabastlampa", fakta: "Lyset slipper gjennom den tynne steinen.", x: 127, y: 174 },
      ],
    },
    {
      nr: 3,
      navn: "Gravkammeret",
      omrade: { x: 222, y: 26, b: 72, h: 140 },
      dor: { x: 222, y: 96 },
      steder: [
        { plass: 1, navn: "den gylne helligdommen", hvor: "i den gylne helligdommen", fakta: "Fire forgylte skap stod inni hverandre.", x: 244, y: 116 },
        { plass: 2, navn: "veggmaleriet", hvor: "på veggmaleriet", fakta: "Gravkammeret er det eneste rommet med malte scener.", x: 238, y: 42 },
        { plass: 3, navn: "sarkofagen", hvor: "i sarkofagen", fakta: "Steinkista stod inne i det innerste skapet.", x: 266, y: 60 },
        { plass: 4, navn: "gullmasken", hvor: "under gullmasken", fakta: "Masken dekket hodet og skuldrene til Tutankhamon.", x: 274, y: 92 },
        { plass: 5, navn: "årene", hvor: "ved årene", fakta: "Årene skulle brukes på reisen etter døden.", x: 276, y: 148 },
      ],
    },
    {
      nr: 4,
      navn: "Skattkammeret",
      omrade: { x: 306, y: 58, b: 46, h: 92 },
      dor: { x: 306, y: 104 },
      steder: [
        { plass: 1, navn: "Anubis", hvor: "hos Anubis", fakta: "Sjakalen forestiller Anubis, som beskyttet de døde.", x: 318, y: 104 },
        { plass: 2, navn: "kanopeskrinet", hvor: "i kanopeskrinet", fakta: "Fire gudinner voktet kongens indre organer.", x: 336, y: 72 },
        { plass: 3, navn: "modellbåtene", hvor: "i modellbåtene", fakta: "Kongen fikk med seg små kopier av båter.", x: 342, y: 100 },
        { plass: 4, navn: "smykkeskrinet", hvor: "i smykkeskrinet", fakta: "Se etter den blå billen blant perlene.", x: 338, y: 126 },
        { plass: 5, navn: "tjenerfigurene", hvor: "blant tjenerfigurene", fakta: "Figurene skulle gjøre arbeidet for kongen etter døden.", x: 322, y: 141 },
      ],
    },
  ],
};

// Rutene følger snittet i render.mjs. Kilder og rammefortellinger i docs/escape-kartforslag.md.
function nyttKart(
  id: KartId,
  navn: string,
  bestemt: string,
  historie: string,
  rom: [string, string, [string, string, string][]][],
): Kart {
  return {
    id, navn, bestemt, historie,
    ingress: `Legg begrepene på steder i ${bestemt}. Husk hvor de ligger for å komme deg ut.`,
    omRom: rom.map((r) => r[1]),
    utgang: { x: 16, y: 175 },
    rom: rom.map(([navn, , plasser], i) => {
      const x = i === 0 || i === 3 ? 16 : 194;
      const y = i < 2 ? 14 : 128;
      return {
        nr: i + 1,
        navn,
        omrade: { x, y, b: 150, h: 88 },
        dor: i === 2 ? { x: x + 75, y } : { x: i === 3 ? x + 150 : x, y: y + 44 },
        steder: plasser.map(([navn, hvor, fakta], j) => ({
          plass: j + 1, navn, hvor, fakta, x: x + 16 + j * 29, y: y + (j % 2 ? 57 : 32),
        })),
      };
    }),
  };
}

export const SALEN = nyttKart(
  "salen", "Museet i Paris", "museet",
  "Mona Lisa ble stjålet fra Louvre i 1911. Det tok over to år før maleriet kom til rette. Her kan du utforske en tenkt utstilling om tyveriet.",
  [
    ["Vestibylen", "Hent billetten og gå opp til portrettsalen.", [
      ["billettluka", "i billettluka", "En buet messingluke med en blå billettrull."],
      ["garderoben", "i garderoben", "En enslig rød regnfrakk på en krok."],
      ["bysten", "ved bysten", "Et marmorhode på en grønn sokkel."],
      ["trappa", "i trappa", "En bred steintrapp med et gyllent gelender."],
      ["klokka", "under klokka", "Et rundt ur med svarte romertall."],
    ]],
    ["Portrettsalen", "Finn feltet der maleriet mangler.", [
      ["fløyelstauet", "ved fløyelstauet", "To stolper med et rødt tau mellom."],
      ["den tomme plassen", "på den tomme plassen", "Et lyst rektangel på den røde veggen."],
      ["vaktstolen", "på vaktstolen", "En høy eikestol med en blå uniformslue."],
      ["radioen", "ved radioen", "En bærbar radio på en smal hylle."],
      ["avisa", "i avisa", "En oppslått avis fra 1911 i en glassmonter."],
    ]],
    ["Verkstedet", "Her kan du se hvordan en kopi blir til.", [
      ["staffeliet", "på staffeliet", "En halvferdig kopi av et landskap."],
      ["penselglasset", "i penselglasset", "Et glass med fem lange pensler."],
      ["forstørrelsesglasset", "under forstørrelsesglasset", "En stor linse på en svingarm."],
      ["gullbladene", "på gullbladene", "Et åpent hefte med flak av bladgull."],
      ["rammestativet", "i rammestativet", "Tre utskårne rammer på høykant."],
    ]],
    ["Galleriet", "Se etter portrettet mellom de grønne gardinene og benken.", [
      ["transportkassa", "i transportkassa", "En tom trekasse med fôr av filt."],
      ["gardinen", "bak gardinen", "Et grønt silkeforheng med snor."],
      ["Mona Lisa", "foran Mona Lisa", "En gjengivelse av portrettet i forgylt ramme."],
      ["benken", "på benken", "En lang benk trukket i mørkt skinn."],
      ["gjesteboka", "i gjesteboka", "Ei bok med et rødt lesebånd."],
    ]],
  ]
);

export const HUSET = nyttKart(
  "huset", "Huset i 1986", "huset",
  "I 1979 kom den første Walkman-spilleren. Nå er det lørdag i 1986. I dette huset ligger et opptak fra sommerferien.",
  [
    ["Gangen", "Du kommer inn fra regnet. Se etter telefonen.", [
      ["støvlene", "i støvlene", "To gule gummistøvler med våte såler."],
      ["knaggen", "på knaggen", "En lilla vindjakke med striper."],
      ["telefonen", "ved telefonen", "En grønn telefon med dreieskive."],
      ["nøkkelskapet", "i nøkkelskapet", "Et lite skap med en ugle på døra."],
      ["skolesekken", "i skolesekken", "En rød sekk med blanke spenner."],
    ]],
    ["Kjøkkenet", "Det lukter vafler på kjøkkenet.", [
      ["kalenderen", "på kalenderen", "En veggkalender fra 1986."],
      ["brødboksen", "i brødboksen", "En kremgul metallboks med rullelokk."],
      ["vaffeljernet", "i vaffeljernet", "Et oppslått jern med fem hjerter."],
      ["kjøkkenvekta", "på kjøkkenvekta", "En rund vekt med et grønt eple."],
      ["matpakka", "i matpakka", "En pakke i papir med blå strikk."],
    ]],
    ["Stua", "Familien har satt fram lysbilder fra ferien.", [
      ["bilderørs-TV-en", "på TV-en", "Et buet glass med et prøvebilde."],
      ["platespilleren", "på platespilleren", "En svart plate med rød etikett."],
      ["sofaen", "i sofaen", "En brun sofa med et heklet teppe."],
      ["lysbildefremviseren", "ved lysbildefremviseren", "Et lite apparat med rundt magasin."],
      ["lerretet", "på lerretet", "Et feriebilde av et rødt naust."],
    ]],
    ["Loftet", "Finn den gule kassetten og spilleren på loftet.", [
      ["kofferten", "i kofferten", "En grønn reisekoffert med klistremerker."],
      ["skiene", "mellom skiene", "To treski lent mot skråtaket."],
      ["globusen", "på globusen", "En globus med lys inni."],
      ["kassettstativet", "i kassettstativet", "Et stativ med én gul kassett."],
      ["spilleren", "i spilleren", "En åpen kassettspiller med skumputer på hodetelefonene."],
    ]],
  ]
);

export const KAFFEBAR = nyttKart(
  "kaffebar", "Kaffebaren", "kaffebaren",
  "Marmorbord og egne bord for aviser er typisk for kaffehusene i Wien. Følg morgenavisa gjennom vår egen kaffebar.",
  [
    ["Inngangen", "Dagens aviser ligger like innenfor døra.", [
      ["dørbjella", "under dørbjella", "En liten messingklokke på en fjær."],
      ["avisbunten", "i avisbunten", "Ferske aviser med hyssing rundt."],
      ["paraplystativet", "i paraplystativet", "En rød paraply i et høyt stativ."],
      ["menytavla", "på menytavla", "En svart tavle med en kritttegning av en kopp."],
      ["stumtjeneren", "på stumtjeneren", "En hattehylle på fot med en stråhatt."],
    ]],
    ["Disken", "Finn veien forbi disken der koppene står.", [
      ["kverna", "i kverna", "En glassbeholder med mørke bønner."],
      ["espressomaskinen", "ved espressomaskinen", "En kobbermaskin med to runde målere."],
      ["melkekanna", "i melkekanna", "Ei blank stålkanne med melkeskum."],
      ["koppetårnet", "i koppetårnet", "Fem skjeve kopper med blå kant."],
      ["kassa", "i kassa", "Et grønt kasseapparat med runde taster."],
    ]],
    ["Bakeriet", "Følg deigen fra bollen til bakerista.", [
      ["melsekken", "i melsekken", "En åpen sekk med en trespade."],
      ["eltebollen", "i eltebollen", "En gul bolle med hevet deig."],
      ["kjevla", "under kjevla", "Ei kjevle over et stykke deig."],
      ["ovnen", "i ovnen", "En steinovn med rund åpning."],
      ["bakerista", "på bakerista", "Ei rist med nystekte horn."],
    ]],
    ["Vinterhagen", "En fast gjest har lagt igjen brillene sine.", [
      ["sitrontreet", "i sitrontreet", "Et lite tre med tre gule sitroner."],
      ["avisbordet", "på avisbordet", "En vifte av aviser i treholdere."],
      ["kurvstolen", "i kurvstolen", "En flettet stol med en stripete pute."],
      ["marmorbordet", "på marmorbordet", "Et rundt bord med en kopp og lesebriller."],
      ["fontenen", "i fontenen", "Et lite steinbasseng med en fisk av bronse."],
    ]],
  ]
);

export const KART: Record<string, Kart> = { grav: GRAV, salen: SALEN, huset: HUSET, kaffebar: KAFFEBAR };

export function finnKart(id: string | null): Kart {
  return id && Object.hasOwn(KART, id) ? KART[id] : GRAV;
}

export const finnSted = (kart: Kart, rom: number, plass: number) =>
  kart.rom[rom - 1]?.steder.find((s) => s.plass === plass) ?? null;

// «på løvesenga» → «På løvesenga».
export const storForbokstav = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
