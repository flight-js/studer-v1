import { expect, it } from "vitest";
import { KART, SALEN } from "./kart";
import { huskebilde } from "./huskebilde";

const luke = SALEN.rom[0].steder[0];
const kort = { type: "kort" as const, begrep: "Fotosyntese", betydning: "Planter lager sukker i sollys." };

it("har en egen kort handling på hvert av de 80 stedene", () => {
  const steder = Object.values(KART).flatMap(k => k.rom.flatMap(r => r.steder));
  const bilder = steder.map(sted => huskebilde(sted, kort));
  expect(new Set(bilder).size).toBe(80);
  for (const bilde of bilder) {
    expect(bilde).toContain("et blad som lager sukker i sola");
    expect(bilde.split(" ").length).toBeLessThanOrEqual(18);
    expect(bilde).not.toMatch(/^Se for deg/);
  }
});

it("velger bilde ut fra både ordet og betydningen", () => {
  expect(huskebilde(luke, kort)).toBe("Billettluka spytter ut billetter med et blad som lager sukker i sola.");
  const art = { ...kort, begrep: "Art" };
  expect(huskebilde(luke, { ...art, betydning: "En gruppe individer som kan få fruktbart avkom." })).toContain("spurver");
  expect(huskebilde(luke, { ...art, betydning: "kunst" })).toContain("«Art» og «kunst»");
});

it("henter et ord eller årstall fra definisjonen uten å endre den", () => {
  const kortisol = { ...kort, begrep: "Kortisol", betydning: "stresshormon fra binyrene" };
  expect(huskebilde(luke, kortisol)).toContain("«Kortisol» og «stresshormon»");
  const pest = { ...kort, begrep: "Svartedauden", betydning: "pest som kom til Norge i 1349" };
  expect(huskebilde(luke, pest)).toContain("«Svartedauden» og «1349»");
  expect(huskebilde(luke, { ...pest, betydning: "på 1300-tallet" })).toContain("1300-tallet");
});

it("beholder ukjente ord og formler uten å gjette på en ny betydning", () => {
  const ukjent = { ...kort, begrep: "constructor", betydning: "x = y + z" };
  expect(huskebilde(luke, ukjent)).toBe("Billettluka spytter ut billetter med «constructor».");
  expect(huskebilde(luke, { type: "formel", begrep: "Fart", betydning: "v = s/t" })).toContain("«Fart» og «v = s/t»");
});
