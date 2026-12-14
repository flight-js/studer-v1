// Escape room mot serveren: funksjonene i
// supabase/migrations/20261214180000_escape_svar.sql. (Scenene – velg_scene og
// palass_scener – brukes ikke lenger, og serverfunksjonen «scener» er slettet:
// eleven husker stedet, ikke en setning.) Spillet (components/escape/Escape.tsx) får dem som et objekt, så
// det kan prøves med eksempeldata uten innlogging.

import { sjekkNyeMerker, varsleOmPoeng, type Toppplass } from "../konkurranse";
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

export type Palassinfo = { id: string; fullfort: boolean; antall: number };
export type Start = {
  runde: string;
  palass: string;
  ny: boolean;
  fullfort: boolean;
  plassering: Ting[];
  besteTid: number | null;
};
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
export type Rute = { palass: string; kart: KartId; plassering: Ting[]; steg: number; forfaller?: string | null };
export type Ruteresultat = { nyttSteg: number; neste: string | null };
export type PalassIDag = { palass: string; temaId: string; tema: string; fag: string; kart: string; antall: number };

export type EscapeApi = {
  hentPalass(temaId: string, kart: KartId): Promise<Palassinfo | null>;
  start(temaId: string, kart: KartId, medTid: boolean): Promise<Start>;
  // Bare en lokal demo kan mangle kvittering.
  svarDor(runde: string, rom: number, nr: number, forsok: number, valg: string): Promise<{ riktig: boolean; tidMs: number } | void>;
  avslutt(runde: string): Promise<Resultat>;
  toppliste(temaId: string, kart: KartId): Promise<Toppplass[]>;
  hentRute(temaId: string, kart: KartId): Promise<Rute | null>;
  gattRuten(palass: string, svar: { ting: Ting; husket: boolean }[], forfaller?: string | null): Promise<Ruteresultat>;
};

export const nokkel = (rom: number, plass: number) => `${rom}-${plass}`;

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
      beste_tid: number | null;
    };
    return {
      runde: d.runde,
      palass: d.palass,
      ny: d.ny,
      fullfort: d.fullfort,
      plassering: d.plassering,
      besteTid: d.beste_tid,
    };
  },

  // Serveren godtar ikke en dør raskere enn et halvt sekund per sted. Er eleven
  // så rask, venter vi litt og prøver igjen.
  async svarDor(runde, rom, nr, forsok, valg) {
    for (let i = 0; ; i++) {
      const { data, error } = await supabase.rpc("svar_escape", {
        p_runde: runde, p_rom: rom, p_nr: nr, p_forsok: forsok, p_valg: valg,
      });
      if (!error) {
        const svar = data?.[0];
        if (!svar) throw new Error("Mangler svar fra serveren.");
        return { riktig: svar.riktig, tidMs: svar.tid_ms };
      }
      if (error.message.includes("For raskt") && i < 4) {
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
      .select("id, kart, plassering, steg, fullfort, forfaller")
      .eq("tema_id", temaId)
      .eq("kart", kart)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data || !data.fullfort) return null;
    return {
      palass: data.id,
      kart: data.kart as KartId,
      plassering: data.plassering as unknown as Ting[],
      steg: data.steg,
      forfaller: data.forfaller,
    };
  },

  async gattRuten(palass, svar, forfaller) {
    const { data, error } = await supabase.rpc("lagre_palassrute", {
      p_palass: palass, p_svar: svar.map((s) => s.husket), p_forfaller: forfaller ?? null,
    });
    if (error) throw new Error(error.message);
    const r = data?.[0];
    if (!r) throw new Error("Fikk ikke lagret ruten.");
    return { nyttSteg: r.nytt_steg, neste: r.neste };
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
