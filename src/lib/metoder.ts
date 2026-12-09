// Studiemetodene (siden /metoder): Pomodoro, Blurting og Feynman. Alle tre er
// Premium. Blurting og Feynman rettes av KI i edge-funksjonen «studiemetode»;
// Pomodoro er en klokke som følger eleven rundt i appen (lib/pomodoro.ts).
// Her: hva metodene er, kallene til serveren og det som huskes i nettleseren
// (introen eleven har skjult, og resultatene per tema og begrep).

import { useMemo, useSyncExternalStore } from "react";
import { supabase } from "./supabase";

export type MetodeId = "pomodoro" | "blurting" | "feynman";

export type Metode = {
  id: MetodeId;
  navn: string;
  // Én linje om hva metoden gjør for eleven.
  kort: string;
  // Hvorfor den virker – én setning, uten tall vi ikke kan stå inne for.
  hvorfor: string;
  steg: { tittel: string; tekst: string }[];
};

export const METODER: Metode[] = [
  {
    id: "pomodoro",
    navn: "Pomodoro",
    kort: "Korte økter med full konsentrasjon, og pauser som faktisk er pauser.",
    hvorfor: "Faste økter gjør det lettere å komme i gang, og pausene hindrer at du går tom.",
    steg: [
      { tittel: "Velg hva du skal øve på", tekst: "Fag og temaer. Studer foreslår hva du kan gjøre i økta." },
      { tittel: "Fokus i 25 minutter", tekst: "Ingen klokke å stirre på. Bare øv – Studer sier fra når tida er ute." },
      { tittel: "5 minutter pause", tekst: "Hele skjermen blir en pause med nedtelling. Reis deg, drikk vann og se bort fra skjermen." },
      { tittel: "Lang pause etter fire økter", tekst: "Etter fire runder får du en lengre pause. Du bestemmer selv når neste økt starter." },
    ],
  },
  {
    id: "blurting",
    navn: "Blurting",
    kort: "Les, lukk teksten og skriv ned alt du husker. KI viser det du glemte i gult.",
    hvorfor: "Å hente fram stoffet selv lærer deg mer enn å lese det én gang til.",
    steg: [
      { tittel: "Les sammendraget", tekst: "Ett tema om gangen. Les aktivt – legg merke til de fete ordene." },
      { tittel: "Teksten forsvinner", tekst: "Skriv alt du husker på et blankt ark. Stikkord, setninger og formler teller." },
      { tittel: "KI sammenligner", tekst: "Det du husket blir grønt, det du glemte blir gult, og det som var feil blir rødt." },
      { tittel: "Les bare det gule", tekst: "Prøv igjen med det du manglet, helt til du kan hele temaet." },
    ],
  },
  {
    id: "feynman",
    navn: "Feynman",
    kort: "Forklar et begrep så en 12-åring skjønner det. Der du står fast, er hullet.",
    hvorfor: "Kan du forklare noe enkelt, har du forstått det – ikke bare pugget det.",
    steg: [
      { tittel: "Velg et begrep", tekst: "Fra flashcardene i temaene du velger." },
      { tittel: "Forklar det enkelt", tekst: "Skriv eller snakk, som til en 12-åring. Bruk vanlige ord og gjerne et eksempel." },
      { tittel: "12-åringen spør tilbake", tekst: "KI svarer som en 12-åring og viser fagord du ikke forklarte og det som er feil." },
      { tittel: "Gjør det enklere", tekst: "Svar på spørsmålet og forbedre forklaringen til den sitter." },
    ],
  },
];

export const metode = (id: MetodeId) => METODER.find((m) => m.id === id)!;

// Lagring i nettleseren -----------------------------------------------------------

function les<T>(nokkel: string, standard: T): T {
  try {
    const v = localStorage.getItem(nokkel);
    return v == null ? standard : (JSON.parse(v) as T);
  } catch {
    return standard;
  }
}
function skriv(nokkel: string, verdi: unknown) {
  try {
    localStorage.setItem(nokkel, JSON.stringify(verdi));
  } catch {
    // Blokkert lagring: gjelder bare denne gangen.
  }
}

// «Ikke vis igjen» på introen.
const introNokkel = (id: MetodeId) => `studer-metode-intro:${id}`;
export const introSkjult = (id: MetodeId) => les(introNokkel(id), false);
export const skjulIntro = (id: MetodeId, skjul: boolean) => skriv(introNokkel(id), skjul);

// Resultater per tema (Blurting) og per begrep (Feynman), så eleven ser hva hen
// har gjort før, og hva som er klart for en ny runde.
export type Blurtresultat = { beste: number; sist: number; dato: string; runder: number; navn?: string };
export type Feynmanresultat = { forstod: number; riktig: boolean; dato: string };

const blurtNokkel = "studer-blurting";
const feynmanNokkel = "studer-feynman";

export const hentBlurtresultater = () => les<Record<string, Blurtresultat>>(blurtNokkel, {});
export function lagreBlurtresultat(temaId: string, prosent: number, navn?: string) {
  const alle = hentBlurtresultater();
  const tidligere = alle[temaId];
  alle[temaId] = {
    beste: Math.max(prosent, tidligere?.beste ?? 0),
    sist: prosent,
    dato: new Date().toISOString(),
    runder: (tidligere?.runder ?? 0) + 1,
    navn: navn ?? tidligere?.navn,
  };
  skriv(blurtNokkel, alle);
}

export const feynmanNokkelFor = (temaId: string, begrep: string) => `${temaId}|${begrep}`;
export const hentFeynmanresultater = () => les<Record<string, Feynmanresultat>>(feynmanNokkel, {});
export function lagreFeynmanresultat(temaId: string, begrep: string, forstod: number, riktig: boolean) {
  const alle = hentFeynmanresultater();
  const n = feynmanNokkelFor(temaId, begrep);
  const tidligere = alle[n];
  // Det beste resultatet huskes.
  if (!tidligere || forstod + (riktig ? 5 : 0) >= tidligere.forstod + (tidligere.riktig ? 5 : 0)) {
    alle[n] = { forstod, riktig, dato: new Date().toISOString() };
    skriv(feynmanNokkel, alle);
  }
}

// Det samme som hooks: leses først i nettleseren (null på serveren), så
// statisk eksport og hydrering stemmer.
const ingen = () => () => {};
const raa = (nokkel: string) => {
  try {
    return localStorage.getItem(nokkel);
  } catch {
    return null;
  }
};
function useLagret<T>(nokkel: string): T | null {
  const tekst = useSyncExternalStore(ingen, () => raa(nokkel), () => null);
  return useMemo(() => {
    if (tekst == null) return null;
    try {
      return JSON.parse(tekst) as T;
    } catch {
      return null;
    }
  }, [tekst]);
}
export const useBlurtresultater = () => useLagret<Record<string, Blurtresultat>>(blurtNokkel) ?? {};
export const useFeynmanresultater = () => useLagret<Record<string, Feynmanresultat>>(feynmanNokkel) ?? {};
// true = skjult, og true på serveren (introen åpnes aldri før siden er i nettleseren).
export const useIntroSkjult = (id: MetodeId) =>
  useSyncExternalStore(ingen, () => raa(introNokkel(id)) === "true", () => true);

// Et blurtet tema er lurt å ta igjen etter noen dager: etter 1 dag under 60 %,
// 2 dager under 85 % og 4 dager ellers.
export function klarIgjen(r: Blurtresultat | undefined, na = Date.now()): boolean {
  if (!r) return false;
  const dager = r.sist < 60 ? 1 : r.sist < 85 ? 2 : 4;
  return na - new Date(r.dato).getTime() >= dager * 86_400_000;
}

export function nar(dato: string, na = Date.now()): string {
  const dager = Math.floor((na - new Date(dato).getTime()) / 86_400_000);
  if (dager <= 0) return "i dag";
  if (dager === 1) return "i går";
  if (dager < 7) return `for ${dager} dager siden`;
  return new Date(dato).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
}

// Kall til serveren -----------------------------------------------------------------

export type Status = "husket" | "delvis" | "glemt" | "feil";
export type Del = {
  nr: number | null;
  type: "tittel" | "avsnitt" | "punkt";
  blokk: number;
  tekst: string;
  status: Status | null;
};
export type Rettelse = { sitat: string; riktig: string };
export type Blurtretting = { deler: Del[]; feil: Rettelse[]; tilbakemelding: string };

export type Feynmanretting = {
  forstod: number;
  riktig: "riktig" | "delvis" | "feil";
  fagord: string[];
  feil: Rettelse[];
  mangler: string[];
  svar: string;
  tips: string;
  fasit: string;
};

export class Metodefeil extends Error {
  constructor(
    public kode: string,
    public grunn?: string
  ) {
    super(kode);
  }
}

async function kall<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("studiemetode", { body });
  if (error) {
    let kode = error.name === "FunctionsFetchError" ? "nett" : "ukjent";
    let grunn: string | undefined;
    const res = (error as { context?: unknown }).context;
    if (res instanceof Response) {
      const b = (await res.json().catch(() => ({}))) as { feil?: string; grunn?: string };
      // 404 uten feilkode: funksjonen er ikke lagt ut ennå.
      kode = b.feil ?? (res.status === 404 ? "ikke-satt-opp" : kode);
      grunn = b.grunn;
    }
    throw new Metodefeil(kode, grunn);
  }
  return data as T;
}

export const rettBlurting = (temaId: string, tekst: string) =>
  kall<Blurtretting>({ metode: "blurting", temaId, tekst });

export const rettFeynman = (temaId: string, begrep: string, tekst: string, runde: number, sporsmal: string) =>
  kall<Feynmanretting>({ metode: "feynman", temaId, begrep, tekst, runde, sporsmal });

export function metodefeiltekst(e: unknown): string {
  const f = e instanceof Metodefeil ? e : new Metodefeil("ukjent");
  switch (f.kode) {
    case "grense":
      return f.grunn === "global"
        ? "KI-rettingen har mye pågang akkurat nå. Prøv igjen litt senere."
        : "Du har fått mye rettet i dag. Prøv igjen i morgen.";
    case "abonnement":
      return "Studiemetodene er med i Premium.";
    case "ikke-innlogget":
      return "Du må logge inn på nytt.";
    case "for-kort":
      return "Skriv litt mer før du ber om retting.";
    case "nett":
      return "Fikk ikke kontakt med serveren. Sjekk nettet.";
    case "ikke-satt-opp":
      return "KI-rettingen er ikke slått på ennå.";
    default:
      return "Rettingen feilet. Prøv igjen.";
  }
}

// Blurting: hvor mye av temaet eleven husket. Husket = 1, delvis = ½.
export function dekning(deler: Del[]): number {
  const punkter = deler.filter((d) => d.nr != null);
  if (!punkter.length) return 0;
  const poeng = punkter.reduce((s, d) => s + (d.status === "husket" ? 1 : d.status === "delvis" ? 0.5 : 0), 0);
  return Math.round((poeng / punkter.length) * 100);
}

// Merker sitater i elevens egen tekst: deler teksten i biter, der noen er
// sitater (fagord eller feil). Store/små bokstaver og mellomrom teller ikke.
export type Bit = { tekst: string; merke?: { type: "fagord" | "feil"; riktig?: string } };
export function merkSitater(tekst: string, merker: { sitat: string; type: "fagord" | "feil"; riktig?: string }[]): Bit[] {
  const treff: { fra: number; til: number; merke: Bit["merke"] }[] = [];
  const lav = tekst.toLowerCase();
  for (const m of merker) {
    const ord = m.sitat
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((o) => o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!ord.length) continue;
    const funn = new RegExp(ord.join("\\s+")).exec(lav);
    if (!funn) continue;
    const fra = funn.index;
    const til = fra + funn[0].length;
    if (treff.some((t) => fra < t.til && til > t.fra)) continue;
    treff.push({ fra, til, merke: { type: m.type, riktig: m.riktig } });
  }
  treff.sort((a, b) => a.fra - b.fra);
  const biter: Bit[] = [];
  let i = 0;
  for (const t of treff) {
    if (t.fra > i) biter.push({ tekst: tekst.slice(i, t.fra) });
    biter.push({ tekst: tekst.slice(t.fra, t.til), merke: t.merke });
    i = t.til;
  }
  if (i < tekst.length) biter.push({ tekst: tekst.slice(i) });
  return biter;
}
