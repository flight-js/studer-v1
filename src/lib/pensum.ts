// Henter pensum og fremdrift fra Supabase. Innholdet ligger bare i databasen;
// fag- og temaoversikten kan leses av alle, selve innholdet krever innlogging.
// Elevens egne temaer (laget av notatene, id «egne:<uuid>») hentes fra
// lib/egne.ts i de samme funksjonene, så øvingene virker for dem også.

import {
  erEgetTema,
  hentEgenFremdrift,
  hentEgenMiniprove,
  hentEgenQuiz,
  hentEgetOmfang,
  hentEgetSammendrag,
  hentEgneDetaljer,
  hentEgneFlashcards,
  hentEgneFormler,
  lagreEgetResultat,
} from "./egne";
import { sjekkNyeMerker, varsleOmPoeng } from "./konkurranse";
import { supabase } from "./supabase";

export type FagKort = { id: string; navn: string; antallTemaer: number };
export type TrinnMedFag = { id: string; navn: string; fag: FagKort[] };

export type TemaKort = {
  id: string;
  slug: string;
  navn: string;
  intro: string;
  status: string;
};

// Et tema slik det står i fagoversikten: bare det som trengs for å liste det.
export type TemaIFag = Pick<TemaKort, "id" | "slug" | "navn">;

export type TemaDetaljer = TemaKort & {
  fagId: string;
  fagNavn: string;
  trinnId: string;
  trinnNavn: string;
  nummer: number;
  antallTemaer: number;
  antallFormler: number;
  antallBegreper: number;
};

// kjerne: noe nesten alle klasser lærer i temaet. Resten (eksempler som skoler
// velger ulikt, og stoff over nivået) kommer sist og merkes «Ekstra».
// kilde: i repetisjonstemaet, hvilket tema kortet eller spørsmålet kommer fra.
// minne: nøkkelen som planen for neste repetisjon lagres under (se lib/minne.ts).
export type Flashcard = { begrep: string; forklaring: string; kjerne: boolean; kilde: string | null; minne: string };

export type Sporsmal = {
  nokkel: string;
  type: "flervalg" | "sant-usant";
  tekst: string;
  alternativer: string[];
  riktig: number;
  forklaring: string;
  kjerne: boolean;
  kilde: string | null;
  minne: string;
};

export type Tankekart = { label: string; note?: string; children?: Tankekart[] };

// En formel i formelmatchen: venstre = hoyre, og hva den er (navn). I
// repetisjonstemaet står det også hvilket tema den kommer fra. Begrepmatch
// bruker samme form: venstre er begrepet, hoyre den korte forklaringen.
export type Formel = { venstre: string; hoyre: string; navn: string; tema?: string };

export type Aktivitet = "flashcards" | "quiz" | "miniprove";
export type Resultat = { beste: number; av: number; sistOvd: string };
export type Fremdrift = Partial<Record<Aktivitet, Resultat>>;

export function sjekk<R extends { data: unknown; error: { message: string } | null }>(svar: R) {
  if (svar.error) throw new Error(svar.error.message);
  if (svar.data == null) throw new Error("Fant ikke innholdet.");
  return svar.data as NonNullable<R["data"]>;
}

// Tema-ID-er er «<fag>:<slug>». I adresser brukes ?fag=…&tema=… i stedet.
export const temaId = (fagId: string, slug: string) => `${fagId}:${slug}`;

// Siste tema i hvert fag samler det viktigste fra hele faget, til tentamen og
// eksamen (npm run content:repetisjon).
export const REPETISJON = "repetisjon";
export const erRepetisjon = (id: string | null | undefined) => id?.split(":")[1] === REPETISJON;

// Repetisjonen av hele faget og egne temaer er Premium. Formelmatch med hele
// faget er gratis (se Ovingsramme).
export const kreverPremium = (id: string | null | undefined) => erEgetTema(id ?? "") || erRepetisjon(id);

export const temaHref = (side: string, id: string) => {
  const [fag, tema] = id.split(":");
  return `${side}?fag=${encodeURIComponent(fag)}&tema=${encodeURIComponent(tema)}`;
};

export async function hentKatalog(): Promise<TrinnMedFag[]> {
  const rader = sjekk(
    await supabase
      .from("trinn")
      .select("id, navn, fag(id, navn, sortering, temaer(count))")
      .order("sortering")
      .order("sortering", { referencedTable: "fag" })
  );
  return rader.map((t) => ({
    id: t.id,
    navn: t.navn,
    fag: t.fag.map((f) => ({ id: f.id, navn: f.navn, antallTemaer: f.temaer[0]?.count ?? 0 })),
  }));
}

export async function hentTemaer(fagId: string): Promise<TemaKort[]> {
  return sjekk(
    await supabase
      .from("temaer")
      .select("id, slug, navn, intro, status")
      .eq("fag_id", fagId)
      .order("sortering")
  );
}

// Temaene i alle fagene på et trinn, per fag. Hentes samlet, så et fag åpnes med
// en gang når eleven trykker på det.
export async function hentTrinnTemaer(fagIder: string[]): Promise<Record<string, TemaIFag[]>> {
  const rader = sjekk(
    await supabase.from("temaer").select("id, slug, navn, fag_id").in("fag_id", fagIder).order("sortering")
  );
  const ut: Record<string, TemaIFag[]> = {};
  for (const { fag_id, ...tema } of rader) (ut[fag_id] ??= []).push(tema);
  return ut;
}

export async function hentTema(id: string): Promise<TemaDetaljer> {
  if (erEgetTema(id)) return hentEgneDetaljer(id);
  const t = sjekk(
    await supabase
      .from("temaer")
      .select("id, slug, navn, intro, status, sortering, antall_formler, antall_begreper, fag(id, navn, trinn(id, navn))")
      .eq("id", id)
      .maybeSingle()
  );
  const alle = sjekk(
    await supabase.from("temaer").select("id").eq("fag_id", t.fag.id).order("sortering")
  );
  return {
    id: t.id,
    slug: t.slug,
    navn: t.navn,
    intro: t.intro,
    status: t.status,
    fagId: t.fag.id,
    fagNavn: t.fag.navn,
    trinnId: t.fag.trinn.id,
    trinnNavn: t.fag.trinn.navn,
    nummer: alle.findIndex((a) => a.id === t.id) + 1,
    antallTemaer: alle.length,
    antallFormler: t.antall_formler,
    antallBegreper: t.antall_begreper,
  };
}

export async function hentOmfang(id: string) {
  if (erEgetTema(id)) return hentEgetOmfang(id);
  const antall = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const { count, error } = await q;
    if (error) throw new Error(error.message);
    return count ?? 0;
  };
  const sporsmal = () =>
    supabase.from("quiz_sporsmal").select("*", { count: "exact", head: true }).eq("tema_id", id);
  const [flashcards, quiz, miniprove, skriv, prove] = await Promise.all([
    antall(supabase.from("flashcards").select("*", { count: "exact", head: true }).eq("tema_id", id)),
    antall(sporsmal().eq("i_quiz", true)),
    antall(sporsmal().eq("i_miniprove", true)),
    // Bare kolonner eleven har lov til å lese – «*» ville tatt med fasiten.
    antall(supabase.from("skriveoppgaver").select("nokkel", { count: "exact", head: true }).eq("tema_id", id)),
    supabase.from("miniprover").select("minutter").eq("tema_id", id).maybeSingle(),
  ]);
  return { flashcards, quiz, miniprove, skriv, minutter: prove.data?.minutter ?? 0 };
}

// Kjernebegrepene først, så de som er merket «Ekstra».
export async function hentFlashcards(id: string): Promise<Flashcard[]> {
  if (erEgetTema(id)) return hentEgneFlashcards(id);
  return sjekk(
    await supabase
      .from("flashcards")
      .select("begrep, forklaring, kjerne, kilde, minne")
      .eq("tema_id", id)
      .order("kjerne", { ascending: false })
      .order("sortering")
  );
}

async function hentSporsmal(id: string, filter: "i_quiz" | "i_miniprove"): Promise<Sporsmal[]> {
  const rader = sjekk(
    await supabase
      .from("quiz_sporsmal")
      .select("nokkel, type, tekst, alternativer, riktig, forklaring, kjerne, kilde, minne")
      .eq("tema_id", id)
      .eq(filter, true)
      .order("sortering")
  );
  return rader as Sporsmal[];
}

export const hentQuiz = (id: string) => (erEgetTema(id) ? hentEgenQuiz(id) : hentSporsmal(id, "i_quiz"));

// Skriveoppgave i miniprøven. Fasiten kan ikke leses herfra – den kommer
// sammen med vurderingen (se lib/miniprove.ts).
// kilder: i repetisjonstemaet, temaene oppgaven bygger på.
// vanskelighet: enkel (sikter mot 2–3), middels (4–5) eller vanskelig (5–6).
export type Vanskelighet = "enkel" | "middels" | "vanskelig";
export type Skriveoppgave = {
  nokkel: string;
  tekst: string;
  kjerne: boolean;
  kilder: string[] | null;
  vanskelighet?: Vanskelighet;
};
// kunProve: spørsmålet finnes bare i prøven, ikke i quizen.
export type ProveSporsmal = Sporsmal & { kunProve: boolean };

export async function hentMiniprove(id: string) {
  if (erEgetTema(id)) return hentEgenMiniprove(id);
  const [sporsmal, skriv, prove] = await Promise.all([
    supabase
      .from("quiz_sporsmal")
      .select("nokkel, type, tekst, alternativer, riktig, forklaring, kjerne, kilde, minne, i_quiz")
      .eq("tema_id", id)
      .eq("i_miniprove", true)
      .order("sortering"),
    hentSkriveoppgaver(id),
    supabase.from("miniprover").select("minutter").eq("tema_id", id).maybeSingle(),
  ]);
  return {
    raske: sjekk(sporsmal).map(({ i_quiz, ...q }) => ({ ...(q as Sporsmal), kunProve: !i_quiz })) as ProveSporsmal[],
    skriv,
    minutter: sjekk(prove).minutter,
  };
}

// Kolonnen vanskelighet kom med migrasjonen miniprove_vanskelighet. Finnes den
// ikke ennå (42703), hentes oppgavene uten nivå – da er alle «enkel», som før.
async function hentSkriveoppgaver(id: string): Promise<Skriveoppgave[]> {
  const felt = "nokkel, tekst, kjerne, kilder";
  const svar = await supabase.from("skriveoppgaver").select(`${felt}, vanskelighet`).eq("tema_id", id).order("sortering");
  if (svar.error?.code === "42703") {
    return sjekk(await supabase.from("skriveoppgaver").select(felt).eq("tema_id", id).order("sortering")) as Skriveoppgave[];
  }
  return sjekk(svar) as Skriveoppgave[];
}

export async function hentSammendrag(id: string): Promise<string> {
  if (erEgetTema(id)) return (await hentEgetSammendrag(id)).sammendrag;
  const r = sjekk(await supabase.from("tema_innhold").select("sammendrag").eq("tema_id", id).maybeSingle());
  return r.sammendrag;
}

// Tankekartet er Premium, så det hentes for seg (hent_tankekart sjekker tilgangen).
export async function hentTankekart(id: string): Promise<Tankekart> {
  if (erEgetTema(id)) return (await hentEgetSammendrag(id)).tankekart;
  return sjekk(await supabase.rpc("hent_tankekart", { p_tema_id: id })) as unknown as Tankekart;
}

// Formelmatch er gratis, også med formlene fra hele faget (repetisjonstemaet),
// så formlene hentes med hent_formler og ikke fra tabellen.
export async function hentFormler(id: string): Promise<Formel[]> {
  if (erEgetTema(id)) return hentEgneFormler(id);
  return sjekk(await supabase.rpc("hent_formler", { p_tema_id: id })) as unknown as Formel[];
}

// Begrepmatch: begrepene i temaet med en kort forklaring (eller et synonym),
// laget av flashcardene. Gratis, også for hele faget. Egne temaer har ingen.
export async function hentBegreper(id: string): Promise<Formel[]> {
  if (erEgetTema(id)) return [];
  return sjekk(await supabase.rpc("hent_begreper", { p_tema_id: id })) as unknown as Formel[];
}

// Fremdrift ---------------------------------------------------------------------

export async function hentFremdrift(temaIder: string[]): Promise<Record<string, Fremdrift>> {
  if (!temaIder.length) return {};
  const egne = temaIder.filter(erEgetTema);
  const vanlige = temaIder.filter((id) => !erEgetTema(id));
  const ut: Record<string, Fremdrift> = egne.length ? await hentEgenFremdrift(egne) : {};
  if (!vanlige.length) return ut;
  const rader = sjekk(
    await supabase
      .from("fremdrift")
      .select("tema_id, aktivitet, beste, av, sist_ovd")
      .in("tema_id", vanlige)
  );
  return leggTil(ut, rader);
}

// Fremdriften i alle fagene på et trinn. Filtrerer på faget og ikke på temaene,
// for et trinn kan ha flere hundre temaer – for mange til å stå i adressen.
export async function hentTrinnFremdrift(fagIder: string[]): Promise<Record<string, Fremdrift>> {
  const rader = sjekk(
    await supabase
      .from("fremdrift")
      .select("tema_id, aktivitet, beste, av, sist_ovd, temaer!inner(fag_id)")
      .in("temaer.fag_id", fagIder)
  );
  return leggTil({}, rader);
}

function leggTil(
  ut: Record<string, Fremdrift>,
  rader: { tema_id: string; aktivitet: string; beste: number; av: number; sist_ovd: string }[]
) {
  for (const r of rader) {
    (ut[r.tema_id] ??= {})[r.aktivitet as Aktivitet] = { beste: r.beste, av: r.av, sistOvd: r.sist_ovd };
  }
  return ut;
}

export type SistOvdTema = {
  id: string;
  navn: string;
  fagNavn: string;
  trinnNavn: string;
  fremdrift: Fremdrift;
};

// Temaene brukeren har øvd på sist, nyeste først.
export async function hentSisteTemaer(antall: number): Promise<SistOvdTema[]> {
  const rader = sjekk(
    await supabase
      .from("fremdrift")
      .select("tema_id, sist_ovd, temaer(navn, fag(navn, trinn(navn)))")
      .order("sist_ovd", { ascending: false })
      .limit(antall * 3)
  );
  const valgte = new Map<string, Omit<SistOvdTema, "fremdrift">>();
  for (const r of rader) {
    if (valgte.size >= antall) break;
    if (!r.temaer || valgte.has(r.tema_id)) continue;
    valgte.set(r.tema_id, {
      id: r.tema_id,
      navn: r.temaer.navn,
      fagNavn: r.temaer.fag.navn,
      trinnNavn: r.temaer.fag.trinn.navn,
    });
  }
  const fremdrift = await hentFremdrift([...valgte.keys()]);
  return [...valgte.values()].map((t) => ({ ...t, fremdrift: fremdrift[t.id] ?? {} }));
}

export type SvakestTema = {
  id: string;
  navn: string;
  fagNavn: string;
  aktivitet: "quiz" | "miniprove";
  prosent: number;
};

// Temaet eleven er svakest på: lavest beste resultat i quiz eller miniprøve de
// siste 90 dagene. Flashcards teller ikke, for der vurderer eleven seg selv, og
// repetisjonstemaet er ikke ett tema. Fra 80 % regnes det ikke som svakt.
export async function hentSvakestTema(): Promise<SvakestTema | null> {
  const rader = sjekk(
    await supabase
      .from("fremdrift")
      .select("tema_id, aktivitet, beste, av, sist_ovd, temaer(slug, navn, fag(navn))")
      .in("aktivitet", ["quiz", "miniprove"])
      .gte("sist_ovd", new Date(Date.now() - 90 * 86_400_000).toISOString())
  );
  const svakest = rader
    .filter((r) => r.temaer && r.temaer.slug !== REPETISJON && r.beste / r.av < 0.8)
    .sort((a, b) => a.beste / a.av - b.beste / b.av || b.sist_ovd.localeCompare(a.sist_ovd))[0];
  if (!svakest) return null;
  return {
    id: svakest.tema_id,
    navn: svakest.temaer.navn,
    fagNavn: svakest.temaer.fag.navn,
    aktivitet: svakest.aktivitet as SvakestTema["aktivitet"],
    prosent: Math.round((svakest.beste / svakest.av) * 100),
  };
}

// Andel av temaet som er gjennomgått: snittet av beste resultat i de tre
// øvingsformene (en form man ikke har prøvd, teller som 0).
export function prosentGjennomgatt(f: Fremdrift | undefined): number {
  if (!f) return 0;
  const deler = (["flashcards", "quiz", "miniprove"] as const).map((a) =>
    f[a] ? f[a].beste / f[a].av : 0
  );
  return Math.round((deler.reduce((s, x) => s + x, 0) / deler.length) * 100);
}

export function sistOvd(f: Fremdrift | undefined): string | null {
  const datoer = Object.values(f ?? {}).map((r) => r.sistOvd);
  if (!datoer.length) return null;
  const sist = new Date(datoer.sort().at(-1)!);
  const dager = Math.floor(
    (new Date().setHours(0, 0, 0, 0) - new Date(sist).setHours(0, 0, 0, 0)) / 86_400_000
  );
  if (dager <= 0) return "Sist øvd i dag";
  if (dager === 1) return "Sist øvd i går";
  if (dager < 7) return `Sist øvd for ${dager} dager siden`;
  return `Sist øvd ${sist.toLocaleDateString("nb-NO", { day: "numeric", month: "long" })}`;
}

// Lagrer resultatet. Med konkurransen (supabase/migrations/…_konkurranse.sql)
// svarer databasen med poengene eleven fikk, og Poengvarsel viser dem – og
// eventuelle nye merker (100 kort, alt riktig …).
export async function lagreResultat(id: string, aktivitet: Aktivitet, resultat: number, av: number) {
  // Egne temaer: fremdriften lagres, men uten poeng og merker.
  if (erEgetTema(id)) return lagreEgetResultat(id, aktivitet, resultat, av);
  const { data, error } = await supabase.rpc("lagre_resultat", {
    p_tema_id: id,
    p_aktivitet: aktivitet,
    p_resultat: resultat,
    p_av: av,
  });
  if (error) {
    console.error("Kunne ikke lagre resultatet:", error.message);
    return;
  }
  if (typeof data === "number") {
    varsleOmPoeng(data);
    void sjekkNyeMerker();
  }
}
