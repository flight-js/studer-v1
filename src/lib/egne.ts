// Øv med egne notater: temaer eleven har laget av sine egne notater (bilder,
// PDF, dokumenter eller tekst). Serverfunksjonen «notater» leser notatene og
// lager innholdet; her hentes det og gjøres om til de samme typene som de
// vanlige temaene, så flashcards, quiz, miniprøve, sammendrag og formelmatch
// virker uten endringer. Egne temaer har id-en «egne:<uuid>» (lenker:
// /tema?fag=egne&tema=<uuid>). De er private, gir ingen konkurransepoeng og er
// ikke med i repetisjonen.

import type {
  Aktivitet,
  Flashcard,
  Formel,
  Fremdrift,
  ProveSporsmal,
  Skriveoppgave,
  Sporsmal,
  Tankekart,
  TemaDetaljer,
} from "./pensum";
import { supabase } from "./supabase";

export const EGNE = "egne";
export const erEgetTema = (id: string | null | undefined) => !!id && id.startsWith(`${EGNE}:`);
export const egetTemaId = (uuid: string) => `${EGNE}:${uuid}`;
const uuidFra = (id: string) => id.slice(EGNE.length + 1);

export type EgetInnhold = {
  sammendrag: string;
  tankekart: Tankekart;
  formler: { venstre: string; hoyre: string; navn: string }[];
  flashcards: { begrep: string; forklaring: string }[];
  sporsmal: {
    nokkel: string;
    type: "flervalg" | "sant-usant";
    tekst: string;
    alternativer: string[];
    riktig: number;
    forklaring: string;
    i_quiz: boolean;
    i_miniprove: boolean;
  }[];
  // Med fasit: eleven eier notatene, men fasiten vises først etter at svaret er rettet.
  skriv: { nokkel: string; tekst: string; fasit: string; kriterier: string[] }[];
  minutter: number;
};

export type Lagestatus = "lager" | "klar" | "feil";

export type EgetTemaKort = {
  id: string; // «egne:<uuid>»
  status: Lagestatus;
  feil: string | null;
  navn: string;
  fag: string | null;
  intro: string;
  opprettet: string;
  fremdrift: Fremdrift;
};

export type EgetTema = EgetTemaKort & { innhold: EgetInnhold | null };

type Rad = {
  id: string;
  status: string;
  feil: string | null;
  navn: string;
  fag: string | null;
  intro: string;
  opprettet: string;
  fremdrift: unknown;
  innhold?: unknown;
};

const tilKort = (r: Rad): EgetTemaKort => ({
  id: egetTemaId(r.id),
  status: (["lager", "klar", "feil"].includes(r.status) ? r.status : "feil") as Lagestatus,
  feil: r.feil,
  navn: r.navn,
  fag: r.fag,
  intro: r.intro,
  opprettet: r.opprettet,
  fremdrift: (r.fremdrift ?? {}) as Fremdrift,
});

// null: funksjonen er ikke slått på ennå (migrasjonen er ikke kjørt).
export async function hentEgneTemaer(): Promise<EgetTemaKort[] | null> {
  const { data, error } = await supabase
    .from("egne_temaer")
    .select("id, status, feil, navn, fag, intro, opprettet, fremdrift")
    .order("opprettet", { ascending: false });
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    throw new Error(error.message);
  }
  return (data as Rad[]).map(tilKort);
}

// Øvingssidene henter tema og innhold samtidig (to kall med samme id), så
// samme forespørsel deles i noen sekunder.
const hurtig = new Map<string, { tid: number; lover: Promise<EgetTema> }>();

export function hentEgetTema(id: string, fersk = false): Promise<EgetTema> {
  const lagret = hurtig.get(id);
  if (!fersk && lagret && Date.now() - lagret.tid < 5000) return lagret.lover;
  const lover = (async () => {
    const { data, error } = await supabase
      .from("egne_temaer")
      .select("id, status, feil, navn, fag, intro, opprettet, fremdrift, innhold")
      .eq("id", uuidFra(id))
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Fant ikke temaet.");
    return { ...tilKort(data as Rad), innhold: (data.innhold ?? null) as EgetInnhold | null };
  })();
  hurtig.set(id, { tid: Date.now(), lover });
  lover.catch(() => hurtig.delete(id));
  return lover;
}

// Innholdet til et tema som er klart (øvingene). Ellers en feil, så
// øvingssiden viser «fikk ikke hentet innholdet».
async function innhold(id: string): Promise<EgetInnhold> {
  const t = await hentEgetTema(id);
  if (t.status !== "klar" || !t.innhold) throw new Error("Temaet er ikke klart.");
  return t.innhold;
}

// Formelmatch trenger minst tre formler med ulike venstresider.
const antallSpillbare = (formler: EgetInnhold["formler"]) =>
  new Set(formler.map((f) => f.venstre.replace(/\s+/g, "").toLowerCase())).size;

export function egneDetaljer(t: EgetTema): TemaDetaljer {
  return {
    id: t.id,
    slug: uuidFra(t.id),
    navn: t.navn,
    intro: t.intro,
    status: "egen",
    fagId: EGNE,
    fagNavn: t.fag || "Egne notater",
    trinnId: "",
    trinnNavn: "Egne notater",
    nummer: 1,
    antallTemaer: 1,
    antallFormler: antallSpillbare(t.innhold?.formler ?? []),
    antallBegreper: 0,
  };
}

export const hentEgneDetaljer = async (id: string) => egneDetaljer(await hentEgetTema(id));

export async function hentEgetOmfang(id: string) {
  const i = await innhold(id);
  return {
    flashcards: i.flashcards.length,
    quiz: i.sporsmal.filter((q) => q.i_quiz).length,
    miniprove: i.sporsmal.filter((q) => q.i_miniprove).length,
    skriv: i.skriv.length,
    minutter: i.minutter,
  };
}

// Egne temaer er ikke med i repetisjonen: minne er tom, og huskSvar hopper
// over dem (lib/minne.ts).
export async function hentEgneFlashcards(id: string): Promise<Flashcard[]> {
  return (await innhold(id)).flashcards.map((k) => ({
    begrep: k.begrep,
    forklaring: k.forklaring,
    kjerne: true,
    kilde: null,
    minne: "",
  }));
}

const tilSporsmal = (q: EgetInnhold["sporsmal"][number]): Sporsmal => ({
  nokkel: q.nokkel,
  type: q.type,
  tekst: q.tekst,
  alternativer: q.alternativer,
  riktig: q.riktig,
  forklaring: q.forklaring,
  kjerne: true,
  kilde: null,
  minne: "",
});

export async function hentEgenQuiz(id: string): Promise<Sporsmal[]> {
  return (await innhold(id)).sporsmal.filter((q) => q.i_quiz).map(tilSporsmal);
}

export async function hentEgenMiniprove(id: string) {
  const i = await innhold(id);
  return {
    raske: i.sporsmal.filter((q) => q.i_miniprove).map((q) => ({ ...tilSporsmal(q), kunProve: !q.i_quiz })) as ProveSporsmal[],
    // Uten fasit – den kommer sammen med rettingen, som for de andre temaene.
    skriv: i.skriv.map((s) => ({ nokkel: s.nokkel, tekst: s.tekst, kjerne: true, kilder: null })) as Skriveoppgave[],
    minutter: i.minutter,
  };
}

export async function hentEgetSammendrag(id: string) {
  const i = await innhold(id);
  return { sammendrag: i.sammendrag, tankekart: i.tankekart };
}

export async function hentEgneFormler(id: string): Promise<Formel[]> {
  return (await innhold(id)).formler.map((f) => ({ venstre: f.venstre, hoyre: f.hoyre, navn: f.navn }));
}

export async function hentEgenFremdrift(ider: string[]): Promise<Record<string, Fremdrift>> {
  if (!ider.length) return {};
  const { data, error } = await supabase
    .from("egne_temaer")
    .select("id, fremdrift")
    .in("id", ider.map(uuidFra));
  if (error) return {};
  return Object.fromEntries(data.map((r) => [egetTemaId(r.id), (r.fremdrift ?? {}) as Fremdrift]));
}

// Lagrer resultatet uten poeng (egne temaer er ikke med i konkurransen).
export async function lagreEgetResultat(id: string, aktivitet: Aktivitet, resultat: number, av: number) {
  const { error } = await supabase.rpc("lagre_eget_resultat", {
    p_id: uuidFra(id),
    p_aktivitet: aktivitet,
    p_resultat: resultat,
    p_av: av,
  });
  if (error) console.error("Kunne ikke lagre resultatet:", error.message);
  hurtig.delete(id);
}

export async function endreNavn(id: string, navn: string) {
  const rent = navn.replace(/\s+/g, " ").trim().slice(0, 120);
  if (!rent) throw new Error("Navnet kan ikke være tomt.");
  const { error } = await supabase.from("egne_temaer").update({ navn: rent }).eq("id", uuidFra(id));
  if (error) throw new Error("Fikk ikke lagret navnet. Prøv igjen.");
  hurtig.delete(id);
  return rent;
}

export async function slettEgetTema(id: string) {
  const { error } = await supabase.from("egne_temaer").delete().eq("id", uuidFra(id));
  if (error) throw new Error("Fikk ikke slettet temaet. Prøv igjen.");
  hurtig.delete(id);
}

// ---------------------------------------------------------------- Lage nytt

export type Notatkilde = {
  navn?: string;
  fag?: string;
  tekst?: string;
  bilder?: string[]; // data-URL-er (JPEG, krympet i nettleseren)
  pdf?: { navn: string; data: string } | null;
  // Lydopptak eller lydfil (data-URL); serveren gjør talen om til tekst.
  lyd?: { data: string; type: string; sekunder: number } | null;
  filtyper?: string[];
};

export class Notatfeil extends Error {
  constructor(
    public kode: string,
    public grunn?: string
  ) {
    super(kode);
  }
}

// Sender notatene til serverfunksjonen. Svarer med id-en til temaet med en
// gang; selve jobben tar et par minutter, og temasiden viser fremdriften.
export async function lagEgetTema(kilde: Notatkilde): Promise<string> {
  const { data, error } = await supabase.functions.invoke("notater", { body: kilde });
  if (error) {
    let kode = error.name === "FunctionsFetchError" ? "nett" : "ukjent";
    let grunn: string | undefined;
    const res = (error as { context?: unknown }).context;
    if (res instanceof Response) {
      if (res.status === 404) kode = "ikke-satt-opp";
      const body = (await res.json().catch(() => ({}))) as { feil?: string; grunn?: string };
      kode = body.feil ?? kode;
      grunn = body.grunn;
    }
    throw new Notatfeil(kode, grunn);
  }
  return egetTemaId((data as { id: string }).id);
}

export function notatfeiltekst(e: unknown): string {
  const f = e instanceof Notatfeil ? e : new Notatfeil("ukjent");
  switch (f.kode) {
    case "grense":
      switch (f.grunn) {
        case "pagar":
          return "Du har allerede notater som blir laget om til et tema. Vent til det er ferdig.";
        case "dag":
          return "Du har laget mange temaer i dag. Prøv igjen i morgen.";
        case "maned":
          return "Du har laget mange temaer den siste måneden. Prøv igjen om noen dager.";
        case "fullt":
          return "Du har mange egne temaer. Slett noen du ikke bruker, så kan du lage nye.";
        default:
          return "Mange lager temaer akkurat nå. Prøv igjen litt senere.";
      }
    case "abonnement":
      return "Egne notater er med i Premium.";
    case "ugyldig":
      return "Noe var galt med filene. Prøv færre bilder eller en mindre fil.";
    case "ikke-innlogget":
      return "Du må logge inn på nytt.";
    case "ikke-satt-opp":
      return "Egne notater er ikke slått på ennå.";
    case "nett":
      return "Fikk ikke kontakt med Studer. Sjekk nettet og prøv igjen.";
    default:
      return "Noe gikk galt. Prøv igjen om litt.";
  }
}
