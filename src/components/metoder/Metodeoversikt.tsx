"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight } from "@/components/icons";
import { PremiumLenke, PremiumMerke, PremiumTilbud } from "@/components/Las";
import { MetodeIntro } from "@/components/metoder/MetodeIntro";
import { useTilgang } from "@/lib/auth";
import { reduserBevegelse } from "@/lib/feiring";
import {
  METODER,
  klarIgjen,
  metode,
  nar,
  useBlurtresultater,
  useFeynmanresultater,
  type MetodeId,
} from "@/lib/metoder";
import { useDagslogg, usePomodoro } from "@/lib/pomodoro";

// /metoder: de tre studiemetodene. Uten Premium ser eleven hva metodene er og
// hvordan de virker (introen), men starter dem ikke.
export function Metodeoversikt() {
  const { laster, innlogget, premium, kanProve } = useTilgang();
  const [intro, setIntro] = useState<MetodeId | null>(null);
  const rot = useRef<HTMLDivElement>(null);
  const p = usePomodoro();
  const logg = useDagslogg();
  const blurt = useBlurtresultater();
  const feynman = useFeynmanresultater();
  const laast = !laster && !premium;

  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tl = gsap.timeline();
    tl.from(el.querySelectorAll("[data-tittel] .ord"), { yPercent: 120, duration: 0.95, ease: "power4.out", stagger: 0.07 })
      .from(el.querySelectorAll("[data-inn]"), { y: 16, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.07 }, "-=0.6")
      .from(
        el.querySelectorAll("[data-metode]"),
        { clipPath: "inset(0 0 100% 0)", y: 24, duration: 0.8, ease: "power4.out", stagger: 0.1 },
        "-=0.45"
      );
    return () => {
      tl.revert();
    };
  }, []);

  // Temaer det er på tide å blurte igjen, eldste først.
  const klare = Object.entries(blurt)
    .filter(([, r]) => klarIgjen(r) && r.navn)
    .sort(([, a], [, b]) => a.dato.localeCompare(b.dato))
    .slice(0, 4);
  const forklart = Object.values(feynman).filter((r) => r.riktig && r.forstod >= 4).length;
  const blurtet = Object.keys(blurt).length;

  const status = (id: MetodeId): string | null => {
    if (!premium) return null;
    if (id === "pomodoro") {
      if (p) return p.fase === "fokus" ? `Pågår · økt ${p.okt}` : "Pause nå";
      return logg.okter ? `I dag: ${logg.okter} ${logg.okter === 1 ? "økt" : "økter"} · ${logg.minutter} min` : null;
    }
    if (id === "blurting") return blurtet ? `${blurtet} ${blurtet === 1 ? "tema" : "temaer"} blurtet` : null;
    return forklart ? `${forklart} ${forklart === 1 ? "begrep" : "begreper"} forklart` : null;
  };

  return (
    <div ref={rot} className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-12 sm:pt-20 pb-20 flex flex-col gap-14 sm:gap-20">
      <header className="flex flex-col gap-5 max-w-3xl">
        <p data-inn className="flex items-center gap-2.5 text-sm font-medium text-muted">
          Studiemetoder
          {laast && <PremiumMerke />}
        </p>
        <h1 data-tittel className="font-display text-5xl sm:text-7xl font-semibold tracking-[-0.035em] leading-[0.98]">
          <span className="sr-only">Tre måter å få stoffet til å sitte</span>
          <span aria-hidden="true">
            {"Tre måter å få stoffet til å sitte".split(" ").map((o, i) => (
              <span key={i}>
                <span className="ord-maske">
                  <span className="ord">{o}</span>
                </span>{" "}
              </span>
            ))}
          </span>
        </h1>
        <p data-inn className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[52ch]">
          Velg en metode, et fag og temaene du skal øve på. Studer setter opp økta, og KI retter det du skriver.
        </p>
      </header>

      <ol className="flex flex-col border-t border-border-strong">
        {METODER.map((m, i) => {
          const s = status(m.id);
          return (
            <li key={m.id} data-metode className="border-b border-border">
              <div className="grid sm:grid-cols-[4rem_1fr_auto] gap-x-6 gap-y-4 py-8 sm:py-10 sm:items-center">
                <span className="font-display text-xl font-semibold text-faint tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-2.5 min-w-0">
                  <h2 className="font-display text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-none">{m.navn}</h2>
                  <p className="text-[17px] text-ink-soft leading-snug max-w-[48ch]">{m.kort}</p>
                  {s && (
                    <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                      {m.id === "pomodoro" && p && <span className="pomodoro-prikk size-2 rounded-full bg-primary" aria-hidden="true" />}
                      {s}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 sm:flex-col sm:items-stretch">
                  <Link
                    href={`/metoder/${m.id}`}
                    className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 text-sm font-semibold hover:bg-primary-dark"
                  >
                    {m.id === "pomodoro" && p ? "Til økta" : laast ? `Se ${m.navn}` : `Start ${m.navn.toLowerCase()}`}
                    <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIntro(m.id)}
                    className="inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-ink-soft hover:text-foreground hover:bg-sunken transition-colors"
                  >
                    Slik virker det
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {premium && klare.length > 0 && (
        <section aria-labelledby="klare" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="klare" className="font-display text-3xl font-semibold tracking-[-0.02em]">
              Klar for en ny runde
            </h2>
            <p className="text-ink-soft">Det har gått noen dager. Blurt dem igjen før du glemmer dem.</p>
          </div>
          <ul className="border-t border-border">
            {klare.map(([id, r]) => {
              const [fag, slug] = id.split(":");
              return (
                <li key={id} className="border-b border-border">
                  <Link
                    href={`/metoder/blurting?fag=${encodeURIComponent(fag)}&temaer=${encodeURIComponent(slug)}`}
                    className="group flex items-center justify-between gap-4 py-4 rounded-lg"
                  >
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-semibold">{r.navn}</span>
                      <span className="text-sm text-muted">
                        Sist {r.sist} % · {nar(r.dato)}
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {laast && innlogget && (
        <PremiumTilbud
          tittel="Studiemetodene er med i Premium"
          tekst="Pomodoro med pauseskjerm, Blurting og Feynman med KI som retter det du skriver – i alle fag og temaer."
          til="/metoder"
        />
      )}
      {!laster && !innlogget && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <span className="flex flex-col gap-1">
            <span className="font-semibold">Studiemetodene er med i Premium</span>
            <span className="text-sm text-muted">Lag en konto for å komme i gang.</span>
          </span>
          <Link
            href="/registrer?neste=%2Fmetoder"
            className="trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 text-sm font-semibold hover:bg-primary-dark"
          >
            Lag konto
          </Link>
        </div>
      )}

      {intro && (
        <MetodeIntro
          metode={metode(intro)}
          medValg={false}
          onLukk={() => setIntro(null)}
          handling={(lukk) =>
            premium ? (
              <Link
                href={`/metoder/${intro}`}
                onClick={lukk}
                className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark"
              >
                Start {metode(intro).navn.toLowerCase()}
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            ) : innlogget ? (
              <PremiumLenke til="/metoder" kanProve={kanProve} />
            ) : (
              <Link
                href="/registrer?neste=%2Fmetoder"
                className="trykk trykk-blaa inline-flex items-center justify-center rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark"
              >
                Lag konto
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
