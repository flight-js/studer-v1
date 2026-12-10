// Miniprøven: skriveoppgaver som KI retter (edge-funksjonen «vurder») og noen
// raske flervalgs- og sant/usant-spørsmål. Riktig svar gir 1 poeng, delvis
// riktig på en skriveoppgave gir ½. Eleven velger nivå før prøven (enkel,
// middels eller vanskelig) og kan svare med bilder av utregning for hånd.

import { REPETISJON, type ProveSporsmal, type Skriveoppgave, type Vanskelighet } from "./pensum";
import { stokk, stokkAlternativer, stokkKjerneForst } from "./stokk";
import { supabase } from "./supabase";

export const ANTALL_SKRIV = 5;
export const ANTALL_RASKE = 5;

export type Antall = { raske: number; skriv: number };

export type Niva = {
  id: Vanskelighet;
  navn: string;
  karakter: string; // karakterene nivået sikter mot
  tekst: string;
};

export const NIVAER: Niva[] = [
  { id: "enkel", navn: "Enkel", karakter: "2–3", tekst: "Sentrale begreper og grunnleggende oppgaver." },
  { id: "middels", navn: "Middels", karakter: "4–5", tekst: "Flere steg, forklaringer og begrunnelser." },
  { id: "vanskelig", navn: "Vanskelig", karakter: "5–6", tekst: "Sammensatte oppgaver i eksamensstil med full argumentasjon." },
];

// Hvor mange oppgaver hvert nivå gir. De vanskelige oppgavene har flere steg,
// så prøven har færre av dem og ingen raske spørsmål. Repetisjonen av hele
// faget er en lengre prøve, som en tentamen.
const ANTALL: Record<Vanskelighet, Antall> = {
  enkel: { raske: ANTALL_RASKE, skriv: ANTALL_SKRIV },
  middels: { raske: 3, skriv: 5 },
  vanskelig: { raske: 0, skriv: 4 },
};
const ANTALL_REPETISJON: Record<Vanskelighet, Antall> = {
  enkel: { raske: 10, skriv: 10 },
  middels: { raske: 6, skriv: 10 },
  vanskelig: { raske: 0, skriv: 8 },
};

export const antallOppgaver = (temaId: string, niva: Vanskelighet = "enkel"): Antall =>
  (temaId.split(":")[1] === REPETISJON ? ANTALL_REPETISJON : ANTALL)[niva];

// Tiden på et nivå, ut fra tiden temaet har satt for den enkle prøven.
export function minutterFor(minutter: number, niva: Vanskelighet): number {
  if (niva === "middels") return Math.max(minutter + 5, Math.round((minutter * 4) / 3 / 5) * 5);
  if (niva === "vanskelig") return minutter * 2;
  return minutter;
}

export const nivaFor = (s: Skriveoppgave): Vanskelighet => s.vanskelighet ?? "enkel";

// Nivåene eleven kan velge: enkel alltid (prøven fylles opp med raske
// spørsmål hvis skriveoppgavene mangler), de andre når det er oppgaver nok.
export function tilgjengeligeNivaer(temaId: string, skriv: Skriveoppgave[]): Vanskelighet[] {
  return NIVAER.map((n) => n.id).filter(
    (id) => id === "enkel" || skriv.filter((s) => nivaFor(s) === id).length >= antallOppgaver(temaId, id).skriv
  );
}

export const MAKS_SVAR = 3000; // tegn, samme grense som i «vurder»
export const MAKS_BILDER_SVAR = 3; // bilder per oppgave, samme grense som i «vurder»

export type Vurdering = {
  vurdering: "riktig" | "delvis" | "feil";
  poeng: number;
  tilbakemelding: string;
  fasit: string;
  uleselig?: boolean; // bildene kunne ikke leses
};

// Trekker oppgavene til én prøve, så den blir litt annerledes hver gang.
// Bare oppgavene på nivået eleven valgte, er med. Kjernestoffet velges før det
// som er merket «Ekstra». Blant de raske spørsmålene tas helst de som ikke også
// er i quizen, og alternativene stokkes. Mangler temaet skriveoppgaver, fylles
// prøven opp med raske spørsmål.
export function settSammen(raske: ProveSporsmal[], skriv: Skriveoppgave[], antall: Antall, niva: Vanskelighet = "enkel") {
  const valgteSkriv = stokkKjerneForst(skriv.filter((s) => nivaFor(s) === niva)).slice(0, antall.skriv);
  const antallRaske = antall.raske + antall.skriv - valgteSkriv.length;
  const valgteRaske = [true, false]
    .flatMap((kjerne) => {
      const gruppe = raske.filter((q) => q.kjerne === kjerne);
      return [...stokk(gruppe.filter((q) => q.kunProve)), ...stokk(gruppe.filter((q) => !q.kunProve))];
    })
    .slice(0, antallRaske)
    .map(stokkAlternativer);
  return { raske: valgteRaske, skriv: valgteSkriv };
}

export class Vurderingsfeil extends Error {
  constructor(
    public kode: string,
    public grunn?: string
  ) {
    super(kode);
  }
}

// bilder: data-URL-er (JPEG, krympet i nettleseren med krympBilde).
export async function vurderSvar(temaId: string, nokkel: string, svar: string, bilder: string[] = []): Promise<Vurdering> {
  const { data, error } = await supabase.functions.invoke("vurder", { body: { temaId, nokkel, svar, bilder } });
  if (error) {
    let kode = error.name === "FunctionsFetchError" ? "nett" : "ukjent";
    let grunn: string | undefined;
    const res = (error as { context?: unknown }).context;
    if (res instanceof Response) {
      const body = (await res.json().catch(() => ({}))) as { feil?: string; grunn?: string };
      kode = body.feil ?? kode;
      grunn = body.grunn;
    }
    throw new Vurderingsfeil(kode, grunn);
  }
  return data as Vurdering;
}

export function vurderingsfeiltekst(e: unknown): string {
  const f = e instanceof Vurderingsfeil ? e : new Vurderingsfeil("ukjent");
  switch (f.kode) {
    case "grense":
      return f.grunn === "global"
        ? "Rettingen har mye pågang akkurat nå. Prøv igjen litt senere."
        : "Du har tatt mange prøver i dag. Prøv igjen i morgen.";
    case "abonnement":
      return "Retting av skriveoppgaver er med i Premium.";
    case "ikke-innlogget":
      return "Du må logge inn på nytt.";
    case "nett":
      return "Fikk ikke kontakt med serveren. Sjekk nettet.";
    case "ikke-satt-opp":
      return "Rettingen er ikke slått på ennå.";
    default:
      return "Rettingen feilet. Prøv igjen.";
  }
}

// 7.5 → «7,5»
export const poengTekst = (n: number) => n.toLocaleString("nb-NO", { maximumFractionDigits: 1 });
