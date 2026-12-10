"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dot } from "@/components/Dot";
import { Ekstramerke } from "@/components/Ekstramerke";
import { Feiringsmerke, feiringFor } from "@/components/Feiringsmerke";
import { ArrowRight, Check, Close, Pen, Repeat, Timer } from "@/components/icons";
import { Bildesvar } from "@/components/ovinger/Bildesvar";
import { Ovingstopp } from "@/components/Ovingsramme";
import { Rapporter } from "@/components/Rapporter";
import { Tall } from "@/components/Tall";
import { Laster } from "@/components/Tilstand";
import { Tips } from "@/components/Tips";
import {
  antallOppgaver,
  bankenHarNok,
  hentNyMiniprove,
  kanLageNy,
  MAKS_SVAR,
  minutterFor,
  NIVAER,
  nivaFor,
  poengTekst,
  settSammen,
  tilgjengeligeNivaer,
  vurderingsfeiltekst,
  vurderSvar,
  type NyProve,
  type Vurdering,
} from "@/lib/miniprove";
import { huskSvar } from "@/lib/minne";
import { lagreResultat, temaHref, type ProveSporsmal, type Skriveoppgave, type Vanskelighet } from "@/lib/pensum";
import { TIPS } from "@/lib/tips";
import { voksMedInnhold } from "@/lib/voksefelt";

const LETTERS = ["A", "B", "C", "D"];

type Fase = "start" | "pagar" | "levert";

// Rettingen av ett svar. svar og bilder er det som ble sendt – endrer eleven
// svaret etterpå, sendes det til retting på nytt.
type Retting = { svar: string; bilder: string[] } & (
  | { status: "venter" }
  | { status: "ferdig"; resultat: Vurdering }
  | { status: "feil"; melding: string }
);

const sammeSvar = (r: Retting | undefined, svar: string, bilder: string[]) =>
  !!r && r.svar === svar && r.bilder.length === bilder.length && r.bilder.every((b, i) => b === bilder[i]);

// Nivået eleven valgte sist, så det er valgt neste gang også.
const NIVA_NOKKEL = "studer:miniprove-niva";
function husketNiva(tilgjengelige: Vanskelighet[]): Vanskelighet {
  try {
    const n = localStorage.getItem(NIVA_NOKKEL) as Vanskelighet | null;
    if (n && tilgjengelige.includes(n)) return n;
  } catch {}
  return "enkel";
}

// Etter et nytt bilde venter rettingen litt, så flere bilder av samme svar
// sendes samlet.
const BILDEPAUSE_MS = 4000;

export function Miniprove({
  temaId,
  tilbake,
  raske,
  skriv,
  minutter,
  temaNavn,
  fagNavn,
  meny,
  lagre = true,
}: {
  temaId: string;
  tilbake: string;
  raske: ProveSporsmal[];
  skriv: Skriveoppgave[];
  minutter: number;
  temaNavn: string;
  fagNavn: string;
  // Temavalget i repetisjonstemaet, bare før prøven starter. lagre: false når
  // bare noen temaer er valgt – da regnes ikke prøven med i fremdriften.
  meny?: React.ReactNode;
  lagre?: boolean;
}) {
  const [fase, setFase] = useState<Fase>("start");
  const [utvalg, setUtvalg] = useState<ReturnType<typeof settSammen> | null>(null);
  const [valg, setValg] = useState<Record<string, number>>({});
  const [tekster, setTekster] = useState<Record<string, string>>({});
  const [bilder, setBilder] = useState<Record<string, string[]>>({});
  const [rettinger, setRettinger] = useState<Record<string, Retting>>({});
  const [slutt, setSlutt] = useState(0);
  const [igjen, setIgjen] = useState(minutter * 60);
  const [tidenUte, setTidenUte] = useState(false);
  const [bekreft, setBekreft] = useState(false);
  // Rettingene og svarene leses også i tilbakekall og tidtakere, der state kan være utdatert.
  const rettingerRef = useRef<Record<string, Retting>>({});
  const teksterRef = useRef<Record<string, string>>({});
  const bilderRef = useRef<Record<string, string[]>>({});
  const bildepause = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const forsok = useRef(0);
  const lagretForsok = useRef(0);

  // Ny prøve hver gang: KI lager nye skriveoppgaver per nivå (se
  // hentNyMiniprove). aktivProve er prøven som tas nå (null: oppgavebanken).
  // Har eleven valgt bare noen temaer i repetisjonen (lagre: false), brukes
  // oppgavebanken – KI-prøven dekker hele faget.
  const kanNy = kanLageNy(temaId) && lagre;
  const [nye, setNye] = useState<Partial<Record<Vanskelighet, NyProve>>>({});
  const [aktivProve, setAktivProve] = useState<string | null>(null);
  const aktivProveRef = useRef<string | null>(null);
  const sporringer = useRef<Partial<Record<Vanskelighet, number>>>({});
  const nyAv = Object.values(nye).some((p) => p?.status === "av");

  // Nivåene eleven kan velge. Bare ett nivå: ingen nivåvalg (som før).
  const nivaer = useMemo(() => tilgjengeligeNivaer(temaId, skriv, kanNy && !nyAv), [temaId, skriv, kanNy, nyAv]);
  const [valgtNiva, setNiva] = useState<Vanskelighet>(() => husketNiva(tilgjengeligeNivaer(temaId, skriv, kanNy)));
  const niva: Vanskelighet = nivaer.includes(valgtNiva) ? valgtNiva : "enkel";
  const velgNiva = (n: Vanskelighet) => {
    setNiva(n);
    try {
      localStorage.setItem(NIVA_NOKKEL, n);
    } catch {}
  };

  const ny = nye[niva];
  const nyKlar = ny?.status === "klar" ? ny : null;
  const bankNok = bankenHarNok(temaId, skriv, niva);
  const kanStarte = bankNok || !!nyKlar;

  const settNy = useCallback((n: Vanskelighet, p: NyProve) => setNye((f) => ({ ...f, [n]: p })), []);
  const hentNy = useCallback(
    (n: Vanskelighet, levert?: string) => hentNyMiniprove(temaId, n, levert).then((p) => settNy(n, p)),
    [temaId, settNy]
  );

  // Spør etter prøven for nivået når eleven ser startsiden (én gang per nivå –
  // til svaret kommer, regnes den som «henter»).
  const forespurt = useRef(new Set<Vanskelighet>());
  useEffect(() => {
    if (!kanNy || nyAv || fase !== "start" || forespurt.current.has(niva)) return;
    forespurt.current.add(niva);
    hentNy(niva);
  }, [kanNy, nyAv, fase, niva, hentNy]);

  // Mens KI-en lager prøven, spørres det igjen med jevne mellomrom (ikke mens
  // eleven tar en prøve). Etter rundt 3 minutter gis det opp.
  useEffect(() => {
    if (ny?.status !== "lager") {
      sporringer.current[niva] = 0;
      return;
    }
    if (fase === "pagar") return;
    const ganger = (sporringer.current[niva] ?? 0) + 1;
    sporringer.current[niva] = ganger;
    const t = setTimeout(() => (ganger > 40 ? settNy(niva, { status: "feil" }) : hentNy(niva)), ganger < 8 ? 3000 : 5000);
    return () => clearTimeout(t);
  }, [ny, fase, niva, settNy, hentNy]);

  const antall = antallOppgaver(temaId, niva);
  const antallSkriv = nyKlar
    ? nyKlar.skriv.length
    : bankNok
      ? Math.min(antall.skriv, skriv.filter((s) => nivaFor(s) === niva).length)
      : antall.skriv;
  const antallRaske = Math.min(raske.length, antall.raske + antall.skriv - antallSkriv);
  const minutterNiva = minutterFor(minutter, niva);
  const nivaNavn = NIVAER.find((n) => n.id === niva)?.navn ?? "";

  const settRetting = useCallback((nokkel: string, r: Retting) => {
    rettingerRef.current = { ...rettingerRef.current, [nokkel]: r };
    setRettinger(rettingerRef.current);
  }, []);

  // Sender et svar til retting, med mindre akkurat det svaret er rettet eller
  // er under retting allerede.
  const rett = useCallback(
    (nokkel: string, svar: string, svarbilder: string[]) => {
      clearTimeout(bildepause.current[nokkel]);
      const na = rettingerRef.current[nokkel];
      if (na && sammeSvar(na, svar, svarbilder) && na.status !== "feil") return;
      settRetting(nokkel, { svar, bilder: svarbilder, status: "venter" });
      const gjeldende = () => sammeSvar(rettingerRef.current[nokkel], svar, svarbilder);
      vurderSvar(temaId, nokkel, svar, svarbilder, aktivProveRef.current ?? undefined).then(
        (resultat) => {
          if (gjeldende()) settRetting(nokkel, { svar, bilder: svarbilder, status: "ferdig", resultat });
        },
        (e) => {
          if (gjeldende()) settRetting(nokkel, { svar, bilder: svarbilder, status: "feil", melding: vurderingsfeiltekst(e) });
        }
      );
    },
    [temaId, settRetting]
  );

  const settTekst = (nokkel: string, tekst: string) => {
    teksterRef.current = { ...teksterRef.current, [nokkel]: tekst };
    setTekster(teksterRef.current);
  };

  // Nye eller fjernede bilder: rettes i bakgrunnen når eleven har latt bildene
  // være en liten stund, så resultatet er klart ved levering.
  const settBilder = (nokkel: string, nye: string[]) => {
    bilderRef.current = { ...bilderRef.current, [nokkel]: nye };
    setBilder(bilderRef.current);
    clearTimeout(bildepause.current[nokkel]);
    bildepause.current[nokkel] = setTimeout(() => {
      const tekst = (teksterRef.current[nokkel] ?? "").trim();
      const naa = bilderRef.current[nokkel] ?? [];
      if (tekst || naa.length) rett(nokkel, tekst, naa);
    }, BILDEPAUSE_MS);
  };

  useEffect(() => {
    const pauser = bildepause.current;
    return () => Object.values(pauser).forEach(clearTimeout);
  }, []);

  const lever = useCallback(() => {
    if (!utvalg) return;
    setBekreft(false);
    setFase("levert");
    window.scrollTo({ top: 0 });
    // Svar som ikke er rettet ennå (eller er endret siden), sendes nå. Tomme svar
    // rettes også – da får eleven se fasiten.
    for (const s of utvalg.skriv) rett(s.nokkel, (tekster[s.nokkel] ?? "").trim(), bilder[s.nokkel] ?? []);
    // De raske spørsmålene eleven svarte på, kommer tilbake i repetisjonen.
    huskSvar(
      utvalg.raske
        .filter((q) => valg[q.nokkel] !== undefined)
        .map((q) => ({ type: "sporsmal" as const, nokkel: q.minne, kan: valg[q.nokkel] === q.riktig }))
    );
    // En prøve KI laget, er gjort når eleven har svart på noe – da lages neste.
    // En tom prøve får eleven igjen neste gang.
    const harSvart =
      utvalg.raske.some((q) => valg[q.nokkel] !== undefined) ||
      utvalg.skriv.some((s) => (tekster[s.nokkel] ?? "").trim() || bilder[s.nokkel]?.length);
    const levertProve = aktivProveRef.current;
    if (levertProve && harSvart) {
      settNy(niva, { status: "henter" });
      hentNy(niva, levertProve);
    }
  }, [utvalg, tekster, bilder, valg, rett, niva, settNy, hentNy]);

  function start() {
    if (!kanStarte) return;
    forsok.current += 1;
    rettingerRef.current = {};
    teksterRef.current = {};
    bilderRef.current = {};
    Object.values(bildepause.current).forEach(clearTimeout);
    setRettinger({});
    // Er en ny prøve klar, brukes den (med raske spørsmål fra banken). Ellers
    // settes prøven sammen av oppgavebanken, som før.
    aktivProveRef.current = nyKlar?.id ?? null;
    setAktivProve(aktivProveRef.current);
    setUtvalg(
      nyKlar
        ? { raske: settSammen(raske, [], { raske: antall.raske, skriv: 0 }, niva).raske, skriv: nyKlar.skriv }
        : settSammen(raske, skriv, antall, niva)
    );
    setValg({});
    setTekster({});
    setBilder({});
    setSlutt(Date.now() + minutterNiva * 60_000);
    setIgjen(minutterNiva * 60);
    setTidenUte(false);
    setFase("pagar");
    window.scrollTo({ top: 0 });
  }

  // Nedtelling. Når tiden er ute, leveres prøven automatisk.
  useEffect(() => {
    if (fase !== "pagar") return;
    const tikk = setInterval(() => {
      const s = Math.max(0, Math.round((slutt - Date.now()) / 1000));
      setIgjen(s);
      if (s === 0) {
        setTidenUte(true);
        lever();
      }
    }, 250);
    return () => clearInterval(tikk);
  }, [fase, slutt, lever]);

  const skrivRettinger = utvalg?.skriv.map((s) => rettinger[s.nokkel]) ?? [];
  const retter = fase === "levert" && skrivRettinger.some((r) => !r || r.status === "venter");
  const feilet = skrivRettinger.filter((r) => r?.status === "feil");
  const total = (utvalg?.raske.length ?? 0) + (utvalg?.skriv.length ?? 0);
  const besvart =
    (utvalg?.raske.filter((q) => valg[q.nokkel] !== undefined).length ?? 0) +
    (utvalg?.skriv.filter((s) => tekster[s.nokkel]?.trim() || bilder[s.nokkel]?.length).length ?? 0);
  const poeng =
    (utvalg?.raske.filter((q) => valg[q.nokkel] === q.riktig).length ?? 0) +
    skrivRettinger.reduce((sum, r) => sum + (r?.status === "ferdig" ? r.resultat.poeng : 0), 0);

  // Resultatet lagres når alt er rettet – ikke hvis noe feilet, for da ville
  // eleven fått for lav score.
  useEffect(() => {
    if (fase !== "levert" || retter || feilet.length || lagretForsok.current === forsok.current) return;
    lagretForsok.current = forsok.current;
    if (lagre) lagreResultat(temaId, "miniprove", poeng, total);
  }, [fase, retter, feilet.length, poeng, total, temaId, lagre]);

  const klokke = `${Math.floor(igjen / 60)}:${String(igjen % 60).padStart(2, "0")}`;
  const antallRettet = skrivRettinger.filter((r) => r && r.status !== "venter").length;

  return (
    <>
      <Ovingstopp
        tilbake={tilbake}
        avsluttTekst="Avslutt miniprøven"
        hoyre={
          fase === "pagar" ? (
            <span className={`inline-flex items-center gap-1.5 ${igjen <= 60 ? "text-danger-ink" : ""}`}>
              <Timer size={16} />
              {klokke}
            </span>
          ) : undefined
        }
        meny={fase === "start" ? meny : undefined}
      >
        {fase === "pagar" && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-sunken rounded-full overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-primary rounded-full origin-left transition-transform duration-300 ease-out-soft"
                style={{ transform: `scaleX(${total ? besvart / total : 0})` }}
              />
            </div>
            <span className="text-xs text-muted tabular-nums whitespace-nowrap">
              {besvart} av {total} besvart
            </span>
          </div>
        )}
      </Ovingstopp>

      {fase === "start" && (
        <main id="innhold" className="flex-1 flex flex-col items-center justify-center px-5 py-16">
          <div className="w-full max-w-lg flex flex-col items-center text-center gap-6 rise">
            <span className="w-14 h-14 rounded-2xl bg-primary-tint text-primary flex items-center justify-center">
              {antallSkriv ? <Pen size={26} /> : <Timer size={26} />}
            </span>
            <p className="text-sm font-medium text-muted">
              {fagNavn}
              <Dot />
              {temaNavn}
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-[-0.025em]">Miniprøve</h1>
            {nivaer.length > 1 && <Nivavalg valgt={niva} tilgjengelige={nivaer} onVelg={velgNiva} />}
            {antallSkriv ? (
              <p className="text-lg text-ink-soft max-w-[40ch]">
                {antallRaske > 0 ? `${antallRaske} raske spørsmål og ${antallSkriv} skriveoppgaver` : `${antallSkriv} skriveoppgaver`}{" "}
                på {minutterNiva} minutter. Skriv svaret, eller ta bilde av det du har regnet for hånd. KI retter: helt
                riktig gir 1 poeng, delvis riktig ½, og du får tilbakemelding og fasit når du leverer.
              </p>
            ) : (
              <p className="text-lg text-ink-soft max-w-[38ch]">
                {antallRaske} spørsmål på {minutterNiva} minutter, både flervalg og sant/usant. Du ser svarene og
                forklaringene når du leverer.
              </p>
            )}
            {kanNy && !nyAv && (
              <NyStatus ny={ny} bankNok={bankNok} onProvIgjen={() => (settNy(niva, { status: "henter" }), hentNy(niva))} />
            )}
            <button
              onClick={start}
              disabled={!kanStarte}
              className="trykk trykk-blaa group mt-2 inline-flex items-center gap-2 bg-primary text-white px-6 py-4 rounded-xl text-base font-semibold hover:bg-primary-dark disabled:opacity-60 disabled:pointer-events-none"
            >
              {kanStarte || ny?.status === "grense" || ny?.status === "feil" ? "Start prøven" : "Lager prøven …"}
              <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
            {antallSkriv > 0 && (
              <p className="text-xs text-faint max-w-[44ch]">
                Svarene og bildene sendes til en KI-tjeneste for retting og lagres ikke. Ikke ta med navn, ansikter
                eller andre personlige opplysninger.
              </p>
            )}
            {/* Under knappen, så det ikke dekker den på mobil. */}
            <Tips tips={TIPS.miniprove} />
          </div>
        </main>
      )}

      {fase === "pagar" && utvalg && (
        <main id="innhold" className="flex-1 px-5 sm:px-8 py-10 sm:py-14">
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-12">
            {utvalg.raske.length > 0 && (
              <Del tittel="Raske spørsmål" tekst="Velg ett svar. Riktig gir 1 poeng.">
                {utvalg.raske.map((q, i) => (
                  <li key={q.nokkel} className="bg-surface border border-border rounded-3xl p-5 sm:p-7 flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-muted">
                        <span>
                          {i + 1}
                          <Dot />
                          {q.type === "sant-usant" ? "Sant eller usant?" : "Velg ett svar"}
                        </span>
                        {!q.kjerne && <Ekstramerke />}
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-semibold leading-snug tracking-[-0.01em]">
                        {q.tekst}
                      </h2>
                    </div>
                    <div
                      role="radiogroup"
                      aria-label={`Svar på spørsmål ${i + 1}`}
                      className={q.type === "sant-usant" ? "grid grid-cols-2 gap-2.5" : "flex flex-col gap-2"}
                    >
                      {q.alternativer.map((alt, j) => {
                        const valgt = valg[q.nokkel] === j;
                        return (
                          <button
                            key={j}
                            role="radio"
                            aria-checked={valgt}
                            onClick={() => setValg((v) => ({ ...v, [q.nokkel]: j }))}
                            className={`group flex items-center gap-3.5 text-left rounded-xl px-3.5 py-3 border-[1.5px] transition-[border-color,background-color] duration-200 ${
                              valgt ? "bg-primary-tint border-primary" : "bg-background border-border hover:border-border-strong"
                            }`}
                          >
                            {q.type === "flervalg" && (
                              <span
                                className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold transition-colors duration-200 ${
                                  valgt ? "bg-primary text-white" : "bg-sunken text-muted"
                                }`}
                              >
                                {LETTERS[j]}
                              </span>
                            )}
                            <span className={`flex-1 text-[15px] ${q.type === "sant-usant" ? "text-center font-semibold" : ""}`}>
                              {alt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </Del>
            )}

            {utvalg.skriv.length > 0 && (
              <Del
                tittel="Skriveoppgaver"
                tekst={
                  niva === "enkel"
                    ? "Svar med egne ord, gjerne 1–4 setninger. Regnet for hånd? Ta bilde av svaret. Helt riktig gir 1 poeng, delvis riktig ½."
                    : "Vis hvordan du tenker, og begrunn svaret. Skriv her, eller ta bilde av det du har skrevet for hånd. Helt riktig gir 1 poeng, delvis riktig ½."
                }
              >
                {utvalg.skriv.map((s, i) => {
                  const nr = utvalg.raske.length + i + 1;
                  return (
                    <li key={s.nokkel} className="bg-surface border border-border rounded-3xl p-5 sm:p-7 flex flex-col gap-4">
                      <div className="flex flex-col gap-2">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-muted">
                          <span>
                            {nr}
                            <Dot />
                            Skriv svaret
                          </span>
                          {!s.kjerne && <Ekstramerke />}
                        </span>
                        {/* Deloppgaver (a, b, c) står på hver sin linje. */}
                        <h2
                          id={`oppgave-${s.nokkel}`}
                          className={`font-display font-semibold leading-snug tracking-[-0.01em] whitespace-pre-line ${
                            niva === "enkel" ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                          }`}
                        >
                          {s.tekst}
                        </h2>
                      </div>
                      <textarea
                        aria-labelledby={`oppgave-${s.nokkel}`}
                        value={tekster[s.nokkel] ?? ""}
                        maxLength={MAKS_SVAR}
                        rows={niva === "enkel" ? 3 : 5}
                        ref={voksMedInnhold}
                        onChange={(e) => {
                          settTekst(s.nokkel, e.target.value);
                          voksMedInnhold(e.target);
                        }}
                        // Rettes i bakgrunnen når eleven går videre, så resultatet er klart ved levering.
                        onBlur={(e) => {
                          const svar = e.target.value.trim();
                          const svarbilder = bilder[s.nokkel] ?? [];
                          if (svar || svarbilder.length) rett(s.nokkel, svar, svarbilder);
                        }}
                        placeholder={bilder[s.nokkel]?.length ? "Vil du forklare noe mer? Skriv det her" : "Skriv svaret ditt her"}
                        className={`w-full ${niva === "enkel" ? "min-h-28" : "min-h-36"} resize-y field-sizing-content bg-background border-[1.5px] border-border rounded-xl px-4 py-3 text-base leading-relaxed placeholder:text-faint focus:border-primary transition-colors`}
                      />
                      <Bildesvar
                        nr={nr}
                        bilder={bilder[s.nokkel] ?? []}
                        onEndre={(nye) => settBilder(s.nokkel, nye)}
                        uleselig={(() => {
                          const r = rettinger[s.nokkel];
                          return (
                            r?.status === "ferdig" &&
                            !!r.resultat.uleselig &&
                            sammeSvar(r, (tekster[s.nokkel] ?? "").trim(), bilder[s.nokkel] ?? [])
                          );
                        })()}
                      />
                    </li>
                  );
                })}
              </Del>
            )}

            <div className="flex flex-col items-end gap-3">
              {bekreft ? (
                <div
                  role="alertdialog"
                  aria-label="Lever prøven"
                  className="w-full bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 rise"
                >
                  <p className="flex-1 text-ink-soft">
                    Du har {total - besvart} {total - besvart === 1 ? "ubesvart oppgave" : "ubesvarte oppgaver"}. Vil du
                    levere likevel?
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setBekreft(false)}
                      className="px-4 py-3 rounded-xl text-sm font-semibold border-[1.5px] border-border-strong hover:border-foreground transition-colors"
                    >
                      Fortsett
                    </button>
                    <button
                      onClick={lever}
                      autoFocus
                      className="px-4 py-3 rounded-xl text-sm font-semibold bg-foreground text-background active:scale-[0.98] transition-transform"
                    >
                      Lever
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => (besvart < total ? setBekreft(true) : lever())}
                  className="trykk trykk-blekk group inline-flex items-center gap-2 bg-foreground text-background px-6 py-4 rounded-xl text-base font-semibold"
                >
                  Lever prøven
                  <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </div>
        </main>
      )}

      {fase === "levert" && utvalg && retter && (
        <Laster tekst={`Retter skriveoppgavene (${antallRettet} av ${utvalg.skriv.length})`} />
      )}

      {fase === "levert" && utvalg && !retter && (
        <main id="innhold" className="flex-1 px-5 sm:px-8 py-10 sm:py-16">
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-10">
            <div className="flex flex-col items-center text-center gap-5 rise">
              {feiringFor(poeng / total) && <Feiringsmerke type={feiringFor(poeng / total)!} />}
              <p className="text-sm font-medium text-muted">
                Miniprøve levert
                {nivaer.length > 1 && (
                  <>
                    <Dot />
                    {nivaNavn}
                  </>
                )}
                {tidenUte ? " – tiden var ute" : ""}
              </p>
              <div className="font-display text-7xl sm:text-8xl font-semibold tracking-[-0.03em] tabular-nums">
                <Tall verdi={poeng} varighet={Math.min(300 + poeng * 80, 1100)} format={(n) => poengTekst(Math.round(n * 2) / 2)} />
                <span className="text-faint">/{total}</span>
              </div>
              <p className="text-lg text-ink-soft max-w-[36ch]">
                {poeng === total
                  ? "Full pott. Du kan dette temaet."
                  : poeng >= total * 0.7
                    ? "Sterkt. Se over det du bommet på under."
                    : poeng >= total * 0.4
                      ? "Et godt stykke på vei. Les tilbakemeldingene og prøv igjen."
                      : "Start med sammendraget og flashcardsene, og ta prøven igjen etterpå."}
              </p>
              {feilet.length > 0 && (
                <div role="alert" className="w-full flex flex-col sm:flex-row sm:items-center gap-3 bg-danger-tint rounded-2xl px-5 py-4 text-left">
                  <p className="flex-1 text-sm font-medium text-danger-ink">
                    {feilet.length === 1 ? "Én skriveoppgave" : `${feilet.length} skriveoppgaver`} ble ikke rettet, så
                    resultatet er ikke lagret ennå. {feilet[0]?.status === "feil" ? feilet[0].melding : ""}
                  </p>
                  <button
                    onClick={() =>
                      utvalg.skriv.forEach((s) => {
                        const r = rettinger[s.nokkel];
                        if (r?.status === "feil") rett(s.nokkel, r.svar, r.bilder);
                      })
                    }
                    className="shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold bg-foreground text-background active:scale-[0.98] transition-transform"
                  >
                    Prøv å rette igjen
                  </button>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 mt-1">
                <button
                  onClick={start}
                  disabled={!kanStarte}
                  className="trykk inline-flex items-center gap-2 border-[1.5px] border-border-strong bg-surface px-5 py-3.5 rounded-xl text-sm font-semibold hover:border-foreground disabled:opacity-60 disabled:pointer-events-none"
                >
                  <Repeat size={16} />
                  {kanStarte || ny?.status === "grense" || ny?.status === "feil" ? "Ta prøven igjen" : "Lager ny prøve …"}
                </button>
                {nivaer.length > 1 && (
                  <button
                    onClick={() => {
                      setFase("start");
                      window.scrollTo({ top: 0 });
                    }}
                    className="trykk inline-flex items-center gap-2 border-[1.5px] border-border-strong bg-surface px-5 py-3.5 rounded-xl text-sm font-semibold hover:border-foreground"
                  >
                    Bytt nivå
                  </button>
                )}
                <Link
                  href={poeng === total ? tilbake : temaHref("/sammendrag", temaId)}
                  className="trykk trykk-blaa inline-flex items-center gap-2 bg-primary text-white px-5 py-3.5 rounded-xl text-sm font-semibold hover:bg-primary-dark"
                >
                  {poeng === total ? "Tilbake til temaet" : "Les sammendraget"}
                  <ArrowRight size={16} />
                </Link>
              </div>
              {kanNy && !nyAv && (
                <NyStatus
                  ny={ny}
                  bankNok={bankNok}
                  neste
                  onProvIgjen={() => (settNy(niva, { status: "henter" }), hentNy(niva))}
                />
              )}
            </div>

            <section aria-labelledby="gjennomgang" className="flex flex-col gap-4">
              <h2 id="gjennomgang" className="font-body text-sm font-medium text-muted">
                Gjennomgang
              </h2>
              <ol className="flex flex-col gap-3">
                {utvalg.raske.map((q, i) => {
                  const svar = valg[q.nokkel];
                  const riktig = svar === q.riktig;
                  return (
                    <li key={q.nokkel} className="bg-surface border border-border rounded-2xl p-5 flex gap-4">
                      <Merke vurdering={riktig ? "riktig" : "feil"} />
                      <div className="flex-1 flex flex-col gap-2">
                        <p className="font-semibold leading-snug">
                          {i + 1}. {q.tekst}
                        </p>
                        <p className="text-sm">
                          {!riktig && (
                            <span className="text-danger-ink">
                              Ditt svar: {svar === undefined ? "ikke besvart" : q.alternativer[svar]}
                              <Dot />
                            </span>
                          )}
                          <span className="text-success-ink font-semibold">Riktig: {q.alternativer[q.riktig]}</span>
                        </p>
                        <p className="text-sm text-ink-soft leading-relaxed">{q.forklaring}</p>
                        <Rapporter temaId={temaId} type="sporsmal" nokkel={q.nokkel} plassering="venstre" />
                      </div>
                    </li>
                  );
                })}
                {utvalg.skriv.map((s, i) => {
                  const r = rettinger[s.nokkel];
                  const ferdig = r?.status === "ferdig" ? r.resultat : null;
                  return (
                    <li key={s.nokkel} className="bg-surface border border-border rounded-2xl p-5 flex gap-4">
                      <Merke vurdering={ferdig?.vurdering ?? null} />
                      <div className="flex-1 min-w-0 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-semibold leading-snug whitespace-pre-line">
                            {utvalg.raske.length + i + 1}. {s.tekst}
                          </p>
                          {ferdig && (
                            <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">
                              {poengTekst(ferdig.poeng)} p
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-medium text-muted">Ditt svar</span>
                          {(r?.svar || !r?.bilder.length) && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words bg-sunken rounded-xl px-3.5 py-2.5">
                              {r?.svar || <span className="text-faint">Ikke besvart</span>}
                            </p>
                          )}
                          {!!r?.bilder.length && (
                            <div className="flex flex-wrap gap-2">
                              {r.bilder.map((url, j) => (
                                // eslint-disable-next-line @next/next/no-img-element -- data-URL fra elevens kamera
                                <img
                                  key={j}
                                  src={url}
                                  alt={`Bilde ${j + 1} av svaret ditt`}
                                  className="max-h-72 max-w-full rounded-xl border border-border bg-sunken object-contain"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        {ferdig ? (
                          <>
                            {ferdig.tilbakemelding && (
                              <p className="text-sm text-ink-soft leading-relaxed">{ferdig.tilbakemelding}</p>
                            )}
                            <p className="text-sm leading-relaxed whitespace-pre-line">
                              <span className="font-semibold text-success-ink">Fasit: </span>
                              {ferdig.fasit}
                            </p>
                          </>
                        ) : (
                          r?.status === "feil" && <p className="text-sm text-danger-ink">{r.melding}</p>
                        )}
                        <Rapporter
                          temaId={temaId}
                          type="skriv"
                          nokkel={aktivProve ? `g:${aktivProve}:${s.nokkel}` : s.nokkel}
                          plassering="venstre"
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </main>
      )}
    </>
  );
}

// Hvordan det går med den nye prøven KI lager for nivået. neste: på
// resultatsiden, der den gjelder neste gang eleven tar prøven.
function NyStatus({
  ny,
  bankNok,
  neste = false,
  onProvIgjen,
}: {
  ny?: NyProve;
  bankNok: boolean;
  neste?: boolean;
  onProvIgjen: () => void;
}) {
  const linje = "text-sm text-muted max-w-[44ch] inline-flex items-center justify-center gap-2 text-balance";
  const prikk = <span aria-hidden="true" className="shrink-0 w-2 h-2 rounded-full bg-primary animate-pulse" />;
  switch (ny?.status ?? "henter") {
    case "lager":
      return (
        <p role="status" className={linje}>
          {prikk}
          {neste
            ? "Lager en ny prøve til deg …"
            : bankNok
              ? "Lager nye oppgaver til deg … Starter du nå, får du oppgaver fra oppgavebanken."
              : "Lager nye oppgaver til deg …"}
        </p>
      );
    case "henter":
      return bankNok ? null : (
        <p role="status" className={linje}>
          {prikk}
          Henter prøven …
        </p>
      );
    case "klar":
      return (
        <p role="status" className={`${linje} text-success-ink`}>
          <Check size={16} />
          {neste ? "Neste prøve har nye oppgaver" : "Nye oppgaver, laget til deg"}
        </p>
      );
    case "grense":
      return (
        <p className={linje}>
          {bankNok
            ? "Du har fått mange nye prøver i dag, så oppgavene hentes fra oppgavebanken."
            : "Du har fått mange nye prøver i dag. Prøv dette nivået igjen i morgen, eller velg et annet nivå."}
        </p>
      );
    case "feil":
      return bankNok ? null : (
        <p className={linje}>
          Fikk ikke laget prøven akkurat nå.
          <button onClick={onProvIgjen} className="font-semibold text-foreground underline underline-offset-2">
            Prøv igjen
          </button>
        </p>
      );
    default:
      return null;
  }
}

// Enkel, middels eller vanskelig. Nivåer uten oppgaver nok vises ikke.
function Nivavalg({
  valgt,
  tilgjengelige,
  onVelg,
}: {
  valgt: Vanskelighet;
  tilgjengelige: Vanskelighet[];
  onVelg: (n: Vanskelighet) => void;
}) {
  const nivaer = NIVAER.filter((n) => tilgjengelige.includes(n.id));
  return (
    <div
      role="radiogroup"
      aria-label="Velg nivå"
      className={`w-full grid gap-2.5 ${nivaer.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
    >
      {nivaer.map((n) => {
        const aktiv = n.id === valgt;
        return (
          <button
            key={n.id}
            type="button"
            role="radio"
            aria-checked={aktiv}
            onClick={() => onVelg(n.id)}
            className={`trykk group flex sm:flex-col items-center sm:items-start gap-x-3 gap-y-1 text-left rounded-2xl px-4 py-3.5 border-[1.5px] transition-[border-color,background-color] duration-200 ${
              aktiv ? "bg-primary-tint border-primary" : "bg-surface border-border hover:border-border-strong"
            }`}
          >
            <span className="flex-1 sm:flex-none flex items-baseline justify-between sm:justify-start gap-2 w-full">
              <span className="font-semibold">{n.navn}</span>
              <span className={`text-xs font-semibold tabular-nums ${aktiv ? "text-primary" : "text-muted"}`}>
                Mål: {n.karakter}
              </span>
            </span>
            <span className="hidden sm:block text-xs text-muted leading-snug">{n.tekst}</span>
          </button>
        );
      })}
    </div>
  );
}

function Del({ tittel, tekst, children }: { tittel: string; tekst: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.015em]">{tittel}</h2>
        <p className="text-sm text-muted">{tekst}</p>
      </div>
      <ol className="flex flex-col gap-5">{children}</ol>
    </section>
  );
}

// Riktig, delvis (½), feil – eller ikke rettet.
function Merke({ vurdering }: { vurdering: Vurdering["vurdering"] | null }) {
  const stil =
    vurdering === "riktig"
      ? "bg-success text-white"
      : vurdering === "delvis"
        ? "bg-primary text-white"
        : vurdering === "feil"
          ? "bg-danger text-white"
          : "bg-sunken text-muted";
  const navn = { riktig: "Riktig", delvis: "Delvis riktig", feil: "Feil" }[vurdering ?? "feil"];
  return (
    <span
      className={`shrink-0 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${stil}`}
      aria-label={vurdering ? navn : "Ikke rettet"}
    >
      {vurdering === "riktig" ? (
        <Check size={15} />
      ) : vurdering === "delvis" ? (
        "½"
      ) : vurdering === "feil" ? (
        <Close size={15} />
      ) : (
        "?"
      )}
    </span>
  );
}
