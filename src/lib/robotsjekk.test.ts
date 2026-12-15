import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lagRobotsjekk, VENT_MS, type Turnstile } from "./robotsjekk";

type Valg = Record<string, (verdi?: string) => unknown>;

// En falsk Turnstile der testen selv bestemmer når svarene kommer.
function rigg(last?: () => Promise<Turnstile>) {
  let valg: Valg = {};
  const api = {
    render: vi.fn((_: HTMLElement, v: Record<string, unknown>) => {
      valg = v as Valg;
      return "w1";
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  const trengerTrykk = vi.fn();
  const sjekk = lagRobotsjekk({
    nokkel: "test",
    boks: {} as HTMLElement,
    bredde: 335,
    trengerTrykk,
    last: last ?? (async () => api),
  });
  return { api, sjekk, trengerTrykk, hendelse: (navn: string, verdi?: string) => valg[navn](verdi) };
}

const ro = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("lagRobotsjekk", () => {
  it("gir beviset som allerede er klart", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.hendelse("callback", "a");
    expect(await r.sjekk.hent()).toBe("a");
    expect(r.api.reset).not.toHaveBeenCalled();
  });

  it("bruker aldri samme bevis to ganger", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.hendelse("callback", "a");
    await r.sjekk.hent();
    const neste = r.sjekk.hent();
    await ro();
    expect(r.api.reset).toHaveBeenCalledTimes(1);
    r.hendelse("callback", "b");
    expect(await neste).toBe("b");
    const tredje = r.sjekk.hent();
    await ro();
    expect(r.api.reset).toHaveBeenCalledTimes(2);
    r.hendelse("callback", "c");
    expect(await tredje).toBe("c");
  });

  it("starter selv når ingen har startet den", async () => {
    const r = rigg();
    const bevis = r.sjekk.hent();
    await ro();
    expect(r.api.render).toHaveBeenCalledTimes(1);
    expect(r.api.reset).not.toHaveBeenCalled();
    r.hendelse("callback", "a");
    expect(await bevis).toBe("a");
  });

  it("bruker ikke et bevis som har gått ut", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.hendelse("callback", "gammelt");
    r.hendelse("expired-callback");
    const bevis = r.sjekk.hent();
    await ro();
    r.hendelse("callback", "nytt");
    expect(await bevis).toBe("nytt");
  });

  it("slipper skjemaet videre uten bevis når skriptet er blokkert, og prøver igjen", async () => {
    let blokkert = true;
    const api = { render: vi.fn(() => "w1"), reset: vi.fn(), remove: vi.fn() };
    const r = rigg(async () => {
      if (blokkert) throw new Error("blokkert");
      return api;
    });
    expect(await r.sjekk.hent()).toBeUndefined();
    blokkert = false;
    r.sjekk.hent();
    await ro();
    expect(api.render).toHaveBeenCalledTimes(1);
  });

  it("gir opp etter ventetiden, men ikke mens eleven skal krysse av", async () => {
    const r = rigg();
    const treg = r.sjekk.hent();
    await vi.advanceTimersByTimeAsync(VENT_MS);
    expect(await treg).toBeUndefined();

    const svar = vi.fn();
    r.sjekk.hent().then(svar);
    await ro();
    r.hendelse("before-interactive-callback");
    expect(r.trengerTrykk).toHaveBeenLastCalledWith(true);
    await vi.advanceTimersByTimeAsync(VENT_MS * 3);
    expect(svar).not.toHaveBeenCalled();
    r.hendelse("after-interactive-callback");
    expect(r.trengerTrykk).toHaveBeenLastCalledWith(false);
    r.hendelse("callback", "a");
    await ro();
    expect(svar).toHaveBeenCalledWith("a");
  });

  it("venter på eleven også når boksen var framme før skjemaet ble sendt", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.hendelse("before-interactive-callback");
    const svar = vi.fn();
    r.sjekk.hent().then(svar);
    await vi.advanceTimersByTimeAsync(VENT_MS * 3);
    expect(svar).not.toHaveBeenCalled();
    r.hendelse("after-interactive-callback");
    r.hendelse("callback", "a");
    await ro();
    expect(svar).toHaveBeenCalledWith("a");
  });

  it("tar sjekken på nytt etter en feil", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.hendelse("error-callback", "600010");
    const bevis = r.sjekk.hent();
    await ro();
    expect(r.api.reset).toHaveBeenCalledTimes(1);
    r.hendelse("callback", "a");
    expect(await bevis).toBe("a");
  });

  it("rydder opp, også når skriptet kommer etter at siden er lukket", async () => {
    const r = rigg();
    await r.sjekk.start();
    r.sjekk.stopp();
    expect(r.api.remove).toHaveBeenCalledWith("w1");

    const sen = rigg();
    const start = sen.sjekk.start();
    sen.sjekk.stopp();
    await start;
    expect(sen.api.render).not.toHaveBeenCalled();
  });
});
