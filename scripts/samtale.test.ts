import { expect, it } from "vitest";
import { samtaleutdrag } from "../supabase/functions/_shared/samtale";

it("beholder bare ti siste meldinger i rekkefølge uten å endre den lokale historikken", () => {
  const historikk = Array.from({ length: 12 }, (_, i) => ({ rolle: "bruker", tekst: String(i), lokalt: i }));
  const utdrag = samtaleutdrag([...historikk, null, { rolle: "assistent", tekst: " " }]);
  expect(utdrag).toEqual(historikk.slice(2).map(({ rolle, tekst }) => ({ rolle, tekst })));
  expect(historikk).toHaveLength(12);
  expect(samtaleutdrag(utdrag)).toEqual(utdrag);
});

it("tar bare med godkjente felt, roller og inntil 1500 tegn per melding", () => {
  expect(samtaleutdrag(null)).toEqual([]);
  expect(samtaleutdrag([
    { rolle: "annet", tekst: "utelates" },
    { rolle: "assistent", tekst: 123 },
    { rolle: "assistent", tekst: "  Hei!  " },
    { rolle: "bruker", tekst: "a".repeat(1501), ekstra: "utelates" },
  ])).toEqual([{ rolle: "assistent", tekst: "Hei!" }, { rolle: "bruker", tekst: "a".repeat(1500) }]);
});
