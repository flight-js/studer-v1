import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import katalog from "../../content/katalog.json";
import { KORTSETT, UTENFOR, type Viftekort } from "./kortsett";

const lapp = (k: Viftekort) => `${k.fag} | ${k.term} | ${k.def}`;

// Alle flashcardene i de fagene som er brukt.
function kortFraPensum() {
  const brukt = new Set(Object.values(KORTSETT).flat().map((k) => k.fag));
  const kort = new Set<string>();
  for (const t of katalog.trinn) {
    for (const f of t.fag.filter((f) => brukt.has(f.navn))) {
      const mappe = join("content", t.id, f.id);
      for (const fil of readdirSync(mappe).filter((n) => n.endsWith(".json"))) {
        const { flashcards = [] } = JSON.parse(readFileSync(join(mappe, fil), "utf8"));
        for (const k of flashcards) kort.add(lapp({ fag: f.navn, term: k.term, def: k.def }));
      }
    }
  }
  return kort;
}

describe("kortsett", () => {
  it("bruker bare flashcards som finnes ordrett i pensumet", () => {
    const pensum = kortFraPensum();
    const mangler = Object.values(KORTSETT).flat().filter((k) => k.fag !== UTENFOR && !pensum.has(lapp(k)));
    expect(mangler).toEqual([]);
  });

  it("har korte nok tekster til at de får plass på kortet", () => {
    for (const k of Object.values(KORTSETT).flat()) {
      expect(k.term.length).toBeLessThanOrEqual(18);
      expect(k.def.length).toBeLessThanOrEqual(80);
    }
  });
});
