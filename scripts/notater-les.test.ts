import { describe, expect, it, vi } from "vitest";
import { antallSider, lesebolker, nestenTomt, sporTrygt, type KiSvar } from "../supabase/functions/notater/les";

const pdf = (innhold: string) => `data:application/pdf;base64,${btoa(innhold)}`;
const medSider = (n: number) => pdf(`%PDF-1.4 << /Type /Pages /Count ${n} >> ${"<< /Type /Page /Parent 1 0 R >> ".repeat(n)}`);
const tekstI = (bolk: Record<string, unknown>[]) => bolk.find((d) => d.type === "text")!.text as string;

describe("antallSider", () => {
  it("teller sidene, men ikke selve sidelista", () => {
    expect(antallSider(medSider(12))).toBe(12);
    expect(antallSider(pdf("<</Type/Page>><</Type/Page/X 1>><</Type/Pages>>"))).toBe(2);
  });
  it("gir null når sidelista er komprimert eller fila er ødelagt", () => {
    expect(antallSider(pdf("%PDF-1.7 << /Type /ObjStm >>"))).toBeNull();
    expect(antallSider(pdf("<< /Type /Page >> << /Type /ObjStm >>"))).toBeNull();
    expect(antallSider("data:application/pdf;base64,%%%")).toBeNull();
  });
});

describe("lesebolker", () => {
  it("deler en PDF på 13 sider i fire bolker som dekker hver side én gang", () => {
    const bolker = lesebolker([], { navn: "bok.pdf", data: medSider(13) });
    expect(bolker.map(tekstI).map((t) => t.match(/bare side (\d+)(?: til (\d+))?/)!.slice(1))).toEqual([
      ["1", "4"],
      ["5", "8"],
      ["9", "12"],
      ["13", undefined],
    ]);
    expect(bolker.every((b) => b.some((d) => d.type === "file"))).toBe(true);
  });
  it("holder seg til åtte bolker også for lange PDF-er", () => {
    const bolker = lesebolker([], { navn: "bok.pdf", data: medSider(100) });
    expect(bolker.length).toBeLessThanOrEqual(8);
    expect(tekstI(bolker.at(-1)!)).toContain("til 100");
  });
  it("sender PDF-en hel når den er kort eller ikke kan telles", () => {
    expect(lesebolker([], { navn: "a.pdf", data: medSider(3) })).toHaveLength(1);
    expect(lesebolker([], { navn: "a.pdf", data: pdf("/ObjStm") })).toHaveLength(1);
  });
  it("deler bildene i rekkefølge", () => {
    const bilder = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const bolker = lesebolker(bilder, null);
    expect(bolker).toHaveLength(3);
    expect(bolker.flat().filter((d) => d.type === "image_url").map((d) => (d.image_url as { url: string }).url)).toEqual(bilder);
    expect(tekstI(bolker[1])).toContain("bilde 4–6 av 8");
    expect(lesebolker(["a"], null)).toHaveLength(1);
  });
  it("lager ingen bolker uten bilder og PDF", () => expect(lesebolker([], null)).toEqual([]));
});

describe("sporTrygt", () => {
  const svar = (tekst: string, avkortet = false): KiSvar => ({ tekst, avkortet });
  const opts = { resonnering: "low", frist: 100_000, heltSvar: false, na: () => 0 };

  it("prøver på nytt uten resonnering når modellen brukte alt på å tenke", async () => {
    const kall = vi.fn().mockResolvedValueOnce(svar("", true)).mockResolvedValueOnce(svar("Middelalderen"));
    expect(await sporTrygt(kall, opts)).toBe("Middelalderen");
    expect(kall.mock.calls.map((k) => k[0])).toEqual(["low", "none"]);
  });
  it("melder en teknisk feil, aldri et tomt svar, når det også feiler", async () => {
    await expect(sporTrygt(async () => svar("", true), opts)).rejects.toThrow("kuttet");
  });
  it("beholder en avskrift som mangler slutten, men ikke halv JSON", async () => {
    const kuttet = async () => svar('{"a": 1', true);
    expect(await sporTrygt(kuttet, { ...opts, resonnering: "none" })).toBe('{"a": 1');
    await expect(sporTrygt(kuttet, { ...opts, heltSvar: true })).rejects.toThrow("kuttet");
  });
  it("starter ikke et nytt forsøk når tiden er ute", async () => {
    let tid = 0;
    const kall = vi.fn(async () => {
      tid = 97_000;
      return svar("", true);
    });
    await expect(sporTrygt(kall, { ...opts, na: () => tid })).rejects.toThrow("tiden er ute");
    expect(kall).toHaveBeenCalledTimes(1);
  });
});

describe("nestenTomt", () => {
  it("teller ikke uleselige steder og figurer som tekst", () => {
    expect(nestenTomt("[uleselig] [Figur: et kart over Europa rundt år 800 med mange navn]")).toBe(true);
    expect(nestenTomt("Middelalderen er tidsrommet mellom Vestromerrikets fall og nytiden.")).toBe(false);
  });
});
