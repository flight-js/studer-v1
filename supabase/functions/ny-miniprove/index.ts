// Ny miniprøve hver gang: KI lager nye skriveoppgaver til eleven for et tema og
// et nivå (enkel, middels eller vanskelig). Oppgavebanken (skriveoppgaver) og
// sammendraget brukes som grunnlag og eksempler.
//
// Kall: POST { temaId, niva, levert? }
//   levert: id-en til prøven eleven nettopp leverte. Den merkes som levert, så
//   neste prøve kan lages.
// Svar:
//   { status: "klar", id, oppgaver: [{ nokkel, tekst }] }  – prøven er klar
//   { status: "lager" }                                     – KI-en jobber, spør igjen om litt
//   { status: "grense", grunn: "dag" | "totalt" }            – appen bruker oppgavebanken
// Eleven har høyst én aktiv prøve per tema og nivå. Er den ikke levert, får
// eleven den samme igjen – det lages ingen ny før den er levert. En ny prøve
// lages i bakgrunnen (EdgeRuntime.waitUntil). Fasiten sendes aldri herfra –
// den kommer fra «vurder» sammen med rettingen. Bare vanlige temaer (ikke
// repetisjonen av hele faget eller egne temaer). Krever abonnement.
//
// Hemmeligheter og innstillinger (i tillegg til AI_API_KEY og AI_BASE_URL fra «chat»):
//   AI_MODELL_MINIPROVE          standard AI_MODELL, ellers gpt-6-luna
//   AI_RESONNERING_MINIPROVE     standard medium (none | low | medium | high) – bare OpenAI
//   MINIPROVE_PER_DAG            nye prøver per elev per døgn, standard 12
//   MINIPROVE_TOTALT_PER_DAG     for hele appen per døgn, standard 3000
// Serverfunksjoner på gratisplanen kan kjøre i 150 s; tidsgrensen under holder
// jobben innenfor det.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  type Eksempel,
  FORMAT,
  lagMelding,
  lesJson,
  NIVAER,
  ryddOppgaver,
  SYSTEM,
  type Vanskelighet,
} from "./prompt.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const env = (navn: string, standard = "") => Deno.env.get(navn)?.trim() || standard;
const tall = (navn: string, standard: number) => {
  const v = Number(env(navn, String(standard)));
  return Number.isFinite(v) ? v : standard;
};

const API_NOKKEL = env("AI_API_KEY");
const BASE_URL = env("AI_BASE_URL", "https://api.openai.com/v1").replace(/\/+$/, "");
const MODELL = env("AI_MODELL_MINIPROVE", env("AI_MODELL", "gpt-6-luna"));
const RESONNERING = env("AI_RESONNERING_MINIPROVE", "medium");
const PER_DAG = tall("MINIPROVE_PER_DAG", 12);
const TOTALT_PER_DAG = tall("MINIPROVE_TOTALT_PER_DAG", 3000);
const ER_OPENAI = new URL(BASE_URL).hostname.endsWith("openai.com");
const TID_LAG = 130_000;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

function supabaseNokkel(type: "PUBLISHABLE" | "SECRET"): string {
  const nye = Deno.env.get(`SUPABASE_${type}_KEYS`);
  if (nye) return JSON.parse(nye).default;
  return Deno.env.get(type === "SECRET" ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_ANON_KEY")!;
}

function svar(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function sha256(tekst: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// '<fag>:<slug>' – ikke egne temaer («egne:<uuid>») eller repetisjonen.
const TEMA = /^[a-z0-9-]+:[a-z0-9-]+$/;
const erVanligTema = (id: string) => TEMA.test(id) && !id.startsWith("egne:") && !id.endsWith(":repetisjon");

type Lagret = { nokkel: string; tekst: string };
const utenFasit = (oppgaver: unknown): Lagret[] =>
  (Array.isArray(oppgaver) ? oppgaver : []).map((o: Lagret) => ({ nokkel: o.nokkel, tekst: o.tekst }));

type TemaRad = {
  navn: string;
  intro: string;
  publisert: boolean;
  kompetansemaal: number[] | null;
  fag: { navn: string; kompetansemaal: { nr: number; kort: string }[] | null; trinn: { navn: string } };
};

// Oppgavebanken for temaet. Uten kolonnen vanskelighet (migrasjonen
// miniprove_vanskelighet er ikke kjørt, 42703) er alle «enkel».
async function hentBank(admin: SupabaseClient, temaId: string): Promise<Eksempel[]> {
  const hent = (felt: string) => admin.from("skriveoppgaver").select(felt).eq("tema_id", temaId).order("sortering");
  let { data, error } = await hent("tekst, fasit, vanskelighet");
  if (error?.code === "42703") ({ data, error } = await hent("tekst, fasit"));
  if (error) throw new Error(`oppgavebanken: ${error.message}`);
  return ((data ?? []) as unknown as { tekst: string; fasit: string; vanskelighet?: Vanskelighet }[]).map((r) => ({
    tekst: r.tekst,
    fasit: r.fasit,
    vanskelighet: r.vanskelighet ?? "enkel",
  }));
}

// Ett kall til språkmodellen med strengt JSON-svar.
async function spor(system: string, melding: string, sikkerhetsId: string): Promise<string> {
  const foresporsel: Record<string, unknown> = {
    model: MODELL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: melding },
    ],
  };
  if (ER_OPENAI) {
    foresporsel.max_completion_tokens = 16000;
    foresporsel.store = false;
    foresporsel.safety_identifier = sikkerhetsId;
    foresporsel.response_format = FORMAT;
    if (RESONNERING) foresporsel.reasoning_effort = RESONNERING;
  } else {
    foresporsel.max_tokens = 6000;
    foresporsel.response_format = { type: "json_object" };
  }
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_NOKKEL}`, "Content-Type": "application/json" },
    body: JSON.stringify(foresporsel),
    signal: AbortSignal.timeout(TID_LAG),
  });
  if (!res.ok) throw new Error(`AI-tjenesten svarte ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  // Bare tokenbruk logges – aldri innholdet.
  if (data.usage) console.log(JSON.stringify({ modell: MODELL, bruk: data.usage }));
  const svarfraKi = data.choices?.[0]?.message;
  if (svarfraKi?.refusal) throw new Error("modellen avslo");
  return typeof svarfraKi?.content === "string" ? svarfraKi.content : "";
}

// Lager prøven. Kjører etter at svaret er sendt. Feiler noe, merkes prøven som
// feilet (teller ikke mot grensen), og appen bruker oppgavebanken.
async function lag(
  admin: SupabaseClient,
  proveId: string,
  brukerId: string,
  temaId: string,
  niva: Vanskelighet,
  sikkerhetsId: string
) {
  try {
    const [temaSvar, innholdSvar, bank, tidligereSvar] = await Promise.all([
      admin
        .from("temaer")
        .select("navn, intro, publisert, kompetansemaal, fag(navn, kompetansemaal, trinn(navn))")
        .eq("id", temaId)
        .maybeSingle(),
      admin.from("tema_innhold").select("sammendrag").eq("tema_id", temaId).maybeSingle(),
      hentBank(admin, temaId),
      admin
        .from("genererte_miniprover")
        .select("oppgaver")
        .eq("bruker_id", brukerId)
        .eq("tema_id", temaId)
        .eq("niva", niva)
        .eq("status", "klar")
        .not("levert", "is", null)
        .order("opprettet", { ascending: false })
        .limit(2),
    ]);
    const tema = temaSvar.data as unknown as TemaRad | null;
    if (!tema?.publisert) throw new Error("temaet finnes ikke eller er ikke publisert");
    const mal = tema.fag.kompetansemaal ?? [];
    const kompetansemaal = (tema.kompetansemaal ?? [])
      .map((nr) => mal.find((k) => k.nr === nr)?.kort)
      .filter((k): k is string => !!k);
    const tidligere = ((tidligereSvar.data ?? []) as { oppgaver: unknown }[]).flatMap((r) =>
      utenFasit(r.oppgaver).map((o) => o.tekst)
    );

    const melding = lagMelding(
      {
        trinn: tema.fag.trinn.navn,
        fag: tema.fag.navn,
        tema: tema.navn,
        intro: tema.intro,
        kompetansemaal,
        sammendrag: (innholdSvar.data as { sammendrag: string } | null)?.sammendrag ?? "",
      },
      niva,
      bank,
      tidligere
    );
    const oppgaver = ryddOppgaver(lesJson(await spor(SYSTEM, melding, sikkerhetsId)), niva);
    if (!oppgaver) throw new Error("for få gyldige oppgaver fra modellen");

    const { error } = await admin
      .from("genererte_miniprover")
      .update({ status: "klar", oppgaver })
      .eq("id", proveId);
    if (error) throw new Error(`lagring: ${error.message}`);
  } catch (e) {
    console.error("Ny miniprøve feilet", e instanceof Error ? e.message : String(e));
    await admin.from("genererte_miniprover").update({ status: "feil" }).eq("id", proveId);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return svar(405, { feil: "metode" });

  // Hvem spør? verify_jwt slipper gjennom anonyme kall med den publiserbare
  // nøkkelen – derfor sjekkes rollen her.
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  const bruker = createClient(SUPABASE_URL, supabaseNokkel("PUBLISHABLE"), {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: claimsData } = await bruker.auth.getClaims(token);
  const claims = claimsData?.claims;
  const brukerId = claims?.role === "authenticated" ? claims.sub : undefined;
  if (!brukerId) return svar(401, { feil: "ikke-innlogget" });
  if (!API_NOKKEL) return svar(503, { feil: "ikke-satt-opp" });

  let temaId: unknown, niva: unknown, levert: unknown;
  try {
    ({ temaId, niva, levert } = await req.json());
  } catch {
    return svar(400, { feil: "ugyldig" });
  }
  if (
    typeof temaId !== "string" || temaId.length > 200 || !erVanligTema(temaId) ||
    typeof niva !== "string" || !NIVAER.includes(niva as Vanskelighet) ||
    (levert !== undefined && levert !== null && (typeof levert !== "string" || !UUID.test(levert)))
  ) {
    return svar(400, { feil: "ugyldig" });
  }

  // Samme regel som RLS: abonnement, prøveperiode eller en gave fra en venn.
  const { data: tilgang } = await bruker.rpc("har_tilgang");
  if (tilgang !== true) return svar(403, { feil: "abonnement" });

  const admin = createClient(SUPABASE_URL, supabaseNokkel("SECRET"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (typeof levert === "string") {
    await admin
      .from("genererte_miniprover")
      .update({ levert: new Date().toISOString() })
      .eq("id", levert)
      .eq("bruker_id", brukerId)
      .eq("status", "klar")
      .is("levert", null);
  }

  const { data: start, error } = await admin.rpc("ny_miniprove_start", {
    p_bruker: brukerId,
    p_tema: temaId,
    p_niva: niva,
    p_per_dag: PER_DAG,
    p_totalt: TOTALT_PER_DAG,
  });
  if (error) {
    if (error.code === "PGRST202") return svar(503, { feil: "ikke-satt-opp" });
    if (error.code === "23503") return svar(404, { feil: "fant-ikke-tema" });
    console.error("ny_miniprove_start", error.message);
    return svar(500, { feil: "server" });
  }
  const rad = (Array.isArray(start) ? start[0] : start) as
    | { utfall: string; prove_id: string | null; status: string | null; oppgaver: unknown }
    | null;
  if (!rad) return svar(500, { feil: "server" });

  if (rad.utfall === "dag" || rad.utfall === "totalt") return svar(200, { status: "grense", grunn: rad.utfall });
  if (rad.utfall === "finnes") {
    return rad.status === "klar"
      ? svar(200, { status: "klar", id: rad.prove_id, oppgaver: utenFasit(rad.oppgaver) })
      : svar(200, { status: "lager" });
  }

  const jobb = lag(admin, rad.prove_id!, brukerId, temaId, niva as Vanskelighet, await sha256(brukerId));
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(jobb);
  else await jobb; // lokalt uten Supabase sin kjøretid
  return svar(202, { status: "lager" });
});
