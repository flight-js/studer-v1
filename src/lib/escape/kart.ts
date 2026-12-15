// Kartene i escape room. Stedene (rom, plass, navn, hvor) må stemme med
// escape_plasser i supabase/migrations/20261214120000_escape_room.sql – rett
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

export const KART: Record<string, Kart> = { grav: GRAV };

export const finnSted = (kart: Kart, rom: number, plass: number) =>
  kart.rom[rom - 1]?.steder.find((s) => s.plass === plass) ?? null;

// «på løvesenga» → «På løvesenga».
export const storForbokstav = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
