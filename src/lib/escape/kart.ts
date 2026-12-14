// Kartene i escape room. Stedene (rom, plass, navn, hvor) må stemme med
// escape_plasser i supabase/migrations/20261214120000_escape_room.sql – rett
// begge steder. x og y er koordinater i planen (viewBox 0 0 360 230), brukt av
// 2D-visningen (components/escape/Plan.tsx).

export type KartId = "grav" | "salen" | "huset" | "kaffebar";

export type Sted = { plass: number; navn: string; hvor: string; x: number; y: number };

// omrade: rommet i planen. dor: åpningen eleven kommer inn gjennom.
export type Rom = {
  nr: number;
  navn: string;
  fakta: string;
  omrade: { x: number; y: number; b: number; h: number };
  dor: { x: number; y: number };
  steder: Sted[];
};

export type Kart = {
  id: KartId;
  navn: string;
  bestemt: string; // «graven», til «Gå inn i graven»
  ingress: string;
  utgang: { x: number; y: number };
  rom: Rom[];
};

export const BREDDE = 360;
export const HOYDE = 230;

// Faraoens grav, tegnet etter planen av graven til Tutankhamon (KV62): trapp og
// gang ned til forkammeret, sidekammeret innenfor til venstre, gravkammeret
// bak vokterstatuene og skattkammeret innerst. Faktaene er korte og
// etterprøvbare (Howard Carter fant graven i november 1922).
export const GRAV: Kart = {
  id: "grav",
  navn: "Faraoens grav",
  bestemt: "graven",
  ingress: "Fire kamre under Kongenes dal, fulle av gull og ting kongen skulle ha med seg etter døden.",
  utgang: { x: 65, y: 10 },
  rom: [
    {
      nr: 1,
      navn: "Forkammeret",
      fakta: "Da Howard Carter åpnet graven i november 1922, var forkammeret fullt av forgylte senger, kister og stridsvogner som var tatt fra hverandre.",
      omrade: { x: 30, y: 62, b: 180, h: 68 },
      dor: { x: 65, y: 62 },
      steder: [
        { plass: 1, navn: "den forseglede døra", hvor: "ved den forseglede døra", x: 64, y: 76 },
        { plass: 2, navn: "løvesenga", hvor: "på løvesenga", x: 92, y: 116 },
        { plass: 3, navn: "gulltronen", hvor: "på gulltronen", x: 126, y: 82 },
        { plass: 4, navn: "stridsvogna", hvor: "i stridsvogna", x: 160, y: 116 },
        { plass: 5, navn: "vokterstatuene", hvor: "mellom vokterstatuene", x: 196, y: 90 },
      ],
    },
    {
      nr: 2,
      navn: "Sidekammeret",
      fakta: "Sidekammeret var stappfullt av vin, mat, møbler og spill – alt kongen skulle trenge etter døden. Det ble tømt sist av alle rommene.",
      omrade: { x: 36, y: 158, b: 104, h: 62 },
      dor: { x: 58, y: 158 },
      steder: [
        { plass: 1, navn: "vinkrukkene", hvor: "blant vinkrukkene", x: 50, y: 178 },
        { plass: 2, navn: "brødkurvene", hvor: "i brødkurvene", x: 70, y: 206 },
        { plass: 3, navn: "buene", hvor: "ved buene", x: 94, y: 180 },
        { plass: 4, navn: "brettspillet", hvor: "på brettspillet", x: 112, y: 207 },
        { plass: 5, navn: "alabastlampa", hvor: "i alabastlampa", x: 127, y: 174 },
      ],
    },
    {
      nr: 3,
      navn: "Gravkammeret",
      fakta: "Gravkammeret er det eneste rommet med malte vegger. Inne i de forgylte helligdommene lå sarkofagen, og innerst lå kongen med gullmasken.",
      omrade: { x: 222, y: 26, b: 72, h: 140 },
      dor: { x: 222, y: 96 },
      steder: [
        { plass: 1, navn: "den gylne helligdommen", hvor: "i den gylne helligdommen", x: 244, y: 116 },
        { plass: 2, navn: "veggmaleriet", hvor: "på veggmaleriet", x: 238, y: 42 },
        { plass: 3, navn: "sarkofagen", hvor: "i sarkofagen", x: 266, y: 60 },
        { plass: 4, navn: "gullmasken", hvor: "under gullmasken", x: 274, y: 92 },
        { plass: 5, navn: "årene", hvor: "ved årene", x: 276, y: 148 },
      ],
    },
    {
      nr: 4,
      navn: "Skattkammeret",
      fakta: "Ved inngangen til skattkammeret lå Anubis på vakt. Bak ham sto skrinet med krukkene til kongens indre organer, og kister fulle av små tjenerfigurer.",
      omrade: { x: 306, y: 58, b: 46, h: 92 },
      dor: { x: 306, y: 104 },
      steder: [
        { plass: 1, navn: "Anubis", hvor: "hos Anubis", x: 318, y: 104 },
        { plass: 2, navn: "kanopeskrinet", hvor: "i kanopeskrinet", x: 336, y: 72 },
        { plass: 3, navn: "modellbåtene", hvor: "i modellbåtene", x: 342, y: 100 },
        { plass: 4, navn: "smykkeskrinet", hvor: "i smykkeskrinet", x: 338, y: 126 },
        { plass: 5, navn: "tjenerfigurene", hvor: "blant tjenerfigurene", x: 322, y: 141 },
      ],
    },
  ],
};

export const KART: Record<string, Kart> = { grav: GRAV };

export const finnSted = (kart: Kart, rom: number, plass: number) =>
  kart.rom[rom - 1]?.steder.find((s) => s.plass === plass) ?? null;

// «på løvesenga» → «På løvesenga».
export const storForbokstav = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
