// Retter studiemetodene Blurting og Feynman (siden /metoder). Bare Premium.
//
// Blurting: eleven har lest sammendraget av et tema og skrevet ned alt hen
//   husker. Funksjonen henter sammendraget selv, deler det i punkter (se
//   punkter.ts) og lar språkmodellen merke hvert punkt som husket, delvis,
//   glemt eller feil. Svaret er hele sammendraget med en status per punkt, så
//   eleven kan se det hen glemte i gult.
// Feynman: eleven forklarer et begrep fra flashcardene så en 12-åring skjønner
//   det. Modellen svarer som en 12-åring, finner fagord og feil, og sier hvor
//   godt forklaringen ble forstått.
//
// Hver retting teller som én vurdering i samme dagskvote som miniprøven
// (ai_registrer_vurdering). Elevens tekst lagres ikke.
//
// Hemmeligheter og innstillinger (i tillegg til AI_API_KEY og AI_BASE_URL fra «chat»):
//   AI_MODELL_METODE         standard AI_MODELL_VURDERING, AI_MODELL, ellers gpt-6-luna
//   AI_RESONNERING_METODE    standard low (none | low | medium | high) – bare OpenAI
//   AI_GRENSE_VURDERING      vurderinger per dag per elev, standard 150
//   AI_GRENSE_VURDERING_TOTALT  vurderinger per dag for hele appen, standard 30000

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { delOpp } from "./punkter.ts";
import {
  BLURTING_FORMAT,
  FEYNMAN_FORMAT,
  type Kontekst,
  lagBlurting,
  lagFeynman,
  lesBlurting,
  lesFeynman,
  MAKS_BLURT,
  MAKS_FORKLARING,
} from "./prompt.ts";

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
const MODELL = env("AI_MODELL_METODE", env("AI_MODELL_VURDERING", env("AI_MODELL", "gpt-6-luna")));
const RESONNERING = env("AI_RESONNERING_METODE", "low");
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

// Temaet: sammendrag, flashcards (bare for Feynman) og hvor det hører hjemme.
type Tema = { kontekst: Kontekst; sammendrag: string; kort?: { begrep: string; forklaring: string } };

const EGNE = "egne:";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function hentTema(admin: SupabaseClient, temaId: string, brukerId: string, begrep: string | null): Promise<Tema | null> {
  if (temaId.startsWith(EGNE)) {
    const id = temaId.slice(EGNE.length);
    if (!UUID.test(id)) return null;
    const { data } = await admin
      .from("egne_temaer")
      .select("navn, fag, innhold")
      .eq("id", id)
      .eq("bruker_id", brukerId)
      .eq("status", "klar")
      .maybeSingle();
    type Innhold = { sammendrag?: string; flashcards?: { begrep: string; forklaring: string }[] };
    const eget = data as { navn: string; fag: string | null; innhold: Innhold | null } | null;
    if (!eget?.innhold?.sammendrag) return null;
    const kort = begrep ? eget.innhold.flashcards?.find((f) => f.begrep === begrep) : undefined;
    if (begrep && !kort) return null;
    return {
      kontekst: { trinn: "elevens eget nivå", fag: eget.fag || "Egne notater", tema: eget.navn },
      sammendrag: eget.innhold.sammendrag,
      kort,
    };
  }

  const [{ data: tema }, { data: innhold }, kortSvar] = await Promise.all([
    admin.from("temaer").select("navn, publisert, fag(navn, trinn(navn))").eq("id", temaId).maybeSingle(),
    admin.from("tema_innhold").select("sammendrag").eq("tema_id", temaId).maybeSingle(),
    begrep
      ? admin.from("flashcards").select("begrep, forklaring").eq("tema_id", temaId).eq("begrep", begrep).limit(1)
      : Promise.resolve({ data: null }),
  ]);
  const t = tema as unknown as { navn: string; publisert: boolean; fag: { navn: string; trinn: { navn: string } } } | null;
  const sammendrag = (innhold as { sammendrag: string } | null)?.sammendrag;
  if (!t?.publisert || !sammendrag) return null;
  const kort = (kortSvar.data as { begrep: string; forklaring: string }[] | null)?.[0];
  if (begrep && !kort) return null;
  return { kontekst: { trinn: t.fag.trinn.navn, fag: t.fag.navn, tema: t.navn }, sammendrag, kort };
}

async function spor(system: string, bruker: string, format: unknown, brukerId: string, tokens: number) {
  const foresporsel: Record<string, unknown> = {
    model: MODELL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: bruker },
    ],
  };
  if (ER_OPENAI) {
    foresporsel.max_completion_tokens = tokens;
    foresporsel.response_format = format;
    foresporsel.store = false;
    foresporsel.safety_identifier = await sha256(brukerId);
    if (RESONNERING) foresporsel.reasoning_effort = RESONNERING;
  } else {
    foresporsel.max_tokens = tokens;
  }
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_NOKKEL}`, "Content-Type": "application/json" },
    body: JSON.stringify(foresporsel),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`AI-tjenesten svarte ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  // Bare tokenbruk logges – aldri temaet eller elevens tekst.
  if (data.usage) console.log(JSON.stringify({ modell: MODELL, bruk: data.usage }));
  return (data.choices?.[0]?.message?.content ?? "") as string;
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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return svar(400, { feil: "ugyldig" });
  }
  const { metode, temaId, tekst, begrep, runde, sporsmal } = body;
  const erBlurting = metode === "blurting";
  const erFeynman = metode === "feynman";
  if (
    (!erBlurting && !erFeynman) ||
    typeof temaId !== "string" || temaId.length > 200 ||
    typeof tekst !== "string" || tekst.length > (erBlurting ? MAKS_BLURT : MAKS_FORKLARING) * 2 ||
    (erFeynman && (typeof begrep !== "string" || !begrep || begrep.length > 300)) ||
    (sporsmal != null && (typeof sporsmal !== "string" || sporsmal.length > 600))
  ) {
    return svar(400, { feil: "ugyldig" });
  }
  const ren = tekst.trim();
  if (ren.length < 10) return svar(400, { feil: "for-kort" });

  // Samme regel som RLS: abonnement, prøveperiode eller en gave fra en venn.
  const { data: tilgang } = await bruker.rpc("har_tilgang");
  if (tilgang !== true) return svar(403, { feil: "abonnement" });

  const admin = createClient(SUPABASE_URL, supabaseNokkel("SECRET"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const tema = await hentTema(admin, temaId, brukerId, erFeynman ? (begrep as string) : null);
  if (!tema) return svar(404, { feil: "fant-ikke-tema" });

  const { data: utfall, error: tellefeil } = await admin.rpc("ai_registrer_vurdering", {
    p_bruker_id: brukerId,
    p_dagsgrense: GRENSE_DAG,
    p_global_grense: GRENSE_TOTALT,
  });
  if (tellefeil) {
    console.error("ai_registrer_vurdering", tellefeil.message);
    return svar(500, { feil: "server" });
  }
  if (utfall !== "ok") return svar(429, { feil: "grense", grunn: utfall });

  try {
    if (erBlurting) {
      const deler = delOpp(tema.sammendrag);
      const { system, bruker: melding } = lagBlurting(tema.kontekst, deler, ren);
      const resultat = lesBlurting(await spor(system, melding, BLURTING_FORMAT, brukerId, 6000), deler, ren);
      if (!resultat) throw new Error("ugyldig blurting-svar fra modellen");
      return svar(200, resultat);
    }
    const r = typeof runde === "number" && runde >= 1 && runde <= 9 ? Math.floor(runde) : 1;
    const { system, bruker: melding } = lagFeynman(tema.kontekst, tema.kort!, tema.sammendrag, ren, r, (sporsmal as string) ?? "");
    const resultat = lesFeynman(await spor(system, melding, FEYNMAN_FORMAT, brukerId, 3000), ren);
    if (!resultat) throw new Error("ugyldig feynman-svar fra modellen");
    // Fasiten vises når eleven er ferdig med begrepet.
    return svar(200, { ...resultat, fasit: tema.kort!.forklaring });
  } catch (e) {
    console.error("Studiemetode feilet", e instanceof Error ? e.message : String(e));
    await admin.rpc("ai_angre_vurdering", { p_bruker_id: brukerId });
    return svar(502, { feil: "ai" });
  }
});
