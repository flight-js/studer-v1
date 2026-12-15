// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { EscapeApi } from "@/lib/escape/palass";
import { Escape } from "./Escape";
import { Rute } from "./Rute";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));
vi.mock("./Plan", () => ({ SCENE: {}, Plan: () => null }));

const plassering = Array.from({ length: 8 }, (_, i) => ({
  rom: Math.floor(i / 2) + 1, plass: (i % 2) + 1, nokkel: String(i),
  type: "kort" as const, begrep: `Ord ${i}`, betydning: `Svar ${i}`,
}));

function lagApi(): EscapeApi {
  return {
    hentPalass: async () => ({ id: "p", fullfort: true, antall: 8 }),
    start: async () => ({ runde: "r", palass: "p", ny: false, fullfort: true, plassering, besteTid: null }),
    svarDor: async () => ({ riktig: true, tidMs: 12000 }),
    avslutt: async () => ({
      poeng: 25, bonus: 15, feilfri: true, riktige: 16, av: 16,
      tidMs: 12000, teller: true, forrigeBeste: null,
    }),
    toppliste: async () => [],
    hentRute: async () => ({ palass: "p", kart: "grav", plassering, steg: 0, forfaller: "2026-12-14" }),
    gattRuten: async () => ({ nyttSteg: 1, neste: "2026-12-20" }),
  };
}

const tema = { temaId: "f:t", temaNavn: "Tema", tilbake: "/tema" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function trykk(tekst: string, dobbelt = false) {
  const knapp = screen.getByText(tekst).closest("button")!;
  await act(async () => {
    fireEvent.click(knapp);
    if (dobbelt) fireEvent.click(knapp);
  });
}

async function start(api: EscapeApi) {
  await act(async () => { render(<Escape api={api} {...tema} />); });
  await trykk("Flukt på tid", true);
}

it("låser svaret ved nettfeil og sender samme valg og forsøksnummer ved nytt forsøk", async () => {
  const api = lagApi();
  const lagre = vi.spyOn(api, "svarDor").mockRejectedValueOnce(new Error("Ingen nett"));
  await start(api);
  await trykk("Ord 0", true);
  expect(screen.getByText("Ord 1").closest("button")?.disabled).toBe(true);
  await trykk("Prøv igjen", true);
  expect(lagre.mock.calls).toEqual([["r", 1, 1, 1, "Ord 0"], ["r", 1, 1, 1, "Ord 0"]]);
  await act(() => vi.advanceTimersByTimeAsync(380));
  expect(screen.getByText("Ord 1").closest("button")?.disabled).toBe(false);
});

it("holder finalen lukket ved tapt kvittering og fryser klokka på servertiden", async () => {
  const api = lagApi();
  const svar = vi.spyOn(api, "svarDor");
  const slutt = vi.spyOn(api, "avslutt").mockRejectedValueOnce(new Error("Ingen nett"));
  await start(api);
  for (let i = 0; i < 16; i++) {
    await trykk(i < 8 ? `Ord ${i}` : `Svar ${15 - i}`, true);
    await act(() => vi.advanceTimersByTimeAsync(380));
  }
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(screen.getByText("12,0 s")).toBeTruthy();
  expect(screen.queryByText("Ut i mørket")).toBeNull();
  await trykk("Prøv igjen", true);
  expect(svar).toHaveBeenCalledTimes(16);
  expect(slutt).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Feilfri flukt")).toBeTruthy();
});

it("viser samme huskebilde under læring og etter at eleven har hentet fram svaret", async () => {
  const api = lagApi();
  const bilde = "Bak gravdøra ligger det en lampe som lyser.";
  const hent = vi.fn(async () => Response.json({ "ord 0": "t en lampe som lyser" }));
  vi.stubGlobal("fetch", hent);
  vi.stubGlobal("localStorage", { getItem: () => "sett" });
  await act(async () => { render(<Escape api={api} {...tema} />); });
  await trykk("Gå inn i graven igjen");
  expect(screen.getByText(bilde)).toBeTruthy();
  cleanup();
  await start(api);
  expect(screen.queryByText(bilde)).toBeNull();
  cleanup();
  await act(async () => { render(<Rute api={api} {...tema} />); });
  expect(screen.queryByText(bilde)).toBeNull();
  await trykk("Vis svaret");
  expect(screen.getByText(bilde)).toBeTruthy();
  await trykk("Husket det");
  expect(screen.queryByText(bilde)).toBeNull();
});

it("spiller videre uten huskebilde når fila mangler", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("Ingen nett"); }));
  vi.stubGlobal("localStorage", { getItem: () => "sett" });
  await act(async () => { render(<Escape api={lagApi()} {...tema} />); });
  await trykk("Gå inn i graven igjen");
  expect(screen.getByText("Ord 0")).toBeTruthy();
  expect(screen.queryByText("Huskebilde.")).toBeNull();
});

it("beholder hele repetisjonen og prøver på nytt med opprinnelig forfallsdato", async () => {
  const api = lagApi();
  const lagre = vi.spyOn(api, "gattRuten").mockRejectedValueOnce(new Error("Ingen nett"));
  await act(async () => { render(<Rute api={api} {...tema} />); });
  for (const ting of plassering) {
    await trykk("Vis svaret");
    await trykk(ting.plass === 1 ? "Husket det" : "Glemte det");
  }
  await trykk("Prøv igjen", true);
  expect(lagre).toHaveBeenCalledTimes(2);
  expect(lagre.mock.calls[0]).toEqual(lagre.mock.calls[1]);
  expect(lagre.mock.calls[1][1]).toHaveLength(8);
  expect(lagre.mock.calls[1][2]).toBe("2026-12-14");
});

it("tilbyr ny start når runden er utløpt, uten å gjenta et avvist svar", async () => {
  const api = lagApi();
  vi.spyOn(api, "svarDor").mockRejectedValueOnce(new Error("Start en ny runde"));
  await start(api);
  await trykk("Ord 0");
  expect(screen.getByRole("alert").textContent).toContain("Runden er utløpt");
  expect(screen.queryByText("Prøv igjen")).toBeNull();
  await trykk("Flukt på tid");
  expect(screen.getByText("Ord 0").closest("button")?.disabled).toBe(false);
});

it("viser hele omvisningen før start, og husker kartet ved neste besøk", async () => {
  const minne = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => minne.get(k), setItem: (k: string, v: string) => minne.set(k, v) });
  const api = lagApi();
  const kall = vi.spyOn(api, "start");
  const vis = async () => { await act(async () => { render(<Escape api={api} {...tema} />); }); };
  await vis();
  await trykk("Gå inn i graven igjen");
  await trykk("Start omvisningen");
  await trykk("Neste");
  expect(screen.getByText("Den forseglede døra")).toBeTruthy();
  await trykk("Tilbake");
  for (let i = 0; i < 23; i++) await trykk("Neste");
  expect(screen.getByText("Tjenerfigurene")).toBeTruthy();
  expect(kall).not.toHaveBeenCalled();
  await trykk("Start runden", true);
  expect(kall).toHaveBeenCalledTimes(1);
  cleanup();
  await vis();
  await trykk("Gå inn i graven igjen");
  expect(kall).toHaveBeenCalledTimes(2);
  cleanup();
  await vis();
  await trykk("Se omvisningen igjen");
  expect(kall).toHaveBeenCalledTimes(2);
  await trykk("Hopp over omvisningen");
  expect(kall).toHaveBeenLastCalledWith(tema.temaId, "grav", false);
});
