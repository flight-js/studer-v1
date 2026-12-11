"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTilgang } from "@/lib/auth";
import { gnister, konfetti, reduserBevegelse } from "@/lib/feiring";
import * as lyd from "@/lib/lyd";
import {
  OKTER_PER_RUNDE,
  avsluttPomodoro,
  avsluttSporsmal,
  erOvingsside,
  erPause,
  mmss,
  nesteOkt,
  rytme,
  settLyd,
  steg,
  usePomodoro,
  type Overgang,
  type Pomodoro,
} from "@/lib/pomodoro";
import { useOktvakt } from "@/lib/oktsteg";

// Pomodoro-klokka sett fra resten av appen (ligger i rot-layouten):
// - Fokus: en liten knapp nede i hjørnet («Fokus · økt 2»), uten nedtelling –
//   eleven skal øve, ikke se på klokka. Knappen fører til økta (/metoder/pomodoro).
// - Pause: hele skjermen blir en pause med stor nedtelling, en pusteguide og
//   et råd. De siste ti sekundene tikker det, og når pausen er over, spilles en
//   treklang. Er fanen skjult, kommer et varsel fra nettleseren.
// - Klar: pausen er over, og eleven starter neste økt selv.
// Bare for Premium – uten Premium vises ingenting.

const PAUSERAD = [
  "Reis deg og strekk på deg.",
  "Drikk et glass vann.",
  "Se ut av vinduet. Øynene hviler best på noe langt unna.",
  "La mobilen ligge. Pausen er for hodet.",
  "Gå en runde, om så bare til kjøkkenet.",
  "Rull på skuldrene og pust rolig.",
];
const LANGPAUSERAD = [
  "Gå en tur eller spis noe.",
  "Ta en skikkelig pause fra skjermen.",
  "Bra jobba. Hodet trenger litt tid til å lagre det du har øvd på.",
];

function varsle(tittel: string, tekst: string) {
  try {
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification(tittel, { body: tekst, tag: "studer-pomodoro", icon: "/icon.svg" });
    }
  } catch {
    // Noen nettlesere (iOS) har ikke varsler i vanlige faner.
  }
}

function reager(overgang: Overgang, p: Pomodoro) {
  if (overgang === "fokus-ferdig") {
    if (p.lyd) lyd.fokusSlutt();
    const lang = p.okt % OKTER_PER_RUNDE === 0;
    const r = rytme(p.rytme);
    varsle("Pause!", `Økt ${p.okt} er ferdig. Ta ${lang ? r.langpause : r.pause} minutter pause.`);
  } else if (overgang === "pause-ferdig") {
    if (p.lyd) lyd.pauseSlutt();
    varsle("Pausen er over", `Klar for økt ${p.okt + 1}?`);
  }
}

export function Pomodorolag() {
  const p = usePomodoro();
  const { laster, premium } = useTilgang();
  const aktiv = !!p && !laster && premium;

  // Under økta spør vi før eleven går til sider som ikke er øving (profilen,
  // konkurransen …), og før tilbakeknappen på økta-siden viser temavalget.
  useOktvakt(
    aktiv
      ? { ...avsluttSporsmal, fri: erOvingsside, sti: "/metoder/pomodoro", grense: 2, avslutt: avsluttPomodoro }
      : null
  );

  // Flytt klokka fram når fasen er over – med et tidsur til slutten av fasen,
  // og når fanen blir synlig igjen (tidsur står stille i skjulte faner).
  useEffect(() => {
    if (!aktiv || !p || p.fase === "klar") return;
    const sjekk = () => {
      const overgang = steg();
      if (overgang) reager(overgang, p);
    };
    const t = window.setTimeout(sjekk, Math.max(0, p.slutt - Date.now()) + 30);
    document.addEventListener("visibilitychange", sjekk);
    window.addEventListener("focus", sjekk);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", sjekk);
      window.removeEventListener("focus", sjekk);
    };
  }, [aktiv, p]);

  // Lyd etter en ny innlasting: lås opp ved første trykk.
  useEffect(() => {
    if (!aktiv) return;
    const fjern = lyd.laasOppVedTrykk();
    return () => {
      window.removeEventListener("pointerdown", fjern);
      window.removeEventListener("keydown", fjern);
    };
  }, [aktiv]);

  if (!aktiv || !p) return null;
  if (erPause(p.fase) || p.fase === "klar") return <Pauseskjerm p={p} />;
  return <Fokusknapp p={p} />;
}

function Fokusknapp({ p }: { p: Pomodoro }) {
  const sti = usePathname();
  if (sti === "/metoder/pomodoro") return null;
  return (
    <Link
      href="/metoder/pomodoro"
      aria-label={`Pomodoro: fokus, økt ${p.okt}. Gå til økta.`}
      className="rise fixed z-50 left-4 bottom-[max(1rem,env(safe-area-inset-bottom))] inline-flex items-center gap-2 rounded-full bg-foreground text-background pl-3 pr-4 py-2 text-sm font-semibold shadow-lift hover:bg-primary transition-colors"
    >
      <span className="pomodoro-prikk size-2 rounded-full bg-merke" aria-hidden="true" />
      Fokus
      <span className="text-background/60 font-medium">· økt {p.okt}</span>
    </Link>
  );
}

function Pauseskjerm({ p }: { p: Pomodoro }) {
  const [na, setNa] = useState(() => Date.now());
  const rot = useRef<HTMLDivElement>(null);
  const sistTikk = useRef<number | null>(null);
  const klar = p.fase === "klar";
  const lang = p.fase === "langpause";
  const igjen = p.slutt - na;
  const lengde = Math.max(1, p.slutt - p.start);
  const sekunder = Math.ceil(igjen / 1000);
  const r = rytme(p.rytme);
  const fullfort = ((p.okt - 1) % OKTER_PER_RUNDE) + 1;

  // Nedtellingen. Tikk de siste ti sekundene.
  useEffect(() => {
    if (klar) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNa(t);
      const s = Math.ceil((p.slutt - t) / 1000);
      if (p.lyd && s > 0 && s <= 10 && sistTikk.current !== s) {
        sistTikk.current = s;
        lyd.tikk(s);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [klar, p.slutt, p.lyd]);

  // Fanetittelen viser nedtellingen, så eleven ser den fra en annen fane.
  useEffect(() => {
    const original = document.title;
    return () => {
      document.title = original;
    };
  }, []);
  useEffect(() => {
    const base = document.title.replace(/^(\d+:\d\d pause|Klar for neste økt) · /, "");
    document.title = `${klar ? "Klar for neste økt" : `${mmss(igjen)} pause`} · ${base}`;
  }, [igjen, klar]);

  // Ingen rulling bak pausen, og fokus inn i den.
  useEffect(() => {
    const html = document.documentElement;
    const tidligere = html.style.overflow;
    html.style.overflow = "hidden";
    rot.current?.querySelector<HTMLElement>("[data-forst]")?.focus();
    return () => {
      html.style.overflow = tidligere;
    };
  }, [klar]);

  // Inn: flaten vokser ut fra hjørnet der fokusknappen sto, så kommer tallene.
  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tl = gsap.timeline();
    tl.fromTo(
      el,
      { clipPath: "circle(0% at 2.5rem calc(100% - 2.5rem))" },
      { clipPath: "circle(150% at 2.5rem calc(100% - 2.5rem))", duration: 0.9, ease: "power3.inOut" }
    ).from(el.querySelectorAll("[data-inn]"), { y: 24, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.07 }, "-=0.35");
    return () => {
      tl.revert();
      gsap.set(el, { clearProps: "clipPath" });
    };
  }, []);

  // Når pausen er over: «Klar?» kommer inn.
  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || !klar || reduserBevegelse()) return;
    const tw = gsap.from(el.querySelectorAll("[data-klar]"), {
      y: 28,
      autoAlpha: 0,
      duration: 0.6,
      ease: "back.out(1.6)",
      stagger: 0.08,
    });
    return () => {
      tw.revert();
    };
  }, [klar]);

  const rader = lang ? LANGPAUSERAD : PAUSERAD;
  const rad = rader[(p.okt - 1) % rader.length];
  const andel = klar ? 0 : Math.max(0, Math.min(1, igjen / lengde));
  const siste = !klar && sekunder <= 10;

  // Hjerteslaget: klokka slår ett «dunk-dunk» hvert sekund, og en bølge går ut
  // fra ringen. Rolig gjennom pausen, kraftigere de siste ti sekundene.
  const hjerte = useRef<HTMLDivElement>(null);
  const bolge = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (klar || sekunder <= 0 || reduserBevegelse() || document.hidden) return;
    const sterk = sekunder <= 10;
    const [a, b] = sterk ? [1.07, 1.04] : [1.03, 1.015];
    hjerte.current?.animate(
      [
        { scale: 1 },
        { scale: a, offset: 0.12 },
        { scale: 1, offset: 0.26 },
        { scale: b, offset: 0.38 },
        { scale: 1, offset: 0.62 },
        { scale: 1 },
      ],
      { duration: 900, easing: "ease-out" }
    );
    bolge.current?.animate(
      [
        { scale: 0.96, opacity: sterk ? 0.85 : 0.4 },
        { scale: sterk ? 1.28 : 1.14, opacity: 0 },
      ],
      { duration: sterk ? 950 : 1200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [sekunder, klar]);

  return (
    <div
      ref={rot}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-tittel"
      className="fs-natt fixed inset-0 z-[80] bg-natt text-background flex flex-col overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-4 px-5 sm:px-8 h-16 shrink-0">
        <span data-inn className="text-sm font-medium text-background/60 truncate">
          Pomodoro · {p.oppsett.fagNavn}
        </span>
        <button
          type="button"
          onClick={() => {
            lyd.laasOppLyd();
            settLyd(!p.lyd);
          }}
          aria-pressed={p.lyd}
          data-inn
          className="shrink-0 text-sm font-semibold text-background/70 hover:text-background px-3 py-2 -mr-3 rounded-lg transition-colors"
        >
          Lyd: {p.lyd ? "på" : "av"}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-7 px-5 pb-12 text-center">
        {klar ? (
          <>
            <p data-klar className="text-sm font-semibold uppercase tracking-[0.14em] text-merke">
              Pausen er over
            </p>
            <h2
              id="pause-tittel"
              data-klar
              className="font-display font-semibold text-5xl sm:text-7xl tracking-[-0.03em] leading-[1]"
            >
              Klar for økt {p.okt + 1}?
            </h2>
            <p data-klar className="text-lg text-background/70 max-w-[40ch]">
              {r.fokus} minutter fokus. Studer sier fra når tida er ute.
            </p>
            <div data-klar className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-forst
                onClick={() => {
                  lyd.laasOppLyd();
                  if (p.lyd) lyd.start();
                  nesteOkt();
                }}
                className="trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-4 text-base font-semibold hover:bg-merke-dark"
              >
                Start økt {p.okt + 1}
              </button>
              <button
                type="button"
                onClick={avsluttPomodoro}
                className="inline-flex items-center rounded-xl border-[1.5px] border-background/25 px-6 py-4 text-base font-semibold hover:border-background transition-colors"
              >
                Ferdig for i dag
              </button>
            </div>
          </>
        ) : (
          <>
            <p data-inn className="text-sm font-semibold uppercase tracking-[0.14em] text-merke">
              {lang ? "Lang pause" : "Pause"}
            </p>
            <h2 id="pause-tittel" className="sr-only">
              {lang ? "Lang pause" : "Pause"}, {mmss(igjen)} igjen
            </h2>
            <div data-inn className="relative grid place-items-center">
              <div ref={hjerte} className="relative grid place-items-center">
                <span
                  ref={bolge}
                  aria-hidden="true"
                  className={`absolute inset-[4%] rounded-full border-2 opacity-0 ${siste ? "border-merke" : "border-lampe"}`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute inset-[12%] rounded-full blur-2xl transition-opacity duration-500 ${
                    siste ? "opacity-100 bg-merke/15" : "opacity-0"
                  }`}
                />
                <Pausering andel={andel} siste={siste} />
                <span className="pustesirkel absolute size-[56%] rounded-full bg-background/[0.05]" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className={`absolute font-display font-semibold tabular-nums tracking-[-0.04em] text-[clamp(4rem,16vw,8rem)] leading-none transition-colors duration-300 ${
                    siste ? "text-merke" : ""
                  }`}
                >
                  {mmss(igjen)}
                </span>
              </div>
            </div>
            <p data-inn className="text-lg sm:text-xl text-background/80 max-w-[36ch] min-h-[3.4em]">
              {rad}
            </p>
            <Oktprikker fullfort={fullfort} lang={lang} />
            <button
              type="button"
              data-inn
              data-forst
              onClick={() => {
                lyd.laasOppLyd();
                nesteOkt();
              }}
              className="text-sm font-semibold text-background/60 hover:text-background underline decoration-background/25 underline-offset-[6px] hover:decoration-background transition-colors"
            >
              Hopp over pausen
            </button>
          </>
        )}
      </div>
      <div aria-live="polite" className="sr-only">
        {klar ? "Pausen er over." : sekunder === 60 ? "Ett minutt igjen av pausen." : sekunder === 10 ? "Ti sekunder igjen." : ""}
      </div>
    </div>
  );
}

function Pausering({ andel, siste }: { andel: number; siste: boolean }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-[min(78vw,24rem)] -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--natt-linje)" strokeWidth="1.2" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={siste ? "var(--merke)" : "var(--lampe)"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray={`${andel * c} ${c}`}
        className="transition-[stroke-dasharray,stroke] duration-300 ease-linear"
      />
    </svg>
  );
}

// Økta som nettopp ble ferdig, spretter inn med gnister. Etter en hel runde
// (fire økter) kommer det konfetti.
function Oktprikker({ fullfort, lang }: { fullfort: number; lang: boolean }) {
  const ny = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      gnister(ny.current, 16);
      if (lang) konfetti(ny.current, "liten");
    }, 1150);
    return () => window.clearTimeout(id);
  }, [lang]);
  return (
    <div data-inn className="flex flex-col items-center gap-2">
      <div className="flex gap-2" aria-hidden="true">
        {Array.from({ length: OKTER_PER_RUNDE }, (_, i) => (
          <span
            key={i}
            ref={i === fullfort - 1 ? ny : undefined}
            className={`size-2.5 rounded-full ${i < fullfort ? "bg-merke" : "bg-background/15"} ${
              i === fullfort - 1 ? "prikk-inn [animation-delay:1.1s]" : ""
            }`}
          />
        ))}
      </div>
      <span className="text-sm text-background/60">
        {fullfort} av {OKTER_PER_RUNDE} økter i denne runden
      </span>
    </div>
  );
}
