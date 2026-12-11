"use client";

// Pomodoro-klokka. Én økt lever i localStorage, så den følger eleven fra side
// til side (flashcards, quiz, blurting …) og overlever en ny innlasting. Fasen
// regnes ut fra klokkeslett, ikke ved å telle sekunder – en skjult fane der
// nettleseren sover, blir likevel riktig når eleven kommer tilbake.
//
//   fokus → pause (lang pause etter hver fjerde økt) → klar → fokus …
//
// «klar»: pausen er over, og klokka venter på at eleven starter neste økt.
// Fullføre økter telles per dag (studer-pomodoro-logg) til «I dag: 3 økter».

import { useSyncExternalStore } from "react";

export type Fase = "fokus" | "pause" | "langpause" | "klar";
export type RytmeId = "klassisk" | "kort" | "lang" | "test";
export type Rytme = { id: RytmeId; navn: string; fokus: number; pause: number; langpause: number };

// Minutter.
export const RYTMER: Rytme[] = [
  { id: "klassisk", navn: "Klassisk", fokus: 25, pause: 5, langpause: 15 },
  { id: "kort", navn: "Kort", fokus: 15, pause: 3, langpause: 10 },
  { id: "lang", navn: "Dyp", fokus: 50, pause: 10, langpause: 20 },
];
// Bare i utvikling (?pomodoro=test): sekunder i stedet for minutter.
const TEST: Rytme = { id: "test", navn: "Test", fokus: 0.25, pause: 0.25, langpause: 0.35 };
export const rytme = (id: RytmeId) => (id === "test" ? TEST : (RYTMER.find((r) => r.id === id) ?? RYTMER[0]));

export const OKTER_PER_RUNDE = 4;

export type Pomodorotema = { id: string; navn: string };
export type Oppsett = { fagId: string; fagNavn: string; temaer: Pomodorotema[] };

export type Pomodoro = {
  fase: Fase;
  start: number; // ms, da fasen startet
  slutt: number; // ms, da fasen er over (klar: = start)
  okt: number; // økta som pågår eller sist ble fullført, fra 1
  rytme: RytmeId;
  oppsett: Oppsett;
  lyd: boolean;
};

const NOKKEL = "studer-pomodoro";
const LOGG = "studer-pomodoro-logg";
const HENDELSE = "studer-pomodoro";
const MIN = 60_000;

function lesRa(): string | null {
  try {
    return localStorage.getItem(NOKKEL);
  } catch {
    return null;
  }
}

let sistRa: string | null = null;
let sistVerdi: Pomodoro | null = null;
export function hentPomodoro(): Pomodoro | null {
  const ra = lesRa();
  if (ra !== sistRa) {
    sistRa = ra;
    try {
      sistVerdi = ra ? (JSON.parse(ra) as Pomodoro) : null;
    } catch {
      sistVerdi = null;
    }
  }
  return sistVerdi;
}

function lagre(p: Pomodoro | null) {
  try {
    if (p) localStorage.setItem(NOKKEL, JSON.stringify(p));
    else localStorage.removeItem(NOKKEL);
  } catch {
    // Blokkert lagring: klokka virker ikke da.
  }
  window.dispatchEvent(new Event(HENDELSE));
}

function abonner(kall: () => void) {
  const lagring = (e: StorageEvent) => (e.key === NOKKEL || e.key === LOGG) && kall();
  window.addEventListener(HENDELSE, kall);
  window.addEventListener("storage", lagring);
  return () => {
    window.removeEventListener(HENDELSE, kall);
    window.removeEventListener("storage", lagring);
  };
}

export const usePomodoro = () => useSyncExternalStore(abonner, hentPomodoro, () => null);

// Dagens økter ----------------------------------------------------------------------

export type Dagslogg = { dato: string; okter: number; minutter: number };
const idag = () => new Date().toLocaleDateString("sv-SE"); // ÅÅÅÅ-MM-DD

function lesLogg(): Dagslogg {
  try {
    const l = JSON.parse(localStorage.getItem(LOGG) ?? "null") as Dagslogg | null;
    if (l && l.dato === idag()) return l;
  } catch {
    // ignorer
  }
  return { dato: idag(), okter: 0, minutter: 0 };
}
let sistLoggRa = "";
let sistLogg: Dagslogg = { dato: "", okter: 0, minutter: 0 };
export function hentDagslogg(): Dagslogg {
  const l = lesLogg();
  const ra = JSON.stringify(l);
  if (ra !== sistLoggRa) {
    sistLoggRa = ra;
    sistLogg = l;
  }
  return sistLogg;
}
const tomLogg: Dagslogg = { dato: "", okter: 0, minutter: 0 };
export const useDagslogg = () => useSyncExternalStore(abonner, hentDagslogg, () => tomLogg);

function loggOkt(minutter: number) {
  const l = lesLogg();
  try {
    localStorage.setItem(LOGG, JSON.stringify({ ...l, okter: l.okter + 1, minutter: l.minutter + Math.round(minutter) }));
  } catch {
    // ignorer
  }
}

// Handlinger --------------------------------------------------------------------------

export function startPomodoro(oppsett: Oppsett, rytmeId: RytmeId, lyd: boolean) {
  const na = Date.now();
  lagre({ fase: "fokus", start: na, slutt: na + rytme(rytmeId).fokus * MIN, okt: 1, rytme: rytmeId, oppsett, lyd });
}

// Neste fokusøkt: fra «klar», eller når eleven hopper over pausen.
export function nesteOkt() {
  const p = hentPomodoro();
  if (!p) return;
  const na = Date.now();
  lagre({ ...p, fase: "fokus", start: na, slutt: na + rytme(p.rytme).fokus * MIN, okt: p.okt + 1 });
}

export function avsluttPomodoro() {
  lagre(null);
}

export function settLyd(lyd: boolean) {
  const p = hentPomodoro();
  if (p) lagre({ ...p, lyd });
}

export function endreOppsett(oppsett: Oppsett) {
  const p = hentPomodoro();
  if (p) lagre({ ...p, oppsett });
}

// Spørsmålet før økta avsluttes (knappen «Avslutt økta», tilbakeknappen og
// lenker ut av øvingene – se Pomodorolag og lib/oktsteg).
export const avsluttSporsmal = {
  tittel: "Avslutte Pomodoro-økta?",
  tekst: "Klokka stopper, og fokusøkta du er i nå, telles ikke.",
};

// Sider eleven kan bruke under en økt uten å bli spurt: øvingene, temaene og
// de andre studiemetodene.
const OVING = /^\/(tema|sammendrag|flashcards|quiz|formler|begreper|miniprove|repeter|fag|pensum|notater|metoder\/)/;
export const erOvingsside = (url: URL) => url.origin === window.location.origin && OVING.test(url.pathname);

export const erPause = (f: Fase | undefined) => f === "pause" || f === "langpause";

// Flytter klokka fram til riktig fase for nå. Returnerer hva som skjedde, så
// laget som viser klokka kan spille lyd og sende varsel.
export type Overgang = "fokus-ferdig" | "pause-ferdig" | null;
export function steg(na = Date.now()): Overgang {
  const p = hentPomodoro();
  if (!p || na < p.slutt || p.fase === "klar") return null;
  const r = rytme(p.rytme);
  if (p.fase === "fokus") {
    loggOkt(r.fokus);
    const lang = p.okt % OKTER_PER_RUNDE === 0;
    const lengde = (lang ? r.langpause : r.pause) * MIN;
    // Pausen starter da fokuset tok slutt. Er den også over (fanen sov), går
    // klokka rett til «klar».
    if (na >= p.slutt + lengde) {
      lagre({ ...p, fase: "klar", start: p.slutt + lengde, slutt: p.slutt + lengde });
      return "pause-ferdig";
    }
    lagre({ ...p, fase: lang ? "langpause" : "pause", start: p.slutt, slutt: p.slutt + lengde });
    return "fokus-ferdig";
  }
  lagre({ ...p, fase: "klar", start: p.slutt, slutt: p.slutt });
  return "pause-ferdig";
}

export function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
