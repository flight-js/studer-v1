import { afterEach, describe, expect, it, vi } from "vitest";
import type { Sporsmal } from "./pensum";
import { stokk, stokkAlternativer, stokkKjerneForst, stokkRunde } from "./stokk";

const oppgave: Sporsmal = {
  nokkel: "sum",
  type: "flervalg",
  tekst: "Hva er 2 + 2?",
  alternativer: ["4", "3", "5"],
  riktig: 0,
  forklaring: "2 + 2 = 4",
  kjerne: true,
  kilde: null,
  minne: "matte:sum",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("stokk", () => {
  it("gir en ny liste også for null eller ett element", () => {
    for (const liste of [[], [1]]) {
      const resultat = stokk(liste);
      expect(resultat).toEqual(liste);
      expect(resultat).not.toBe(liste);
    }
  });

  it("beholder duplikater og lar originalen stå urørt", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const liste = [1, 2, 2, 3];
    expect(stokk(liste)).toEqual([2, 2, 3, 1]);
    expect(liste).toEqual([1, 2, 2, 3]);
  });

  it("kan la hvert element bli stående på sin egen plass", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    expect(stokk([1, 2, 3])).toEqual([1, 2, 3]);
  });
});

describe("stokkAlternativer", () => {
  it("flytter fasiten med svaret og låser «Ingen av» sist", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const alternativer = ["  INGEN AV disse", "4", "3", "5"];
    const resultat = stokkAlternativer({ ...oppgave, alternativer, riktig: 1 });
    expect(resultat.alternativer).toEqual(["3", "5", "4", "  INGEN AV disse"]);
    expect(resultat.riktig).toBe(2);
    expect(alternativer).toEqual(["  INGEN AV disse", "4", "3", "5"]);
  });

  it("beholder «Ingen av dem» som fasit når det flyttes sist", () => {
    const resultat = stokkAlternativer({ ...oppgave, alternativer: ["Ingen av dem", "3", "5"] });
    expect(resultat.riktig).toBe(2);
    expect(resultat.alternativer[2]).toBe("Ingen av dem");
  });

  it("beholder rekkefølge og fasit for sant og usant", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const sporsmal: Sporsmal = { ...oppgave, type: "sant-usant", alternativer: ["Sant", "Usant"] };
    expect(stokkAlternativer(sporsmal)).toEqual(sporsmal);
  });
});

it("stokkKjerneForst stokker hver gruppe for seg", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const liste = [false, true, true, false].map((kjerne, id) => ({ kjerne, id }));
  expect(stokkKjerneForst(liste).map((x) => x.id)).toEqual([2, 1, 3, 0]);
});

it("stokkRunde setter kjernestoff først og stokker svarene i begge gruppene", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const ekstra = { ...oppgave, nokkel: "ekstra", kjerne: false };
  const runde = stokkRunde([ekstra, oppgave]);
  expect(runde.map((s) => s.nokkel)).toEqual(["sum", "ekstra"]);
  for (const s of runde) {
    expect(s.riktig).not.toBe(0);
    expect(s.alternativer[s.riktig]).toBe("4");
  }
});
