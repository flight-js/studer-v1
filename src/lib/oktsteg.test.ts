import { afterEach, describe, expect, it, vi } from "vitest";
import { adresse, byttTil, gaaFram, tilbakeTil } from "./oktsteg";

function nettleser(studerSteg?: number, studerRang?: number) {
  const location = new URL("https://studer.no/metoder?fag=matte&tema=tall");
  const history = {
    state: { studerSteg, studerRang },
    pushState: vi.fn(),
    replaceState: vi.fn(),
    go: vi.fn(),
  };
  vi.stubGlobal("window", { location, history });
  return history;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("adresse", () => {
  it("endrer, legger til og sletter parametre uten å endre gjeldende adresse", () => {
    nettleser();
    expect(adresse({ fag: "språk & tekst", tema: null, steg: "2" })).toBe("?fag=spr%C3%A5k+%26+tekst&steg=2");
    expect(adresse({})).toBe("?fag=matte&tema=tall");
  });

  it("beholder tomme verdier og gir bare stien når siste parameter slettes", () => {
    nettleser();
    expect(adresse({ fag: "", tema: null })).toBe("?fag=");
    expect(adresse({ fag: null, tema: null })).toBe("/metoder");
  });
});

it("gaaFram øker dybden mens byttTil beholder den", () => {
  const historikk = nettleser(2, 3);
  gaaFram("?steg=4", 4);
  expect(historikk.pushState).toHaveBeenCalledWith({ studerSteg: 3, studerRang: 4 }, "", "?steg=4");
  byttTil("?steg=3", 3);
  expect(historikk.replaceState).toHaveBeenCalledWith({ studerSteg: 2, studerRang: 3 }, "", "?steg=3");
});

describe("tilbakeTil", () => {
  it.each([[4, 3, 1, -2], [1, 3, 0, -1]])(
    "går fra dybde %i og rang %i mot rang %i uten å gå forbi første steg",
    (dybde, rang, mal, hopp) => {
      const historikk = nettleser(dybde, rang);
      tilbakeTil(mal, "?fag=matte");
      expect(historikk.go).toHaveBeenCalledWith(hopp);
      expect(historikk.replaceState).not.toHaveBeenCalled();
    }
  );

  it("bytter adresse på stedet ved direkte inngang uten historikk", () => {
    const historikk = nettleser();
    tilbakeTil(1, "?fag=matte");
    expect(historikk.go).not.toHaveBeenCalled();
    expect(historikk.replaceState).toHaveBeenCalledWith({ studerSteg: 0, studerRang: 1 }, "", "?fag=matte");
  });
});
