// Sammenlign appens stopp med alle utsnitt og verifiser at alle bildene er med.
import { expect, it } from "vitest";
import { existsSync } from "node:fs";
import { GRAV } from "./kart";
import bilder from "../../../public/escape/grav/kart.json";

it("har fire rom og et bilde med treffpunkt for hvert sted i graven", () => {
  const alle: Record<string, { steder: Record<string, { x: number; y: number }> }> = bilder;
  const sjekk = (id: string, sted: string) => {
    const p = alle[id].steder[sted];
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(1);
    expect(p.y).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(1);
  };
  for (const rom of GRAV.rom) {
    const start = rom.nr === 1 ? "" : `r${rom.nr}-`;
    for (const { plass, fakta } of rom.steder) {
      expect(fakta?.length).toBeGreaterThan(0);
      sjekk("kart", `${rom.nr}-${plass}`);
      for (const navn of ["rom", "apen", "mork", "sted-" + plass]) sjekk(start + navn, String(plass));
    }
  }
  for (const id of Object.keys(alle)) {
    for (const type of ["avif", "webp"]) {
      for (const n of [1, 2]) {
        const sti = `public/escape/grav/${id}@${n}x.${type}`;
        expect(existsSync(sti), sti).toBe(true);
      }
    }
  }
});
