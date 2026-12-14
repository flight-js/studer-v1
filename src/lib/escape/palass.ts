// Escape room mot serveren: funksjonene i
// supabase/migrations/20261214120000_escape_room.sql og serverfunksjonen
// «scener». Spillet (components/escape/Escape.tsx) får dem som et objekt, så
// det kan prøves med eksempeldata uten innlogging.

import { sjekkNyeMerker, varsleOmPoeng, type Toppplass } from "../konkurranse";
import { huskSvar } from "../minne";
import { supabase } from "../supabase";
import type { KartId } from "./kart";

// Én ting i palasset. nokkel: flashcards.minne for kort, «f:…» for formler.
export type Ting = {
  rom: number;
  plass: number;
  type: "kort" | "formel";
  nokkel: string;
  begrep: string;
  betydning: string;
};
export type Scene = { tekst: string; kilde: "ki" | "egen" };
// «rom-plass» → scenen eleven har valgt.
export type Scener = Record<string, Scene>;

export type Palassinfo = { id: string; fullfort: boolean; antall: number };
export type Start = {
  runde: string;
  palass: string;
  ny: boolean;
  fullfort: boolean;
  plassering: Ting[];
  scener: Scener;
  besteTid: number | null;
};
export type Forslag = { forslag: Record<string, string[]>; grense?: string; feil?: string };
export type Resultat = {
  poeng: number;
  bonus: number;
  feilfri: boolean;
  riktige: number;
  av: number;
  tidMs: number;
  teller: boolean;
  forrigeBeste: number | null;
};
export type Rute = { palass: string; kart: KartId; plassering: Ting[]; scener: Scener; steg: number };
export type Ruteresultat = { nyttSteg: number; neste: string | null };
export type PalassIDag = { palass: string; temaId: string; tema: string; fag: string; kart: string; antall: number };

export type EscapeApi = {
  hentPalass(temaId: string, kart: KartId): Promise<Palassinfo | null>;
  start(temaId: string, kart: KartId, medTid: boolean): Promise<Start>;
  forslag(palass: string, rom: number): Promise<Forslag>;
  velgScene(palass: string, rom: number, plass: number, scene: Scene): Promise<void>;
  svarDor(runde: string, rom: number, feil: number[]): Promise<void>;
  avslutt(runde: string): Promise<Resultat>;
  toppliste(temaId: string, kart: KartId): Promise<Toppplass[]>;
  hentRute(temaId: string, kart: KartId): Promise<Rute | null>;
  gattRuten(palass: string, svar: { ting: Ting; husket: boolean }[]): Promise<Ruteresultat>;
};

export const nokkel = (rom: number, plass: number) => `${rom}-${plass}`;

function lesScener(rader: { rom: number; plass: number; tekst: string; kilde: string }[]): Scener {
  return Object.fromEntries(
    rader.map((r) => [nokkel(r.rom, r.plass), { tekst: r.tekst, kilde: r.kilde === "egen" ? "egen" : "ki" } as Scene])
  );
}

const vent = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const supabaseApi: EscapeApi = {
  async hentPalass(temaId, kart) {
    const { data, error } = await supabase
      .from("palass")
      .select("id, fullfort, plassering")
      .eq("tema_id", temaId)
      .eq("kart", kart)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return { id: data.id, fullfort: !!data.fullfort, antall: (data.plassering as unknown[]).length };
  },

  async start(temaId, kart, medTid) {
    const { data, error } = await supabase.rpc("start_escape", { p_tema_id: temaId, p_kart: kart, p_med_tid: medTid });
    if (error) throw new Error(error.message);
    const d = data as {
      runde: string;
      palass: string;
      ny: boolean;
      fullfort: boolean;
      plassering: Ting[];
      scener: Scener;
      beste_tid: number | null;
    };
    return {
      runde: d.runde,
      palass: d.palass,
      ny: d.ny,
      fullfort: d.fullfort,
      plassering: d.plassering,
      scener: d.scener ?? {},
      besteTid: d.beste_tid,
    };
  },

  // Forslagene er en hjelp, ikke nødvendige: feil gir tomme forslag, og
  // spillet bruker en mal (se malScene).
  async forslag(palass, rom) {
    const { data, error } = await supabase.functions.invoke("scener", { body: { palass, rom } });
    if (error || !data) return { forslag: {}, feil: "nett" };
    return data as Forslag;
  },

  async velgScene(palass, rom, plass, scene) {
    const { error } = await supabase.rpc("velg_scene", {
      p_palass: palass,
      p_rom: rom,
      p_plass: plass,
      p_tekst: scene.tekst,
      p_kilde: scene.kilde,
    });
    if (error) throw new Error(error.message);
  },

  // Serveren godtar ikke en dør raskere enn et halvt sekund per sted. Er eleven
  // så rask, venter vi litt og prøver igjen.
  async svarDor(runde, rom, feil) {
    for (let forsok = 0; ; forsok++) {
      const { error } = await supabase.rpc("svar_dor", { p_runde: runde, p_rom: rom, p_feil: feil });
      if (!error) return;
      if (error.message.includes("For raskt") && forsok < 4) {
        await vent(800);
        continue;
      }
      throw new Error(error.message);
    }
  },

  async avslutt(runde) {
    const { data, error } = await supabase.rpc("avslutt_escape", { p_runde: runde, p_skriv: null });
    if (error) throw new Error(error.message);
    const r = data?.[0];
    if (!r) throw new Error("Fikk ikke avsluttet runden.");
    if (r.poeng + r.bonus > 0) {
      // Premium-bonusen regnes av rundepoengene, ikke av bonusen for feilfri flukt.
      varsleOmPoeng(r.poeng + r.bonus, r.poeng);
    }
    void sjekkNyeMerker();
    return {
      poeng: r.poeng,
      bonus: r.bonus,
      feilfri: r.feilfri,
      riktige: r.riktige,
      av: r.av,
      tidMs: r.tid_ms,
      teller: r.teller,
      forrigeBeste: r.forrige_beste,
    };
  },

  async toppliste(temaId, kart) {
    const { data, error } = await supabase.rpc("escape_toppliste", { p_tema_id: temaId, p_kart: kart, p_antall: 10 });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      plass: r.plass,
      navn: r.navn,
      skole: r.skole,
      tidMs: r.tid_ms,
      erMeg: r.er_meg,
      antall: r.antall,
      merker: r.merker ?? [],
    }));
  },

  async hentRute(temaId, kart) {
    const { data, error } = await supabase
      .from("palass")
      .select("id, kart, plassering, steg, fullfort")
      .eq("tema_id", temaId)
      .eq("kart", kart)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data || !data.fullfort) return null;
    const scener = await supabase.from("palass_scener").select("rom, plass, tekst, kilde").eq("palass_id", data.id);
    if (scener.error) throw new Error(scener.error.message);
    return {
      palass: data.id,
      kart: data.kart as KartId,
      plassering: data.plassering as unknown as Ting[],
      scener: lesScener(scener.data ?? []),
      steg: data.steg,
    };
  },

  // Kortene lagres i repetisjonen som i flashcardene (husk_svar). Formlene har
  // ikke noe kort, så de teller bare for palasset.
  async gattRuten(palass, svar) {
    huskSvar(svar.filter((s) => s.ting.type === "kort").map((s) => ({ type: "kort", nokkel: s.ting.nokkel, kan: s.husket })));
    const { data, error } = await supabase.rpc("gatt_ruten", {
      p_palass: palass,
      p_husket: svar.filter((s) => s.husket).length,
      p_av: svar.length,
    });
    if (error) throw new Error(error.message);
    const r = data?.[0];
    return { nyttSteg: r?.nytt_steg ?? 0, neste: r?.neste ?? null };
  },
};

// Palassene eleven skal gå gjennom i dag (startsiden). Feil gir en tom liste –
// resten av «I dag» skal vises uansett.
export async function hentPalassIDag(): Promise<PalassIDag[]> {
  const { data, error } = await supabase.rpc("palass_i_dag");
  if (error) return [];
  return (data ?? []).map((r) => ({
    palass: r.palass_id,
    temaId: r.tema_id,
    tema: r.tema,
    fag: r.fag,
    kart: r.kart,
    antall: r.antall,
  }));
}

// Når KI-forslagene ikke kommer (nett, grense eller feil): en enkel scene som
// fortsatt knytter begrepet til stedet. Høyst 160 tegn, som velg_scene krever.
export function malScene(t: Ting, hvor: string): string {
  const stor = hvor.charAt(0).toUpperCase() + hvor.slice(1);
  const lang = `${stor} står det «${t.begrep}» med store, glødende bokstaver – ${t.betydning}`;
  if (lang.length <= 160) return lang;
  const kort = `${stor} står det «${t.begrep}» med store, glødende bokstaver.`;
  return kort.length <= 160 ? kort : `«${t.begrep}» ${hvor}.`.slice(0, 160);
}
