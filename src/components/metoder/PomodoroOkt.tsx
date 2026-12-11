"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Book, Cards, ChevronLeft, ChevronRight, Pen, Quiz } from "@/components/icons";
import { Oppsett, startOkt, type Valg } from "@/components/metoder/Oppsett";
import { metode } from "@/lib/metoder";
import { adresse, bekreft, gaaFram, slippVakter, tilbakeTil, useStegside } from "@/lib/oktsteg";
import { reduserBevegelse } from "@/lib/feiring";
import * as lyd from "@/lib/lyd";
import { temaHref } from "@/lib/pensum";
import {
  OKTER_PER_RUNDE,
  RYTMER,
  avsluttPomodoro,
  avsluttSporsmal,
  endreOppsett,
  erPause,
  settLyd,
  startPomodoro,
  useDagslogg,
  usePomodoro,
  type Pomodoro,
  type RytmeId,
} from "@/lib/pomodoro";

// /metoder/pomodoro: velg fag, temaer og rytme, og start. Mens fokusøkta
// pågår, er dette «pulten» for økta: ingen klokke, bare temaene med snarveier
// til øvingene og et forslag til hva økta kan brukes til. Pausen tar over hele
// skjermen (Pomodorolag i rot-layouten), uansett hvilken side eleven er på.
// Steg i historikken (lib/oktsteg): fagvalg 0, temavalg 1, økta 2 og bytte av
// fag eller temaer 3 (?endre=1). Tilbake fra økta til temavalget stopper
// klokka, så det spør Pomodorolag om først.
export function PomodoroOkt() {
  const p = usePomodoro();
  const params = useSearchParams();
  const endrer = !!p && params.get("endre") === "1";
  useStegside(p ? (endrer ? 3 : 2) : params.get("fag") ? 1 : 0);
  if (p && endrer) return <Endre p={p} />;
  if (p) return <Fokus p={p} />;
  return <Start />;
}

// Bytt fag eller temaer midt i økta. Klokka går videre.
function Endre({ p }: { p: Pomodoro }) {
  const [fag, setFag] = useState<string | null>(p.oppsett.fagId);
  const valgt = fag === p.oppsett.fagId ? p.oppsett.temaer.map((t) => t.id.split(":")[1]) : [];
  const tilbake = () => {
    tilbakeTil(2, adresse({ endre: null }));
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={tilbake}
        className="group -ml-1 w-fit inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
      >
        <ChevronLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
        Tilbake til økta
      </button>
      <Oppsett
        styrt={{ fag, onFag: setFag, valgt }}
        passerFag={metode("pomodoro").passerFag}
        tittel="Hvilket fag vil du bytte til?"
        knapp={(n) => `Bytt til ${n} ${n === 1 ? "tema" : "temaer"}`}
        onStart={(v) => {
          endreOppsett({ fagId: v.fagId, fagNavn: v.fagNavn, temaer: v.temaer.map((t) => ({ id: `${v.fagId}:${t.slug}`, navn: t.navn })) });
          tilbake();
        }}
      />
    </div>
  );
}

function Start() {
  const params = useSearchParams();
  const [rytmeId, setRytmeId] = useState<RytmeId>("klassisk");
  const [medLyd, setMedLyd] = useState(true);
  const [varsel, setVarsel] = useState(true);
  const test = process.env.NODE_ENV !== "production" && params.get("pomodoro") === "test";

  async function start(v: Valg) {
    lyd.laasOppLyd();
    if (medLyd) lyd.start();
    if (varsel && "Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // ignorer
      }
    }
    startPomodoro(
      { fagId: v.fagId, fagNavn: v.fagNavn, temaer: v.temaer.map((t) => ({ id: `${v.fagId}:${t.slug}`, navn: t.navn })) },
      test ? "test" : rytmeId,
      medLyd
    );
    startOkt(v, {});
  }

  return (
    <Oppsett
          passerFag={metode("pomodoro").passerFag}
      tittel="Hvilket fag skal du øve på?"
      knapp={(n) => `Start fokus · ${n} ${n === 1 ? "tema" : "temaer"}`}
      onStart={start}
      ekstra={
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold">Rytme</span>
            <div role="radiogroup" aria-label="Rytme" className="grid grid-cols-3 gap-2">
              {RYTMER.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={r.id === rytmeId}
                  onClick={() => setRytmeId(r.id)}
                  className={`flex flex-col items-start gap-0.5 rounded-xl border-[1.5px] px-3 py-2.5 text-left transition-colors ${
                    r.id === rytmeId ? "border-primary bg-primary-tint" : "border-border hover:border-border-strong"
                  }`}
                >
                  <span className="text-sm font-semibold">{r.navn}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {r.fokus} + {r.pause} min
                  </span>
                </button>
              ))}
            </div>
            {test && <span className="text-xs font-semibold text-danger-ink">Testmodus: sekunder i stedet for minutter.</span>}
          </div>
          <div className="flex flex-col gap-1">
            <Bryter pa={medLyd} onEndre={setMedLyd} tittel="Lyd" tekst="Tikking de siste ti sekundene av pausen og en klokke når den er over." />
            <Bryter pa={varsel} onEndre={setVarsel} tittel="Varsel" tekst="Si fra når pausen starter og slutter, også når du er i en annen fane." />
          </div>
        </div>
      }
    />
  );
}

function Bryter({ pa, onEndre, tittel, tekst }: { pa: boolean; onEndre: (v: boolean) => void; tittel: string; tekst: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pa}
      onClick={() => onEndre(!pa)}
      className="flex items-start justify-between gap-4 rounded-xl py-2.5 text-left"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{tittel}</span>
        <span className="text-sm text-muted leading-snug">{tekst}</span>
      </span>
      <span className={`mt-0.5 shrink-0 w-10 h-6 rounded-full p-0.5 transition-colors ${pa ? "bg-primary" : "bg-border-strong"}`} aria-hidden="true">
        <span className={`block size-5 rounded-full bg-white shadow transition-transform ${pa ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}

function Fokus({ p }: { p: Pomodoro }) {
  const logg = useDagslogg();
  const rot = useRef<HTMLDivElement>(null);
  const iRunden = ((p.okt - 1) % OKTER_PER_RUNDE) + (erPause(p.fase) || p.fase === "klar" ? 1 : 0);

  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tl = gsap.timeline();
    tl.from(el.querySelectorAll(".ord"), { yPercent: 120, duration: 0.9, ease: "power4.out", stagger: 0.06 })
      .from(el.querySelectorAll("[data-inn]"), { y: 16, autoAlpha: 0, duration: 0.55, ease: "power3.out", stagger: 0.06 }, "-=0.55");
    return () => {
      tl.revert();
    };
  }, [p.okt]);

  const tittel = `Økt ${p.okt}. Fokus.`;

  return (
    <div ref={rot} className="flex flex-col gap-12">
      <section className="fs-natt -mx-5 sm:mx-0 sm:rounded-3xl bg-natt text-background px-6 sm:px-10 py-12 sm:py-16 flex flex-col gap-6 relative overflow-hidden">
        <span className="pomodoro-glod absolute -top-24 -right-16 size-72 rounded-full" aria-hidden="true" />
        <p data-inn className="flex items-center gap-2.5 text-sm font-medium text-background/65">
          <span className="pomodoro-prikk size-2 rounded-full bg-merke" aria-hidden="true" />
          Pomodoro · {p.oppsett.fagNavn}
        </p>
        <h1 className="font-display font-semibold text-6xl sm:text-8xl tracking-[-0.04em] leading-[0.95]">
          <span className="sr-only">{tittel}</span>
          <span aria-hidden="true">
            {tittel.split(" ").map((o, i) => (
              <span key={i}>
                <span className="ord-maske">
                  <span className="ord">{o}</span>
                </span>{" "}
              </span>
            ))}
          </span>
        </h1>
        <p data-inn className="text-lg sm:text-xl text-background/75 max-w-[40ch] leading-relaxed">
          Ingen klokke å se på. Legg bort mobilen og øv – Studer sier fra når det er pause.
        </p>
        <div data-inn className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-background/65">
          <span className="flex items-center gap-2">
            <span className="flex gap-1.5" aria-hidden="true">
              {Array.from({ length: OKTER_PER_RUNDE }, (_, i) => (
                <span key={i} className={`size-2 rounded-full ${i < iRunden ? "bg-merke" : i === iRunden ? "bg-background/60" : "bg-background/15"}`} />
              ))}
            </span>
            Økt {((p.okt - 1) % OKTER_PER_RUNDE) + 1} av {OKTER_PER_RUNDE} før lang pause
          </span>
          <span className="tabular-nums">
            I dag: {logg.okter} {logg.okter === 1 ? "økt" : "økter"} · {logg.minutter} min fokus
          </span>
        </div>
      </section>

      <section aria-labelledby="plan" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 id="plan" className="font-display text-3xl font-semibold tracking-[-0.02em]">
            Hva gjør du i økta?
          </h2>
          <p className="text-ink-soft max-w-[56ch]">
            Et godt opplegg: les sammendraget, blurt det du husker, og øv på det du glemte med flashcards eller quiz.
          </p>
        </div>
        <ul className="flex flex-col border-t border-border">
          {p.oppsett.temaer.map((t, i) => {
            const [fag, slug] = t.id.split(":");
            const metode = (m: string) => `/metoder/${m}?fag=${encodeURIComponent(fag)}&temaer=${encodeURIComponent(slug)}`;
            return (
              <li key={t.id} data-inn className="border-b border-border py-5 flex flex-col gap-3">
                <span className="flex items-baseline gap-3">
                  <span className="text-sm font-semibold text-faint tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-xl sm:text-2xl font-semibold leading-snug">{slug === "repetisjon" ? "Hele faget" : t.navn}</span>
                </span>
                <span className="flex flex-wrap gap-2 sm:pl-8">
                  <Snarvei href={temaHref("/sammendrag", t.id)} ikon={<Book size={16} />} tekst="Sammendrag" />
                  <Snarvei href={metode("blurting")} ikon={<Pen size={16} />} tekst="Blurting" />
                  <Snarvei href={temaHref("/flashcards", t.id)} ikon={<Cards size={16} />} tekst="Flashcards" />
                  <Snarvei href={temaHref("/quiz", t.id)} ikon={<Quiz size={16} />} tekst="Quiz" />
                  <Snarvei href={metode("feynman")} tekst="Feynman" />
                </span>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => {
            gaaFram(adresse({ endre: "1" }), 3);
            window.scrollTo({ top: 0 });
          }}
          className="self-start inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-border-strong px-4 py-3 text-sm font-semibold hover:border-foreground transition-colors"
        >
          Bytt fag eller temaer
          <ChevronRight size={14} className="text-faint" />
        </button>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            lyd.laasOppLyd();
            settLyd(!p.lyd);
          }}
          aria-pressed={p.lyd}
          className="inline-flex items-center rounded-xl border-[1.5px] border-border-strong px-4 py-3 text-sm font-semibold hover:border-foreground transition-colors"
        >
          Lyd: {p.lyd ? "på" : "av"}
        </button>
        <button
          type="button"
          onClick={() =>
            bekreft(avsluttSporsmal, () => {
              slippVakter();
              avsluttPomodoro();
              tilbakeTil(1, adresse({ endre: null }));
              window.scrollTo({ top: 0 });
            })
          }
          className="inline-flex items-center rounded-xl px-4 py-3 text-sm font-semibold text-muted hover:text-foreground hover:bg-sunken transition-colors"
        >
          Avslutt økta
        </button>
      </div>
    </div>
  );
}

function Snarvei({ href, ikon, tekst }: { href: string; ikon?: React.ReactNode; tekst: string }) {
  return (
    <Link
      href={href}
      className="group trykk inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-semibold hover:border-primary/50"
    >
      {ikon && <span className="text-primary">{ikon}</span>}
      {tekst}
      <ChevronRight size={14} className="text-faint transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
