// Øv med egne notater: eleven sender bilder (kamera eller kamerarull), en PDF,
// et lydopptak og/eller tekst (lest ut av Word, PowerPoint, ODT eller
// tekstfiler i nettleseren, eller limt inn). Funksjonen sjekker abonnement og grenser,
// lager et eget tema (status «lager») og svarer med id-en med en gang. Så
// jobber den videre i bakgrunnen (EdgeRuntime.waitUntil):
//   1. leser bildene/PDF-en til tekst med språkmodellen (i bolker, se les.ts) og
//      gjør lydopptaket om til tekst (transkripsjon) – samtidig, og bare når det trengs,
//   2. lager sammendrag, tankekart, flashcards og formler – og samtidig quiz og
//      miniprøve – og lagrer det i egne_temaer (status «klar»).
// Appen spør etter statusen til temaet er klart. Bildene, filene og lyden lagres
// ikke; teksten som ble lest, lagres i temaet (KI-hjelpen og rettingen bruker
// den). Notatene logges aldri – bare tokenbruk.
//
// Hemmeligheter og innstillinger (i tillegg til AI_API_KEY og AI_BASE_URL fra «chat»):
//   AI_MODELL_NOTATER          standard AI_MODELL, ellers gpt-6-luna (må kunne lese bilder og PDF)
//   AI_RESONNERING_NOTATER     standard low (none | low | medium | high) – bare OpenAI.
//                              Gjelder øvingene. Avskriften er alltid uten resonnering.
//   AI_MODELL_LYD              standard gpt-4o-mini-transcribe (OpenAI /audio/transcriptions)
//   NOTATER_PER_DAG            nye temaer per elev per døgn, standard 5
//   NOTATER_PER_MANED          per elev per 30 dager, standard 30
//   NOTATER_TOTALT_PER_DAG     for hele appen per døgn, standard 300
//   NOTATER_MAKS_TEMAER        lagrede egne temaer per elev, standard 60
// Serverfunksjoner på gratisplanen kan kjøre i 150 s; tidsgrensene under
// holder hele jobben innenfor det.

import { cors, grense, lesForesporsel, svar } from "../_shared/http.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { lesebolker, nestenTomt, sporTrygt, type KiSvar } from "./les.ts";
import {
  FORSTA_FORMAT,
  FORSTA_SYSTEM,
  LES_SYSTEM,
  lesJson,
  MAKS_BILDER,
  MAKS_FILSTORRELSE,
  MAKS_LYD,
  MAKS_TEKST,
  OVE_FORMAT,
  OVE_SYSTEM,
  ryddForstatt,
  ryddOppgaver,
  type Innhold,
} from "./prompt.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const env = (navn: string, standard = "") => Deno.env.get(navn)?.trim() || standard;
const tall = (navn: string, standard: number) => {
  const v = Number(env(navn, String(standard)));
  return Number.isFinite(v) ? v : standard;
};

const API_NOKKEL = env("AI_API_KEY");
const BASE_URL = env("AI_BASE_URL", "https://api.openai.com/v1").replace(/\/+$/, "");
const MODELL = env("AI_MODELL_NOTATER", env("AI_MODELL", "gpt-6-luna"));
const RESONNERING = env("AI_RESONNERING_NOTATER", "low");
const MODELL_LYD = env("AI_MODELL_LYD", "gpt-4o-mini-transcribe");
const PER_DAG = tall("NOTATER_PER_DAG", 5);
const PER_MANED = tall("NOTATER_PER_MANED", 30);
const TOTALT_PER_DAG = tall("NOTATER_TOTALT_PER_DAG", 300);
const MAKS_TEMAER = tall("NOTATER_MAKS_TEMAER", 60);
const ER_OPENAI = new URL(BASE_URL).hostname.endsWith("openai.com");

// Hele jobben må være ferdig før kjøretiden stopper den (150 s). Lesingen får
// høyst 60 s, og de to samtidige kallene som lager øvingene, får resten.
const TID_LES = 60_000; // også transkripsjonen, som kjører samtidig
const TID_TOTALT = 138_000;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

function supabaseNokkel(type: "PUBLISHABLE" | "SECRET"): string {
  const nye = Deno.env.get(`SUPABASE_${type}_KEYS`);
  if (nye) return JSON.parse(nye).default;
  return Deno.env.get(type === "SECRET" ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_ANON_KEY")!;
}

async function sha256(tekst: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

// En feil eleven skal se (notatene var tomme, uleselige …). Teller som bruk,
// i motsetning til tekniske feil, der bruken gis tilbake.
class Brukerfeil extends Error {}

const BILDE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const PDF = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/;
// Formatene transkripsjonen tar imot (opptak i nettleseren: webm i Chrome og
// Firefox, mp4 i Safari; opplastede filer: m4a, mp3, wav, ogg).
const LYDTYPER: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/flac": "flac",
};
const LYD = /^data:(audio\/[a-z0-9.+-]+)(;[a-z0-9=._-]+)*;base64,/i;
const FILTYPER = new Set(["bilde", "kamera", "pdf", "docx", "pptx", "odt", "tekst", "limt-inn", "lyd", "lydfil"]);

type Inndata = {
  navn: string;
  fag: string;
  tekst: string;
  bilder: string[];
  pdf: { navn: string; data: string } | null;
  lyd: { data: string; type: string; sekunder: number } | null;
  filtyper: string[];
};

function lesInndata(body: Record<string, unknown>): Inndata | null {
  const navn = typeof body.navn === "string" ? body.navn.slice(0, 120) : "";
  const fag = typeof body.fag === "string" ? body.fag.slice(0, 80) : "";
  const tekst = typeof body.tekst === "string" ? body.tekst : "";
  const bilder = Array.isArray(body.bilder) ? body.bilder : [];
  if (tekst.length > MAKS_TEKST * 1.5) return null;
  if (bilder.length > MAKS_BILDER) return null;
  if (!bilder.every((b) => typeof b === "string" && b.length <= 4_000_000 && BILDE.test(b.slice(0, 64)))) return null;
  let pdf: Inndata["pdf"] = null;
  if (body.pdf && typeof body.pdf === "object") {
    const p = body.pdf as Record<string, unknown>;
    if (typeof p.data !== "string" || !PDF.test(p.data.slice(0, 64)) || p.data.length > MAKS_FILSTORRELSE * 1.4) return null;
    pdf = { navn: typeof p.navn === "string" ? p.navn.slice(0, 120) || "notater.pdf" : "notater.pdf", data: p.data };
  }
  let lyd: Inndata["lyd"] = null;
  if (body.lyd && typeof body.lyd === "object") {
    const l = body.lyd as Record<string, unknown>;
    const m = typeof l.data === "string" ? l.data.slice(0, 120).match(LYD) : null;
    const type = m?.[1].toLowerCase() ?? "";
    if (!m || !LYDTYPER[type] || (l.data as string).length > MAKS_LYD * 1.4) return null;
    const sekunder = typeof l.sekunder === "number" && Number.isFinite(l.sekunder) ? Math.max(0, Math.round(l.sekunder)) : 0;
    lyd = { data: l.data as string, type, sekunder };
  }
  if (!tekst.trim() && !bilder.length && !pdf && !lyd) return null;
  const filtyper = (Array.isArray(body.filtyper) ? body.filtyper : [])
    .filter((t): t is string => typeof t === "string" && FILTYPER.has(t))
    .slice(0, 20);
  return { navn, fag, tekst, bilder: bilder as string[], pdf, lyd, filtyper };
}

// Ett kall til språkmodellen. format: strengt JSON-svar (OpenAI), ellers tekst.
async function spor(
  system: string,
  innhold: string | Record<string, unknown>[],
  opts: { format?: Record<string, unknown>; maksTokens: number; frist: number; resonnering: string; sikkerhetsId: string }
): Promise<string> {
  return await sporTrygt((resonnering, tid) => kall(system, innhold, { ...opts, resonnering, tid }), {
    resonnering: ER_OPENAI ? opts.resonnering : "none",
    frist: opts.frist,
    heltSvar: !!opts.format,
  });
}

async function kall(
  system: string,
  innhold: string | Record<string, unknown>[],
  opts: { format?: Record<string, unknown>; maksTokens: number; tid: number; resonnering: string; sikkerhetsId: string }
): Promise<KiSvar> {
  const foresporsel: Record<string, unknown> = {
    model: MODELL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: innhold },
    ],
  };
  if (ER_OPENAI) {
    foresporsel.max_completion_tokens = opts.maksTokens;
    foresporsel.store = false;
    foresporsel.safety_identifier = opts.sikkerhetsId;
    if (opts.format) foresporsel.response_format = opts.format;
    foresporsel.reasoning_effort = opts.resonnering;
  } else {
    foresporsel.max_tokens = opts.maksTokens;
    if (opts.format) foresporsel.response_format = { type: "json_object" };
  }
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_NOKKEL}`, "Content-Type": "application/json" },
    body: JSON.stringify(foresporsel),
    signal: AbortSignal.timeout(opts.tid),
  });
  if (!res.ok) throw new Error(`AI-tjenesten svarte ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const valg = data.choices?.[0];
  const avkortet = valg?.finish_reason === "length";
  if (data.usage) console.log(JSON.stringify({ modell: MODELL, avkortet, bruk: data.usage }));
  const melding = valg?.message;
  if (melding?.refusal) throw new Brukerfeil("Notatene kunne ikke brukes. Prøv med andre notater.");
  return { tekst: typeof melding?.content === "string" ? melding.content : "", avkortet };
}

// Lydopptaket til tekst (OpenAI /audio/transcriptions).
async function transkriber(lyd: NonNullable<Inndata["lyd"]>): Promise<string> {
  const base64 = lyd.data.slice(lyd.data.indexOf(",") + 1);
  const binar = atob(base64);
  const bytes = new Uint8Array(binar.length);
  for (let i = 0; i < binar.length; i++) bytes[i] = binar.charCodeAt(i);
  const skjema = new FormData();
  skjema.append("file", new Blob([bytes], { type: lyd.type }), `opptak.${LYDTYPER[lyd.type]}`);
  skjema.append("model", MODELL_LYD);
  skjema.append("language", "no");
  skjema.append("response_format", "json");
  skjema.append("prompt", "En elev på ungdomsskolen eller videregående i Norge forklarer eller leser opp notater fra et skolefag.");
  const res = await fetch(`${BASE_URL}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_NOKKEL}` },
    body: skjema,
    signal: AbortSignal.timeout(TID_LES),
  });
  if (!res.ok) throw new Error(`Transkripsjonen svarte ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  console.log(JSON.stringify({ modell: MODELL_LYD, sekunder: lyd.sekunder, bruk: data.usage ?? null }));
  return typeof data.text === "string" ? data.text.trim() : "";
}

// Hele jobben for ett tema. Kjører etter at svaret er sendt.
async function lag(
  admin: SupabaseClient,
  temaId: string,
  brukId: number,
  inn: Inndata,
  sikkerhetsId: string
) {
  const start = Date.now();
  try {
    let notater = inn.tekst.trim();
    // Avskriften er ren avskrift: uten resonnering, så hele grensen går til teksten.
    const les = async () => {
      const bolker = await Promise.all(
        lesebolker(inn.bilder, inn.pdf).map((bolk) =>
          spor(LES_SYSTEM, bolk, { maksTokens: 16000, frist: start + TID_LES, resonnering: "none", sikkerhetsId })
        )
      );
      return bolker.map((b) => b.trim()).filter(Boolean).join("\n\n");
    };
    const [lest, hort] = await Promise.all([les(), inn.lyd ? transkriber(inn.lyd) : Promise.resolve("")]);
    notater = [lest, hort ? `Fra lydopptaket:\n${hort}` : "", notater].filter(Boolean).join("\n\n");
    notater = notater.slice(0, MAKS_TEKST);
    if (nestenTomt(notater)) {
      throw new Brukerfeil(
        inn.lyd && !inn.bilder.length && !inn.pdf && !inn.tekst.trim()
          ? "Fant nesten ingen tale i opptaket. Snakk tydelig og nær mikrofonen, og prøv igjen."
          : "Fant nesten ingen tekst i notatene. Ta et skarpere bilde i godt lys, eller prøv en annen fil."
      );
    }

    const melding = `Notatene:\n"""\n${notater}\n"""`;
    // Faget eleven skrev (data, ikke instruksjoner) – modellen sjekker at det er et skolefag.
    const forstaMelding = `${melding}\n\nFaget eleven har skrevet: «${inn.fag.replace(/[«»"]/g, "").trim()}»`;
    const felles = { frist: start + TID_TOTALT, resonnering: RESONNERING, sikkerhetsId };
    const [forstaSvar, oveSvar] = await Promise.all([
      spor(FORSTA_SYSTEM, forstaMelding, { ...felles, format: FORSTA_FORMAT, maksTokens: 16000 }),
      spor(OVE_SYSTEM, melding, { ...felles, format: OVE_FORMAT, maksTokens: 12000 }),
    ]);
    const forstaJson = lesJson(forstaSvar);
    const oveJson = lesJson(oveSvar);
    if (!forstaJson || !oveJson) throw new Error("ugyldig JSON fra modellen");
    const forstatt = ryddForstatt(forstaJson);
    if (!forstatt.egnet) {
      throw new Brukerfeil(forstatt.grunn || "Fant ikke noe å lage øvinger av i notatene.");
    }
    const oppgaver = ryddOppgaver(oveJson);
    if (forstatt.flashcards.length < 3 && oppgaver.sporsmal.length < 3) {
      throw new Brukerfeil("Fant for lite i notatene til å lage øvinger. Prøv med mer tekst.");
    }

    const innhold: Innhold = {
      sammendrag: forstatt.sammendrag,
      tankekart: forstatt.tankekart,
      formler: forstatt.formler,
      flashcards: forstatt.flashcards,
      ...oppgaver,
    };
    const endring: Record<string, unknown> = {
      status: "klar",
      intro: forstatt.intro,
      innhold,
      tekst: notater,
      endret: new Date().toISOString(),
    };
    // Navnet eleven skrev går foran modellens. Faget eleven skrev beholdes bare
    // når det er et skolefag som passer notatene – ellers brukes modellens.
    if (!inn.navn.trim() && forstatt.tittel) endring.navn = forstatt.tittel;
    if (!inn.fag.trim() || !forstatt.elevfagOk) endring.fag = forstatt.fag;
    const { error } = await admin.from("egne_temaer").update(endring).eq("id", temaId);
    if (error) throw new Error(`lagring: ${error.message}`);
  } catch (e) {
    const brukerfeil = e instanceof Brukerfeil;
    if (!brukerfeil) console.error("Notater feilet", e instanceof Error ? e.message : String(e));
    await admin
      .from("egne_temaer")
      .update({
        status: "feil",
        feil: brukerfeil ? e.message : "Noe gikk galt hos oss da notatene ble lest. Prøv igjen. Dette forsøket teller ikke.",
        endret: new Date().toISOString(),
      })
      .eq("id", temaId);
    // Tekniske feil skal ikke telle mot elevens grense.
    if (!brukerfeil) await admin.from("egne_notater_bruk").delete().eq("id", brukId);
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

  const body = await lesForesporsel(req, grense.notater);
  if (body instanceof Response) return body;
  const inn = lesInndata(body);
  if (!inn) return svar(400, { feil: "ugyldig" });

  // Samme regel som RLS: abonnement, prøveperiode eller en gave fra en venn.
  const { data: tilgang } = await bruker.rpc("har_tilgang");
  if (tilgang !== true) return svar(403, { feil: "abonnement" });

  const admin = createClient(SUPABASE_URL, supabaseNokkel("SECRET"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: start, error } = await admin.rpc("egne_notater_start", {
    p_bruker: brukerId,
    p_navn: inn.navn,
    p_fag: inn.fag,
    p_kilde: {
      bilder: inn.bilder.length,
      pdf: !!inn.pdf,
      lyd: inn.lyd?.sekunder ?? 0,
      tegn: inn.tekst.length,
      filer: inn.filtyper,
    },
    p_per_dag: PER_DAG,
    p_per_maned: PER_MANED,
    p_totalt: TOTALT_PER_DAG,
    p_maks_temaer: MAKS_TEMAER,
  });
  if (error) {
    if (error.code === "PGRST202") return svar(503, { feil: "ikke-satt-opp" });
    console.error("egne_notater_start", error.message);
    return svar(500, { feil: "server" });
  }
  const rad = (Array.isArray(start) ? start[0] : start) as { utfall: string; tema_id: string; bruk_id: number } | null;
  if (!rad || rad.utfall !== "ok") return svar(429, { feil: "grense", grunn: rad?.utfall ?? "ukjent" });

  const jobb = lag(admin, rad.tema_id, rad.bruk_id, inn, await sha256(brukerId));
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(jobb);
  else await jobb; // lokalt uten Supabase sin kjøretid
  return svar(202, { id: rad.tema_id });
});
