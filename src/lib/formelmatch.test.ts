import { afterEach, describe, expect, it, vi } from "vitest";
import { erPar, formelNokkel, kanSpilles, lagRunde, PER_BRETT_BEGREP, sekunder, type Brikke } from "./formelmatch";
import type { Formel } from "./pensum";

const formel = (venstre: string, hoyre: string): Formel => ({ venstre, hoyre, navn: venstre });
const formler = (antall: number) => Array.from({ length: antall }, (_, i) => formel(`v${i}`, `h${i}`));

afterEach(() => {
  vi.restoreAllMocks();
});

it("formelNokkel fjerner mellomrom på begge sider og ser bort fra navnet", () => {
  expect(formelNokkel(formel(" f (x) ", "a x\t+ b"))).toBe("f(x)=ax+b");
});

it("kanSpilles krever minst tre ulike venstresider etter at mellomrom er fjernet", () => {
  const liste = [formel("f(x)", "x"), formel("f (x)", "x²"), formel("g(x)", "y")];
  expect(kanSpilles(liste)).toBe(false);
  expect(kanSpilles([...liste, formel("h(x)", "z")])).toBe(true);
});

it("erPar godtar begge rekkefølger og ulike mellomrom, men avviser feil side og feil formel", () => {
  const f = formel("f(x)", "ax + b");
  const v: Brikke = { id: "v", side: "venstre", tekst: "f (x)", formel: f };
  const h: Brikke = { id: "h", side: "hoyre", tekst: f.hoyre, formel: f };
  expect(erPar(v, h)).toBe(true);
  expect(erPar(h, v)).toBe(true);
  expect(erPar(v, v)).toBe(false);
  expect(erPar(h, h)).toBe(false);
  expect(erPar({ ...v, tekst: "g(x)" }, h)).toBe(false);
});

describe("lagRunde", () => {
  it.each([
    { antall: 0, storrelser: [] },
    { antall: 1, storrelser: [1] },
    { antall: 6, storrelser: [6] },
    { antall: 7, storrelser: [4, 3] },
    { antall: 8, storrelser: [4, 4] },
    { antall: 15, storrelser: [6, 6] },
    { antall: 12, perBrett: PER_BRETT_BEGREP, storrelser: [4, 4, 4] },
  ])("fordeler $antall formler på brett med $storrelser par", ({ antall, perBrett, storrelser }) => {
    const runde = lagRunde(formler(antall), perBrett);
    expect(runde.map((b) => b.formler.length)).toEqual(storrelser);
    const valgte = runde.flatMap((b) => b.formler.map(formelNokkel));
    expect(new Set(valgte).size).toBe(valgte.length);
  });

  it("gir hver brikke en unik id og nøyaktig én partner på eget brett", () => {
    const runde = lagRunde(formler(12));
    const ider = runde.flatMap((b) => b.brikker.map((brikke) => brikke.id));
    expect(new Set(ider).size).toBe(24);
    for (const brett of runde) {
      expect(brett.brikker).toHaveLength(2 * brett.formler.length);
      for (const brikke of brett.brikker) {
        expect(brikke.tekst).toBe(brikke.formel[brikke.side]);
        const partnere = brett.brikker.filter((andre) => erPar(brikke, andre));
        expect(partnere.map((p) => p.formel)).toEqual([brikke.formel]);
      }
    }
  });

  it("utelukker gjentatt tekst på tvers av sider og innenfor én formel", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const liste = [
      formel("A", "b h"),
      formel(" A ", "x"),
      formel("B", "bh"),
      formel("b h", "y"),
      formel("C", " C "),
      formel("D", "z"),
    ];
    expect(lagRunde(liste)[0].formler).toEqual([liste[0], liste[5]]);
  });

  it("kan bruke samme venstreside på ulike brett", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const liste = [formel("A", "x"), formel("A", "y"), ...formler(5)];
    const runde = lagRunde(liste);
    expect(runde[0].formler).toContain(liste[0]);
    expect(runde[1].formler).toContain(liste[1]);
  });

  it("fjerner et enslig par når et annet brett kan spilles", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const liste = [...formler(4), formel("A", "x"), formel("A", "y"), formel("A", "z")];
    expect(lagRunde(liste).map((b) => b.formler)).toEqual([liste.slice(0, 4)]);
  });
});

it("sekunder viser én desimal med komma", () => {
  expect(sekunder(0)).toBe("0,0 s");
  expect(sekunder(1_280)).toBe("1,3 s");
});
