import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { KART } from "./kart";
import { apninger, huskenokkel, huskesetning } from "./huskesteder";

const steder = Object.values(KART).flatMap((k) => k.rom.flatMap((r) => r.steder.map((s) => s.navn)));
const ord = (s: string) => s.trim().split(/\s+/).length;
const ROT = "public/escape/husk";
const filer = readdirSync(ROT, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".json"));

it("har fem korte åpninger på hvert av de 80 stedene", () => {
  expect(steder).toHaveLength(80);
  expect(Object.keys(apninger).sort()).toEqual([...steder].sort());
  for (const liste of Object.values(apninger)) {
    expect(liste).toHaveLength(5);
    for (const a of liste) expect(ord(a)).toBeLessThanOrEqual(4);
  }
});

it("gir samme setning på samme sted hver gang", () => {
  expect(huskesetning("støvlene", "v et blad som lager sukker av sollys")).toBe(
    "Fra støvlene vokser det et blad som lager sukker av sollys.");
  expect(huskesetning("benken", "l en rev på jakt")).toBe("På benken sitter det en rev på jakt.");
  expect(huskesetning("et sted som ikke finnes", "l en rev på jakt")).toBeNull();
});

it("kobler aldri alvorlige temaer til en gjenstand", () => {
  for (const sted of steder) expect(huskesetning(sted, "a et navn hugget i stein")).toBe("Se for deg et navn hugget i stein.");
});

it("finner kortet uansett store bokstaver og mellomrom", () => {
  expect(huskenokkel("  Art  og Underart ")).toBe("art og underart");
});

// Dekningen mot pensum sjekkes av npm run content:huske. Dette fanger ødelagte filer.
it("har bare korte bilder uten kopier i filene", () => {
  expect(filer.length).toBeGreaterThan(800);
  const feil: string[] = [];
  for (const fil of filer) {
    const bilder = Object.entries(JSON.parse(readFileSync(join(ROT, fil), "utf8")) as Record<string, string>);
    if (new Set(bilder.map(([, b]) => b)).size !== bilder.length) feil.push(`${fil}: kopi`);
    for (const [n, b] of bilder) {
      if (n !== huskenokkel(n) || !/^[tlvfsa] \S/.test(b) || ord(b.slice(2)) > 8) feil.push(`${fil}: ${n}`);
    }
  }
  expect(feil).toEqual([]);
});
