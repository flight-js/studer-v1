// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Flashcardbunke } from "./Flashcardbunke";

const rpc = vi.hoisted(() => vi.fn(async () => ({ data: null, error: null })));
vi.mock("@/lib/supabase", () => ({ supabase: { rpc } }));

// Egne notater har ingen minnenøkkel (minne: ""): de er ikke med i repetisjonen.
const bunke = (nokkel: (begrep: string) => string) =>
  ["Len", "Vasall", "Føydalisme"].map((begrep) => ({
    begrep,
    forklaring: `Forklaring av ${begrep}`,
    kjerne: true,
    kilde: null,
    minne: nokkel(begrep),
  }));

const vist = () => screen.getByRole("button", { name: /^Begrep: / }).getAttribute("aria-label")!.match(/^Begrep: ([^.]+)/)![1];
const trykk = (navn: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name: navn })));
const kall = (navn: string) => (rpc.mock.calls as unknown as [string, unknown][]).filter(([n]) => n === navn).map(([, p]) => p);

beforeEach(() => {
  rpc.mockClear();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each([
  ["egne notater", "egne:00000000-0000-4000-8000-000000000000", () => ""],
  ["et vanlig tema", "historie-vg2:middelalderen", (b: string) => `historie-vg2:${b}`],
])("flashcards fra %s", (_, temaId, nokkel) => {
  const vis = () => render(<Flashcardbunke temaId={temaId} kort={bunke(nokkel)} tilbake="/tema" />);

  it("går videre når eleven svarer, og tar vanskelige kort igjen til slutt", async () => {
    vis();
    expect(vist()).toBe("Len");
    await trykk("Kan ikke ennå");
    expect(vist()).toBe("Vasall");
    await trykk("Kan dette");
    expect(vist()).toBe("Føydalisme");
    await trykk("Kan dette");
    expect(vist()).toBe("Len");
    await trykk("Kan dette");
    expect(screen.getByRole("heading", { name: "Alle 3 kort sitter" })).toBeTruthy();
  });

  it("lar eleven gå tilbake og rette svaret", async () => {
    vis();
    await trykk("Kan dette");
    await trykk("Forrige kort");
    expect(vist()).toBe("Len");
    await trykk("Kan ikke ennå");
    expect(vist()).toBe("Vasall");
    await trykk("Kan dette");
    await trykk("Kan dette");
    expect(vist()).toBe("Len");
  });
});

it("lagrer fremdriften for egne notater, men sender ingenting til repetisjonen", async () => {
  render(<Flashcardbunke temaId="egne:abc" kort={bunke(() => "")} tilbake="/tema" />);
  for (let i = 0; i < 3; i++) await trykk("Kan dette");
  expect(kall("husk_svar")).toEqual([]);
  expect(kall("lagre_eget_resultat")).toEqual([{ p_id: "abc", p_aktivitet: "flashcards", p_resultat: 3, p_av: 3 }]);
});
