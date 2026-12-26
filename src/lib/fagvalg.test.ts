import { describe, expect, it, vi } from "vitest";
import type { Fremdrift } from "./pensum";

vi.mock("./supabase", () => ({ supabase: {} }));
const { begyntForst, delbart, nesteTema, status } = await import("./fagvalg");

const temaer = ["a", "b", "c", "repetisjon"].map((slug) => ({ id: `fag:${slug}`, slug }));
// Samme resultat i alle tre øvingene, så prosenten blir den som står her.
const ovd = (prosent: number, dag: number): Fremdrift => {
  const r = { beste: prosent, av: 100, sistOvd: `2026-12-${String(dag).padStart(2, "0")}T10:00:00Z` };
  return { flashcards: r, quiz: r, miniprove: r };
};

describe("nesteTema", () => {
  it("starter med det første temaet når ingenting er øvd på", () => {
    expect(nesteTema(temaer, {})).toEqual({ tema: temaer[0], hvorfor: "start" });
    expect(nesteTema(temaer, undefined)?.hvorfor).toBe("start");
  });

  it("fortsetter med det eleven øvde på sist, til det sitter noenlunde", () => {
    const f = { "fag:a": ovd(40, 1), "fag:b": ovd(30, 5) };
    expect(nesteTema(temaer, f)).toEqual({ tema: temaer[1], hvorfor: "fortsett" });
  });

  it("går videre til neste tema som ikke er begynt på", () => {
    expect(nesteTema(temaer, { "fag:b": ovd(80, 5) })).toEqual({ tema: temaer[2], hvorfor: "neste" });
    // Ingen etter det siste: da det første som ble hoppet over.
    expect(nesteTema(temaer, { "fag:c": ovd(80, 5) })).toEqual({ tema: temaer[0], hvorfor: "neste" });
  });

  it("foreslår det svakeste når alt er begynt på, og ingenting når alt er gjennomgått", () => {
    const f = { "fag:a": ovd(90, 1), "fag:b": ovd(70, 2), "fag:c": ovd(100, 3) };
    expect(nesteTema(temaer, f)).toEqual({ tema: temaer[1], hvorfor: "fortsett" });
    expect(nesteTema(temaer, { "fag:a": ovd(100, 1), "fag:b": ovd(100, 2), "fag:c": ovd(100, 3) })).toBeNull();
  });

  it("foreslår aldri repetisjonen", () => {
    expect(nesteTema([temaer[3]], {})).toBeNull();
  });
});

describe("status", () => {
  it("teller begynte temaer og regner snittet uten repetisjonen", () => {
    expect(status(temaer, { "fag:a": ovd(90, 1), "fag:repetisjon": ovd(50, 2) })).toEqual({ iGang: 2, prosent: 30 });
    expect(status([], undefined)).toEqual({ iGang: 0, prosent: 0 });
  });
});

describe("delbart", () => {
  it("deler bare lange ord, der de er satt sammen", () => {
    expect(delbart("Informasjonsteknologi 1")).toBe("Informasjons\u00adteknologi\u00a01");
    expect(delbart("Politikk og menneskerettigheter")).toBe("Politikk og menneske\u00adrettigheter");
    expect(delbart("Norsk")).toBe("Norsk");
    expect(delbart("Naturfag")).toBe("Naturfag");
  });
});

describe("begyntForst", () => {
  const fag = ["norsk", "tysk", "kjemi", "fysikk"].map((id) => ({ id }));
  const perFag = Object.fromEntries(fag.map((f) => [f.id, [{ id: `${f.id}:a`, slug: "a" }]]));
  const rekke = (f: Fremdrift | undefined | Record<string, Fremdrift>) =>
    begyntForst(fag, perFag, f as Record<string, Fremdrift>).map((x) => x.id);

  it("setter fagene eleven har begynt på først, det nyeste øverst", () => {
    expect(rekke({ "tysk:a": ovd(20, 3), "fysikk:a": ovd(10, 9) })).toEqual(["fysikk", "tysk", "norsk", "kjemi"]);
  });

  it("beholder rekkefølgen fra katalogen når ingenting er begynt på", () => {
    expect(rekke({})).toEqual(["norsk", "tysk", "kjemi", "fysikk"]);
    expect(rekke(undefined)).toEqual(["norsk", "tysk", "kjemi", "fysikk"]);
    // Prøvd, men uten noe riktig: ikke vist som begynt, så det skal ikke flyttes.
    expect(rekke({ "kjemi:a": ovd(0, 9) })).toEqual(["norsk", "tysk", "kjemi", "fysikk"]);
  });
});
