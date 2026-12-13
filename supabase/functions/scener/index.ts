// Forslag til huskescener i escape room (siden /escape). Bare Premium.
//
// Eleven går inn i et rom i huskepalasset sitt. Funksjonen henter begrepene i
// rommet (palass.plassering) og gjenstandene på stedene (escape_plasser), og ber
// språkmodellen om tre scener per sted. Forslagene lagres i scene_forslag per
// begrep og sted, så de aldri lages på nytt – neste elev med samme begrep på
// samme sted får dem uten et nytt modellkall.
//
// Ett modellkall per rom teller som én vurdering i samme dagskvote som
// miniprøven (ai_registrer_vurdering). Bruker rommet bare lagrede forslag,
// telles det ikke. Feiler modellen, svarer funksjonen med de stedene den har,
// og appen bruker en mal for resten.
//
// Hemmeligheter og innstillinger (i tillegg til AI_API_KEY og AI_BASE_URL fra «chat»):
//   AI_MODELL_SCENER         standard AI_MODELL_VURDERING, AI_MODELL, ellers gpt-6-luna
//   AI_RESONNERING_SCENER    standard low (none | low | medium | high) – bare OpenAI
//   AI_GRENSE_VURDERING      vurderinger per dag per elev, standard 150
//   AI_GRENSE_VURDERING_TOTALT  vurderinger per dag for hele appen, standard 30000

import { createClient } from "npm:@supabase/supabase-js@2";
import { lagScener, lesScener, SCENE_FORMAT, type Sted } from "./prompt.ts";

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
const MODELL = env("AI_MODELL_SCENER", env("AI_MODELL_VURDERING", env("AI_MODELL", "gpt-6-luna")));
const RESONNERING = env("AI_RESONNERING_SCENER", "low");
const GRENSE_DAG = tall("AI_GRENSE_VURDERING", 150);
const GRENSE_TOTALT = tall("AI_GRENSE_VURDERING_TOTALT", 30000);
const ER_OPENAI = new URL(BASE_URL).hostname.endsWith("openai.com");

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

type Plassert = { rom: number; plass: number; type: string; nokkel: string; begrep: string; betydning: string };

async function spor(system: string, bruker: string, brukerId: string) {
  const foresporsel: Record<string, unknown> = {
    model: MODELL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: bruker },
    ],
  };
  if (ER_OPENAI) {
    foresporsel.max_completion_tokens = 4000;
    foresporsel.response_format = SCENE_FORMAT;
    foresporsel.store = false;
    foresporsel.safety_identifier = await sha256(brukerId);
    if (RESONNERING) foresporsel.reasoning_effort = RESONNERING;
  } else {
    foresporsel.max_tokens = 4000;
  }
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_NOKKEL}`, "Content-Type": "application/json" },
    body: JSON.stringify(foresporsel),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`AI-tjenesten svarte ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  // Bare tokenbruk logges – aldri begrepene.
  if (data.usage) console.log(JSON.stringify({ modell: MODELL, bruk: data.usage }));
  return (data.choices?.[0]?.message?.content ?? "") as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return svar(405, { feil: "metode" });

  // verify_jwt slipper gjennom anonyme kall med den publiserbare nøkkelen –
  // derfor sjekkes rollen her.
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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return svar(400, { feil: "ugyldig" });
  }
  const { palass, rom } = body;
  if (typeof palass !== "string" || !UUID.test(palass) || typeof rom !== "number" || ![1, 2, 3, 4].includes(rom)) {
    return svar(400, { feil: "ugyldig" });
  }

  // Samme regel som RLS: abonnement, prøveperiode eller en gave fra en venn.
  const { data: tilgang } = await bruker.rpc("har_tilgang");
  if (tilgang !== true) return svar(403, { feil: "abonnement" });

  const admin = createClient(SUPABASE_URL, supabaseNokkel("SECRET"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: p } = await admin
    .from("palass")
    .select("kart, plassering, temaer(navn, fag(navn, trinn(navn)))")
    .eq("id", palass)
    .eq("bruker_id", brukerId)
    .maybeSingle();
  const rad = p as unknown as {
    kart: string;
    plassering: Plassert[];
    temaer: { navn: string; fag: { navn: string; trinn: { navn: string } } };
  } | null;
  if (!rad) return svar(404, { feil: "fant-ikke-palass" });

  const iRommet = rad.plassering.filter((x) => x.rom === rom);
  const [{ data: plasser }, { data: lagret }] = await Promise.all([
    admin.from("escape_plasser").select("plass, navn, gjenstand").eq("kart", rad.kart).eq("rom", rom),
    admin
      .from("scene_forslag")
      .select("nokkel, plass, forslag")
      .eq("kart", rad.kart)
      .eq("rom", rom)
      .in("nokkel", iRommet.map((x) => x.nokkel)),
  ]);

  const forslag: Record<string, string[]> = {};
  for (const x of iRommet) {
    const treff = (lagret ?? []).find((l) => l.nokkel === x.nokkel && l.plass === x.plass);
    if (treff) forslag[String(x.plass)] = treff.forslag;
  }

  const gjenstander = new Map((plasser ?? []).map((s) => [s.plass as number, s as { navn: string; gjenstand: string }]));
  const mangler: Sted[] = iRommet
    .filter((x) => !forslag[String(x.plass)] && gjenstander.has(x.plass))
    .map((x) => ({
      plass: x.plass,
      sted: gjenstander.get(x.plass)!.navn,
      gjenstand: gjenstander.get(x.plass)!.gjenstand,
      begrep: x.begrep,
      betydning: x.betydning,
    }));
  if (!mangler.length || !API_NOKKEL) return svar(200, { forslag });

  const { data: utfall, error: tellefeil } = await admin.rpc("ai_registrer_vurdering", {
    p_bruker_id: brukerId,
    p_dagsgrense: GRENSE_DAG,
    p_global_grense: GRENSE_TOTALT,
  });
  if (tellefeil) {
    console.error("ai_registrer_vurdering", tellefeil.message);
    return svar(200, { forslag });
  }
  // Over grensen: lagrede forslag og maler er godt nok – ingen feil for eleven.
  if (utfall !== "ok") return svar(200, { forslag, grense: utfall });

  try {
    const t = rad.temaer;
    const { system, bruker: melding } = lagScener(
      { trinn: t.fag.trinn.navn, fag: t.fag.navn, tema: t.navn, kart: rad.kart },
      mangler
    );
    const nye = lesScener(await spor(system, melding, brukerId), mangler);
    if (!nye.size) throw new Error("ingen gyldige scener fra modellen");

    const rader = mangler
      .filter((m) => nye.has(m.plass))
      .map((m) => ({
        nokkel: iRommet.find((x) => x.plass === m.plass)!.nokkel,
        kart: rad.kart,
        rom,
        plass: m.plass,
        forslag: nye.get(m.plass)!,
      }));
    const { error: lagrefeil } = await admin.from("scene_forslag").upsert(rader, { ignoreDuplicates: true });
    if (lagrefeil) console.error("scene_forslag", lagrefeil.message);
    for (const r of rader) forslag[String(r.plass)] = r.forslag;
    return svar(200, { forslag });
  } catch (e) {
    console.error("Scener feilet", e instanceof Error ? e.message : String(e));
    await admin.rpc("ai_angre_vurdering", { p_bruker_id: brukerId });
    return svar(200, { forslag, feil: "ai" });
  }
});
