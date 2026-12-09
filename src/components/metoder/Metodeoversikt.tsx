"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, Check, ChevronRight, Lock } from "@/components/icons";
import { PremiumLenke, PremiumMerke, PremiumTilbud } from "@/components/Las";
import { MetodeDemo, MetodeIntro } from "@/components/metoder/MetodeIntro";
import { Tall } from "@/components/Tall";
import { useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { reduserBevegelse } from "@/lib/feiring";
import {
  FAGTYPER,
  METODER,
  klarIgjen,
  metode,
  nar,
  useBlurtresultater,
  useFeynmanresultater,
  type MetodeId,
} from "@/lib/metoder";
import { useDagslogg, usePomodoro } from "@/lib/pomodoro";

// Hver metode har sin egen glød (rgb-tall, så den kan blandes med gjennomsiktighet):
// tomat for Pomodoro, merkepenn for Blurting og blått for Feynman.
const AKSENT: Record<MetodeId, string> = {
  pomodoro: "255 116 94",
  blurting: "246 224 94",
  feynman: "128 150 255",
};

const TITTEL = "Tre måter å få stoffet til å sitte".split(" ");

// /metoder: de tre studiemetodene som store, lysende kort med en levende demo.
// Eleven kan velge fagtype, så løftes de to metodene som passer best fram.
// Uten Premium går «Start» rett til prissiden.
export function Metodeoversikt() {
  const { laster, innlogget, premium, kanProve } = useTilgang();
  const [intro, setIntro] = useState<MetodeId | null>(null);
  const [fagtype, setFagtype] = useState<string | null>(null);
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
      .from(el.querySelector("[data-merke]"), { scaleX: 0, duration: 0.7, ease: "power3.inOut" }, "-=0.35")
      .from(el.querySelectorAll("[data-inn]"), { y: 16, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.07 }, "-=0.7")
      .from(
        el.querySelectorAll("[data-kort]"),
        { y: 70, autoAlpha: 0, scale: 0.94, duration: 0.9, ease: "back.out(1.3)", stagger: 0.12 },
        "-=0.5"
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
  const harFremgang = premium && (logg.okter > 0 || blurtet > 0 || forklart > 0);

  const valgtType = FAGTYPER.find((f) => f.id === fagtype) ?? null;

  const status = (id: MetodeId): string | null => {
    if (!premium) return null;
    if (id === "pomodoro") return p ? (p.fase === "fokus" ? `Pågår · økt ${p.okt}` : "Pause nå") : null;
    if (id === "blurting") return blurtet ? `${blurtet} ${blurtet === 1 ? "tema" : "temaer"} blurtet` : null;
    return forklart ? `${forklart} ${forklart === 1 ? "begrep" : "begreper"} forklart` : null;
  };

  // Kortet vipper litt etter pekeren, og et lys følger den.
  const folg = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const k = e.currentTarget;
    const r = k.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    k.style.setProperty("--mx", `${x * 100}%`);
    k.style.setProperty("--my", `${y * 100}%`);
    k.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
    k.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
  };
  const slipp = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--rx", "0deg");
  };

  return (
    <div ref={rot} className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-20 pb-20 flex flex-col gap-12 sm:gap-16">
      <header className="flex flex-col gap-5 max-w-3xl">
        <p data-inn className="flex items-center gap-2.5 text-sm font-medium text-muted">
          Studiemetoder
          {laast && <PremiumMerke />}
        </p>
        <h1 data-tittel className="font-display text-5xl sm:text-7xl font-semibold tracking-[-0.035em] leading-[0.98]">
          <span className="sr-only">{TITTEL.join(" ")}</span>
          <span aria-hidden="true">
            {TITTEL.map((o, i) =>
              i === TITTEL.length - 1 ? (
                <span key={i} className="relative inline-block isolate">
                  <span
                    data-merke
                    className="absolute -inset-x-[0.06em] bottom-[0.06em] h-[0.42em] -z-10 rounded-[0.12em] bg-merke origin-left -rotate-1"
                  />
                  <span className="ord-maske">
                    <span className="ord tittel-merket">{o}</span>
                  </span>
                </span>
              ) : (
                <span key={i}>
                  <span className="ord-maske">
                    <span className="ord">{o}</span>
                  </span>{" "}
                </span>
              )
            )}
          </span>
        </h1>
        <p data-inn className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[52ch]">
          Velg en metode, et fag og temaene du skal øve på. Studer setter opp økta, og KI retter det du skriver.
        </p>
      </header>

      {harFremgang && (
        <dl data-inn className="grid grid-cols-3 gap-3 sm:gap-4 max-w-3xl">
          {(
            [
              ["pomodoro", "Økter i dag", logg.okter],
              ["blurting", "Temaer blurtet", blurtet],
              ["feynman", "Begreper forklart", forklart],
            ] as const
          ).map(([id, navn, verdi]) => (
            <div
              key={id}
              className="relative overflow-hidden rounded-2xl border border-border bg-surface px-4 py-4 sm:px-5 sm:py-5"
              style={{ "--aksent": AKSENT[id] } as CSSProperties}
            >
              <span aria-hidden="true" className="absolute -right-6 -top-6 size-20 rounded-full bg-[rgb(var(--aksent)/0.35)] blur-2xl" />
              <dt className="relative text-xs sm:text-sm font-medium text-muted">{navn}</dt>
              <dd className="relative font-display text-4xl sm:text-5xl font-semibold tabular-nums tracking-[-0.03em] leading-none mt-2">
                <Tall verdi={verdi} varighet={1100} forsinkelse={600} />
              </dd>
            </div>
          ))}
        </dl>
      )}

      <section data-inn aria-labelledby="fagtype" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="fagtype" className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
            Hva skal du øve på?
          </h2>
          <p className="text-ink-soft">Velg fagtype, så ser du hvilke metoder som passer best.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FAGTYPER.map((f) => {
            const valgt = fagtype === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={valgt}
                onClick={() => setFagtype(valgt ? null : f.id)}
                className={`trykk rounded-full border px-4 py-2.5 text-sm font-semibold ${
                  valgt
                    ? "trykk-blekk bg-foreground text-background border-foreground"
                    : "bg-surface text-foreground border-border hover:border-border-strong"
                }`}
              >
                {f.navn}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="text-sm text-muted min-h-5">
          {valgtType ? `${valgtType.eksempler}. De to metodene som passer best, lyser opp.` : ""}
        </p>
      </section>

      <ol className="grid lg:grid-cols-3 gap-5 -mt-6 sm:-mt-8">
        {METODER.map((m, i) => {
          const s = status(m.id);
          const best = valgtType?.beste.find((b) => b.id === m.id) ?? null;
          const dempet = !!valgtType && !best;
          const startHref =
            laast && innlogget ? abonnementHref(`/metoder/${m.id}`) : `/metoder/${m.id}`;
          return (
            <li key={m.id} data-kort className="[perspective:1100px]">
              <div
                className="metodekort relative h-full flex flex-col rounded-[28px] overflow-hidden fs-natt bg-natt text-background border border-natt-linje"
                style={{ "--aksent": AKSENT[m.id] } as CSSProperties}
                data-best={best ? "" : undefined}
                data-dempet={dempet ? "" : undefined}
                onPointerMove={folg}
                onPointerLeave={slipp}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-28 h-80 bg-[radial-gradient(closest-side,rgb(var(--aksent)/0.3),transparent)]"
                />
                <span aria-hidden="true" className="kort-lys pointer-events-none absolute inset-0" />
                {best && <span key={fagtype} aria-hidden="true" className="best-ring pointer-events-none absolute inset-0 rounded-[28px]" />}

                <div className="relative flex items-center justify-between gap-3 px-6 pt-6 min-h-12">
                  <span className="font-display text-sm font-semibold tabular-nums text-background/50">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {best ? (
                    <span
                      key={fagtype}
                      className="stempel-pop inline-flex items-center gap-1.5 rounded-full bg-[rgb(var(--aksent))] text-natt px-3 py-1.5 text-xs font-bold"
                    >
                      <Check size={12} />
                      Passer best
                    </span>
                  ) : s ? (
                    <span className="inline-flex items-center gap-2 rounded-full bg-background/10 px-3 py-1.5 text-xs font-semibold text-background/85">
                      {m.id === "pomodoro" && p && (
                        <span className="pomodoro-prikk size-2 rounded-full bg-[rgb(var(--aksent))]" aria-hidden="true" />
                      )}
                      {s}
                    </span>
                  ) : null}
                </div>

                <div className="relative px-6 min-h-60 grid content-center">
                  <MetodeDemo metode={m.id} />
                </div>

                <div className="relative mt-auto flex flex-col gap-3 px-6 pb-6">
                  <h2 className="font-display text-5xl font-semibold tracking-[-0.035em] leading-none">{m.navn}</h2>
                  <p className="text-[16px] text-background/75 leading-snug">{m.kort}</p>
                  <p className="text-sm leading-snug text-background/65">
                    <span className="font-semibold text-[rgb(var(--aksent))]">{best ? "Derfor: " : "Passer best til: "}</span>
                    {best ? best.hvorfor : m.passer}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Link
                      href={startHref}
                      className="glans group trykk kant-aksent flex-1 whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl bg-[rgb(var(--aksent))] text-natt px-5 py-3.5 text-sm font-bold"
                    >
                      {m.id === "pomodoro" && p ? "Til økta" : `Start ${m.navn.toLowerCase()}`}
                      {laast && innlogget ? (
                        <Lock size={14} />
                      ) : (
                        <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setIntro(m.id)}
                      className="rounded-xl px-4 py-3.5 text-sm font-semibold text-background/75 hover:text-background hover:bg-background/10 transition-colors"
                    >
                      Slik virker det
                    </button>
                  </div>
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
              <PremiumLenke til={`/metoder/${intro}`} kanProve={kanProve} />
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
