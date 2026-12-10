"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Book, Cards, Check, Close, Gave, Koble, Lyspare, Notater, Pen, Pokal, Quiz, Repeat } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { reduserBevegelse } from "@/lib/feiring";
import { supabase } from "@/lib/supabase";

// «Nytt i Studer»: det som er laget i november og desember 2026, vist én gang
// for elever som hadde konto før endringene kom – for nye elever er alt nytt.
// At meldingen er vist, lagres i brukerens metadata (følger kontoen til alle
// enheter) og i localStorage (virker med en gang, også uten nett). Neste gang:
// bytt VERSJON og FRA, og skriv en ny liste.
const VERSJON = "2026-12";
const FRA = Date.parse("2026-12-10T00:00:00+01:00"); // kontoer laget før dette
const NOKKEL = "studer:nyheter-sett";
// Bare på oversiktssidene – ikke midt i en øving, ved innlogging eller betaling.
const SIDER = new Set(["/", "/fag", "/tema", "/konto", "/konkurranse", "/belonninger", "/repeter", "/notater", "/metoder", "/hjelp"]);

type Nyhet = {
  ikon: (p: { size?: number; className?: string }) => React.ReactNode;
  tittel: string;
  tekst: string;
  premium?: boolean;
  href?: string;
};

const NYHETER: Nyhet[] = [
  {
    ikon: Pen,
    tittel: "Miniprøve på ditt nivå",
    tekst: "Velg enkel, middels eller vanskelig. Du får en ny prøve hver gang, og kan ta bilde av utregningen din.",
    premium: true,
  },
  {
    ikon: Koble,
    tittel: "Begrepmatch",
    tekst: "Koble begreper med korte, faglige forklaringer – i hvert tema eller med hele faget.",
  },
  {
    ikon: Lyspare,
    tittel: "Studiemetoder",
    tekst: "Pomodoro, Blurting og Feynman, forklart steg for steg.",
    premium: true,
    href: "/metoder",
  },
  {
    ikon: Notater,
    tittel: "Øv med egne notater",
    tekst: "Ta bilde av notatene, last opp en fil eller et lydopptak, og få flashcards, quiz og miniprøve.",
    premium: true,
    href: "/notater",
  },
  {
    ikon: Repeat,
    tittel: "Repetisjon som husker deg",
    tekst: "«I dag» på startsiden viser hva du bør ta igjen, og repetisjonen samler kortene og spørsmålene som er på tide.",
    href: "/repeter",
  },
  {
    ikon: Pokal,
    tittel: "Poeng, rangeringer og merker",
    tekst: "Konkurrer med skolen din, hold rekka og bruk poengene på temaer som Nordlys og Galakse, flammer og merker.",
    href: "/konkurranse",
  },
  {
    ikon: Gave,
    tittel: "Gratis å øve",
    tekst: "Flashcards, quiz, formelmatch og begrepmatch er gratis. Premium gir miniprøver, KI-hjelp og mer.",
  },
  {
    ikon: Book,
    tittel: "Gjennomgått innhold",
    tekst: "Alle fagene er gått gjennom mot læreplanen (LK20), og vi har rettet og lagt til stoff.",
  },
];

export function Nyheter() {
  const { bruker } = useAuth();
  const sti = usePathname();
  const [apen, setApen] = useState(false);
  const aktuell =
    !!bruker &&
    Date.parse(bruker.created_at) < FRA &&
    bruker.user_metadata?.nyheter_sett !== VERSJON &&
    SIDER.has(sti);

  useEffect(() => {
    if (!aktuell) return;
    try {
      if (localStorage.getItem(NOKKEL) === VERSJON) return;
    } catch {}
    // Litt etter at siden har kommet på plass.
    const t = setTimeout(() => {
      setApen(true);
      // Vises bare én gang: merkes som sett med en gang den åpnes.
      try {
        localStorage.setItem(NOKKEL, VERSJON);
      } catch {}
      supabase.auth.updateUser({ data: { nyheter_sett: VERSJON } }).catch(() => {});
    }, 900);
    return () => clearTimeout(t);
  }, [aktuell]);

  return apen ? <NyheterDialog onLukk={() => setApen(false)} /> : null;
}

// Kortene i toppen: hvor de ender når de har viftet seg ut (px og grader).
const KORT = [
  { x: -82, y: 10, r: -13 },
  { x: 82, y: 10, r: 13 },
  { x: 0, y: -6, r: 0 },
];
const GNISTER = [
  { x: -150, y: -38, s: 14 },
  { x: -122, y: 52, s: 10 },
  { x: 128, y: -56, s: 16 },
  { x: 154, y: 34, s: 11 },
  { x: -36, y: -78, s: 9 },
];

export function NyheterDialog({ onLukk }: { onLukk: () => void }) {
  const rot = useRef<HTMLDivElement>(null);
  const lukkRef = useRef(onLukk);
  useEffect(() => {
    lukkRef.current = onLukk;
  });

  useEffect(() => {
    const html = document.documentElement;
    const tidligere = html.style.overflow;
    html.style.overflow = "hidden";
    const forrige = document.activeElement as HTMLElement | null;
    rot.current?.querySelector<HTMLElement>("[data-lukk]")?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && lukkRef.current();
    document.addEventListener("keydown", esc);
    return () => {
      html.style.overflow = tidligere;
      document.removeEventListener("keydown", esc);
      forrige?.focus?.({ preventScroll: true });
    };
  }, []);

  // Én gang per elev, så her er det lov å kose seg litt: kortene kommer opp i
  // en bunke, vifter seg ut, «Ny»-stempelet treffer og gnistene blinker et par
  // ganger. Med redusert bevegelse vises sluttbildet med en gang.
  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const kort = el.querySelectorAll("[data-kort]");
    const gnister = el.querySelectorAll("[data-gnist]");
    const tl = gsap.timeline();
    tl.from(el.querySelector("[data-flate]"), { yPercent: 6, autoAlpha: 0, duration: 0.5, ease: "power3.out" })
      .fromTo(
        kort,
        { x: 0, y: 40, rotation: 0, scale: 0.9, autoAlpha: 0 },
        { y: 0, scale: 1, autoAlpha: 1, duration: 0.45, ease: "power3.out", stagger: 0.07 },
        "-=0.25"
      )
      .to(kort, { x: (i) => KORT[i].x, y: (i) => KORT[i].y, rotation: (i) => KORT[i].r, duration: 0.75, ease: "power4.out" }, "-=0.05")
      .from(el.querySelector("[data-stempel]"), { scale: 1.6, rotation: -24, autoAlpha: 0, duration: 0.3, ease: "power3.out" }, "-=0.4")
      .from(gnister, { scale: 0.4, autoAlpha: 0, duration: 0.4, ease: "back.out(1.7)", stagger: 0.06 }, "-=0.35")
      .to(gnister, { autoAlpha: 0.35, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 3, stagger: 0.12 })
      .from(el.querySelectorAll(".ord"), { yPercent: 120, duration: 0.8, ease: "power4.out", stagger: 0.06 }, 0.35)
      .from(el.querySelectorAll("[data-inn]"), { y: 14, autoAlpha: 0, duration: 0.5, ease: "power3.out", stagger: 0.05 }, 0.55);
    return () => {
      tl.revert();
    };
  }, []);

  return (
    // data-lenis-prevent: på forsiden styrer Lenis musehjulet for hele siden.
    // Uten dette ruller ikke dialogen med hjulet, og siden bak ruller i stedet.
    <div
      ref={rot}
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-6"
    >
      <div className="absolute inset-0 bg-natt/55 backdrop-blur-[2px]" onClick={onLukk} aria-hidden="true" />
      <div
        data-flate
        role="dialog"
        aria-modal="true"
        aria-labelledby="nyheter-tittel"
        className="relative w-full sm:max-w-xl max-h-[92svh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-surface border border-border shadow-lift"
      >
        <div className="fs-natt bg-natt relative h-44 sm:h-52 overflow-hidden rounded-t-3xl" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_70%,rgba(85,113,243,0.35),transparent_60%)]" />
          {GNISTER.map((g, i) => (
            <span
              key={i}
              data-gnist
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[#f3d27a] leading-none select-none"
              style={{ left: `calc(50% + ${g.x}px)`, top: `calc(50% + ${g.y}px)`, fontSize: g.s }}
            >
              ✦
            </span>
          ))}
          <Minikort indeks={0} ikon={<Cards size={16} />}>
            <Strek bredde="80%" />
            <Strek bredde="55%" />
            <span className="mt-auto text-[10px] font-semibold text-muted">Snu kortet</span>
          </Minikort>
          <Minikort indeks={1} ikon={<Quiz size={16} />}>
            <Strek bredde="70%" />
            <span className="mt-1 flex items-center gap-1 rounded-md bg-success/15 px-1.5 py-1">
              <Check size={10} className="text-success-ink" />
              <Strek bredde="60%" farge="bg-success/50" />
            </span>
            <Strek bredde="65%" />
          </Minikort>
          <Minikort indeks={2} ikon={<Pen size={16} />}>
            <span className="text-[10px] font-semibold text-primary">Mål: 5–6</span>
            <Strek bredde="85%" />
            <Strek bredde="70%" />
            <Strek bredde="45%" />
            <span
              data-stempel
              className="absolute -right-3 -top-3 w-10 h-10 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center rotate-12 shadow-lift"
            >
              Ny
            </span>
          </Minikort>
        </div>

        <button
          type="button"
          data-lukk
          onClick={onLukk}
          aria-label="Lukk"
          className="absolute right-3 top-3 z-10 p-2.5 rounded-xl text-white/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <Close size={20} />
        </button>

        <div className="p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="nyheter-tittel" className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[0.95]">
              <span className="sr-only">Nytt i Studer</span>
              <span aria-hidden="true">
                {["Nytt", "i", "Studer"].map((o, i) => (
                  <span key={i}>
                    {i > 0 && " "}
                    <span className="ord-maske">
                      <span className="ord">{o}</span>
                    </span>
                  </span>
                ))}
              </span>
            </h2>
            <p data-inn className="text-ink-soft leading-relaxed">
              Dette har vi laget siden sist. Takk for at du øver med oss!
            </p>
          </div>

          <ul className="flex flex-col">
            {NYHETER.map((n) => (
              <li key={n.tittel} data-inn className="grid grid-cols-[2.5rem_1fr] gap-3.5 py-3.5 border-t border-border first:border-t-0">
                <span className="w-10 h-10 rounded-xl bg-primary-tint text-primary flex items-center justify-center">
                  <n.ikon size={20} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-snug">
                    {n.tittel}
                    {n.premium && (
                      <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-primary bg-primary-tint rounded-md px-1.5 py-0.5">
                        Premium
                      </span>
                    )}
                  </span>
                  <span className="text-[15px] text-muted leading-snug">{n.tekst}</span>
                  {n.href && (
                    <Link
                      href={n.href}
                      onClick={onLukk}
                      className="mt-1 self-start inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline underline-offset-2"
                    >
                      Prøv det
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="sticky bottom-0 bg-surface/95 backdrop-blur border-t border-border px-6 sm:px-8 py-4 flex justify-end">
          <button
            type="button"
            onClick={onLukk}
            className="trykk trykk-blaa w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-3.5 rounded-xl text-base font-semibold hover:bg-primary-dark"
          >
            Sett i gang
          </button>
        </div>
      </div>
    </div>
  );
}

// Et lite notatkort i toppen. Står der det ender etter viften, så sluttbildet
// er riktig også uten animasjon.
function Minikort({ indeks, ikon, children }: { indeks: number; ikon: React.ReactNode; children: React.ReactNode }) {
  const k = KORT[indeks];
  return (
    <div
      data-kort
      className="absolute left-1/2 top-1/2 -ml-12 -mt-16 w-24 h-32 rounded-2xl bg-surface text-foreground shadow-lift p-2.5 flex flex-col gap-1.5"
      style={{ transform: `translate(${k.x}px, ${k.y}px) rotate(${k.r}deg)`, zIndex: indeks === 2 ? 2 : 1 }}
    >
      <span className="w-7 h-7 rounded-lg bg-primary-tint text-primary flex items-center justify-center">{ikon}</span>
      {children}
    </div>
  );
}

function Strek({ bredde, farge = "bg-sunken" }: { bredde: string; farge?: string }) {
  return <span className={`block h-1.5 rounded-full ${farge}`} style={{ width: bredde }} />;
}
