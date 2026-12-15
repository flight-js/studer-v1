// Sammenlign appens stopp med alle utsnitt og verifiser at alle bildene er med.
import { expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { KART, finnKart } from "./kart";

it("åpner graven for eldre eller ukjente lenker", () => {
  for (const id of [null, "", "ukjent", "constructor", "__proto__"]) expect(finnKart(id)).toBe(KART.grav);
});

it.each(Object.values(KART))("$navn har fire rom, tjue steder og riktige treffpunkt", (kart) => {
  expect(finnKart(kart.id)).toBe(kart);
  expect(kart.rom).toHaveLength(4);
  const mappe = "supabase/migrations";
  const fil = readdirSync(mappe).find((f) => f.endsWith("_escape_" + kart.id + ".sql"));
  const sql = fil ? readFileSync(mappe + "/" + fil, "utf8") : "";
  if (kart.id !== "grav") expect(fil).toBeDefined();
  const bilder = JSON.parse(readFileSync(`public/escape/${kart.id}/kart.json`, "utf8"));
  const alle: Record<string, { steder: Record<string, { x: number; y: number }> }> = bilder;
  const sjekk = (id: string, sted: string) => {
    const p = alle[id].steder[sted];
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(1);
    expect(p.y).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(1);
  };
  for (const rom of kart.rom) {
    expect(rom.steder).toHaveLength(5);
    const start = rom.nr === 1 ? "" : `r${rom.nr}-`;
    for (const { plass, fakta, navn, hvor } of rom.steder) {
      expect(fakta?.length).toBeGreaterThan(0);
      if (sql) expect(sql).toContain(`('${kart.id}', ${rom.nr}, ${plass}, '${navn}', '${hvor}',`);
      sjekk("kart", `${rom.nr}-${plass}`);
      for (const navn of ["rom", "apen", "mork", "sted-" + plass]) sjekk(start + navn, String(plass));
    }
  }
  for (const id of Object.keys(alle)) {
    for (const type of ["avif", "webp"]) {
      for (const n of [1, 2]) {
        const sti = `public/escape/${kart.id}/${id}@${n}x.${type}`;
        expect(existsSync(sti), sti).toBe(true);
      }
    }
  }
});
