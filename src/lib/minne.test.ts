import { beforeEach, expect, it, vi } from "vitest";
import { hentRepetisjon, hentRepetisjonsstatus } from "./minne";

const { rpc, fra } = vi.hoisted(() => ({ rpc: vi.fn(), fra: vi.fn() }));
vi.mock("./supabase", () => ({ supabase: { rpc, from: fra } }));

const kort = { type: "kort", nokkel: "matte:sum" };
const sporsmal = { type: "sporsmal", nokkel: "matte:produkt" };

beforeEach(() => {
  vi.resetAllMocks();
});

it("teller kort, spørsmål og ulike fag i planen", async () => {
  rpc.mockResolvedValue({ data: [kort, sporsmal, { type: "kort", nokkel: "norsk:verb" }] });
  expect(await hentRepetisjonsstatus()).toEqual({ antall: 3, kort: 2, sporsmal: 1, fag: 2 });
});

it("gir null i alle tellere når planen er tom", async () => {
  rpc.mockResolvedValue({ data: [] });
  expect(await hentRepetisjonsstatus()).toEqual({ antall: 0, kort: 0, sporsmal: 0, fag: 0 });
});

function rad(slug: string) {
  return {
    tema_id: `matte:${slug}`,
    temaer: { slug, navn: slug, fag: { navn: "Matte" } },
    kjerne: true,
    kilde: null,
  };
}

function medRader(kortRader: object[], sporsmalRader: object[]) {
  fra.mockImplementation((tabell: string) => ({
    select: () => ({
      in: () => ({ data: tabell === "flashcards" ? kortRader : sporsmalRader }),
    }),
  }));
}

it("velger originaltemaet uansett rekkefølge og beholder riktig svar etter stokking", async () => {
  rpc.mockResolvedValue({ data: [kort, sporsmal] });
  const sum = { minne: kort.nokkel, begrep: "Sum", forklaring: "Resultatet av addisjon" };
  const produkt = {
    minne: sporsmal.nokkel,
    nokkel: "produkt",
    type: "flervalg",
    tekst: "Hva er 2 · 3?",
    alternativer: ["5", "6", "7"],
    riktig: 1,
    forklaring: "2 · 3 = 6",
  };
  medRader(
    [{ ...rad("repetisjon"), ...sum }, { ...rad("tall"), ...sum }],
    [{ ...rad("tall"), ...produkt }, { ...rad("repetisjon"), ...produkt }]
  );

  const { elementer, igjen } = await hentRepetisjon();
  expect(igjen).toBe(0);
  expect(elementer).toHaveLength(2);
  for (const element of elementer) {
    expect(element).toMatchObject({ temaId: "matte:tall", temaNavn: "tall", fagNavn: "Matte" });
  }
  expect(elementer.find((e) => e.type === "kort")?.kort).toMatchObject(sum);
  const oppgave = elementer.find((e) => e.type === "sporsmal")?.sporsmal;
  expect(oppgave?.alternativer[oppgave.riktig]).toBe("6");
});

it("tar de 20 første fra planen før stokking og teller resten", async () => {
  const plan = Array.from({ length: 23 }, (_, i) => ({ type: "kort", nokkel: `matte:${i}` }));
  rpc.mockResolvedValue({ data: plan });
  const velg = vi.fn(() => ({ data: [] }));
  fra.mockReturnValue({ select: () => ({ in: velg }) });

  const { igjen } = await hentRepetisjon();
  expect(velg).toHaveBeenCalledWith("minne", plan.slice(0, 20).map((p) => p.nokkel));
  expect(igjen).toBe(3);
});
