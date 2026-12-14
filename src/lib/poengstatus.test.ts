// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Med, Poengstatus } from "./konkurranse";

const { innlogging, hent } = vi.hoisted(() => ({
  innlogging: { bruker: null as { id: string } | null },
  hent: vi.fn<() => Promise<Med<Poengstatus>>>(),
}));

vi.mock("./auth", () => ({ useAuth: () => innlogging }));
vi.mock("./konkurranse", () => ({ hentPoengstatus: hent, POENG_HENDELSE: "studer:poeng" }));

function status(saldo: number): Med<Poengstatus> {
  return {
    demo: false,
    data: {
      saldo, denneUka: 0, iDag: 0, tak: 150, streak: 0, rekorderIDag: 0,
      rekordtak: 3, frys: 0, frysMaks: 2, frossetDag: null,
    },
  };
}

// Hver test starter med tomt mellomlager, som ved en ny innlasting.
let useDeltPoengstatus: typeof import("./poengstatus").useDeltPoengstatus;
beforeEach(async () => {
  vi.resetModules();
  ({ useDeltPoengstatus } = await import("./poengstatus"));
  innlogging.bruker = { id: "a" };
  hent.mockReset().mockResolvedValue(status(10));
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("henter ingenting for en utlogget elev", () => {
  innlogging.bruker = null;
  const { result } = renderHook(useDeltPoengstatus);
  expect(result.current).toBeNull();
  expect(hent).not.toHaveBeenCalled();
});

it("deler én henting mellom to visninger og fornyer status etter ett minutt", async () => {
  const forste = renderHook(useDeltPoengstatus);
  const andre = renderHook(useDeltPoengstatus);
  await act(() => vi.advanceTimersByTimeAsync(0));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(forste.result.current).toEqual(status(10));
  expect(andre.result.current).toEqual(status(10));
  renderHook(useDeltPoengstatus);
  expect(hent).toHaveBeenCalledTimes(1);

  await act(() => vi.advanceTimersByTimeAsync(1));
  hent.mockResolvedValue(status(20));
  renderHook(useDeltPoengstatus);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(hent).toHaveBeenCalledTimes(2);
  expect(forste.result.current).toEqual(status(20));
});

it("oppdaterer status 400 ms etter en poenghendelse", async () => {
  const { result } = renderHook(useDeltPoengstatus);
  await act(() => vi.advanceTimersByTimeAsync(0));
  hent.mockResolvedValue(status(15));
  window.dispatchEvent(new Event("studer:poeng"));
  await act(() => vi.advanceTimersByTimeAsync(399));
  expect(result.current).toEqual(status(10));
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(result.current).toEqual(status(15));
});

it("beholder ny brukers status når forrige brukers svar kommer sist", async () => {
  let svarForrige!: (svar: Med<Poengstatus>) => void;
  hent.mockReturnValueOnce(new Promise((svar) => { svarForrige = svar; }));
  const { result, rerender } = renderHook(useDeltPoengstatus);
  innlogging.bruker = { id: "b" };
  rerender();
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(result.current).toEqual(status(10));

  await act(async () => { svarForrige(status(99)); });
  expect(result.current).toEqual(status(10));
});

it("avbryter utsatt oppdatering for forrige bruker ved kontobytte", async () => {
  const { result, rerender } = renderHook(useDeltPoengstatus);
  await act(() => vi.advanceTimersByTimeAsync(0));
  window.dispatchEvent(new Event("studer:poeng"));

  innlogging.bruker = { id: "b" };
  hent.mockResolvedValue(status(20));
  rerender();
  expect(result.current).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(400));
  expect(result.current).toEqual(status(20));
  expect(hent).toHaveBeenCalledTimes(2);
});
