"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avkrysning } from "@/components/Avkrysning";
import { Close } from "@/components/icons";
import { reduserBevegelse } from "@/lib/feiring";
import { introSkjult, skjulIntro, type Metode } from "@/lib/metoder";

// «Slik virker det» før en studiemetode: navnet ord for ord, fire nummererte
// steg og en liten demo av det som skjer (pauseklokka, teksten som blir borte
// og kommer tilbake i farger, 12-åringen som spør). Eleven kan krysse av for
// «Ikke vis igjen»; introen kan alltid åpnes igjen fra «Slik virker det».
export function MetodeIntro({
  metode,
  onLukk,
  handling,
  medValg = true,
}: {
  metode: Metode;
  onLukk: () => void;
  // Knappen nederst (start, eller Premium-tilbudet uten Premium).
  handling: (lukk: () => void) => React.ReactNode;
  // «Ikke vis igjen» (skjules når introen åpnes på nytt for hånd).
  medValg?: boolean;
}) {
  const rot = useRef<HTMLDivElement>(null);
  const [skjul, setSkjul] = useState(() => introSkjult(metode.id));

  const lukk = () => {
    if (medValg) skjulIntro(metode.id, skjul);
    onLukk();
  };
  const lukkRef = useRef(lukk);
  useEffect(() => {
    lukkRef.current = lukk;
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

  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tl = gsap.timeline();
    tl.from(el.querySelector("[data-flate]"), { yPercent: 6, autoAlpha: 0, duration: 0.55, ease: "power3.out" })
      .from(el.querySelectorAll(".ord"), { yPercent: 120, duration: 0.85, ease: "power4.out", stagger: 0.06 }, "-=0.3")
      .from(el.querySelectorAll("[data-inn]"), { y: 14, autoAlpha: 0, duration: 0.5, ease: "power3.out", stagger: 0.06 }, "-=0.6")
      .from(el.querySelectorAll("[data-steg]"), { y: 18, autoAlpha: 0, duration: 0.55, ease: "power3.out", stagger: 0.09 }, "-=0.4");
    return () => {
      tl.revert();
    };
  }, []);

  return (
    <div ref={rot} className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-6">
      <div className="absolute inset-0 bg-natt/55 backdrop-blur-[2px]" onClick={lukk} aria-hidden="true" />
      <div
        data-flate
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-tittel"
        className="relative w-full sm:max-w-4xl max-h-[92svh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-surface border border-border shadow-lift"
      >
        <button
          type="button"
          data-lukk
          onClick={lukk}
          aria-label="Lukk"
          className="absolute right-3 top-3 z-10 p-2.5 rounded-xl text-muted hover:text-foreground hover:bg-sunken transition-colors"
        >
          <Close size={20} />
        </button>

        <div className="grid md:grid-cols-[1.05fr_0.95fr]">
          <div className="p-6 sm:p-9 flex flex-col gap-7">
            <div className="flex flex-col gap-3">
              <p data-inn className="text-sm font-medium text-muted">
                Slik virker det
              </p>
              <h2 id="intro-tittel" className="font-display text-5xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[0.95]">
                <span className="sr-only">{metode.navn}</span>
                <span aria-hidden="true">
                  {metode.navn.split(" ").map((o, i) => (
                    <span key={i} className="ord-maske">
                      <span className="ord">{o}</span>
                    </span>
                  ))}
                </span>
              </h2>
              <p data-inn className="text-lg text-ink-soft leading-relaxed max-w-[40ch]">
                {metode.hvorfor}
              </p>
            </div>

            <div data-inn className="flex flex-col gap-1.5 rounded-2xl bg-primary-tint/70 px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Passer best til</p>
              <p className="text-[15px] leading-snug text-foreground">{metode.passer}</p>
              <p className="text-sm leading-snug text-muted">{metode.mindre}</p>
            </div>

            <ol className="flex flex-col">
              {metode.steg.map((s, i) => (
                <li key={s.tittel} data-steg className="grid grid-cols-[2.5rem_1fr] gap-3 py-3.5 border-t border-border first:border-t-0">
                  <span className="font-display text-[22px] font-semibold text-primary tabular-nums leading-tight">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-semibold leading-snug">{s.tittel}</span>
                    <span className="text-[15px] text-muted leading-snug">{s.tekst}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="fs-natt bg-natt text-background md:rounded-r-3xl p-6 sm:p-9 flex flex-col justify-center gap-6 min-h-[18rem]">
            <MetodeDemo metode={metode.id} />
          </div>
        </div>

        <div className="sticky bottom-0 bg-surface/95 backdrop-blur border-t border-border px-6 sm:px-9 py-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          {medValg ? (
            <button
              type="button"
              role="checkbox"
              aria-checked={skjul}
              onClick={() => setSkjul(!skjul)}
              className="flex items-center gap-2.5 text-sm font-medium text-ink-soft hover:text-foreground rounded-lg py-1.5"
            >
              <Avkrysning tilstand={skjul} />
              Ikke vis igjen
            </button>
          ) : (
            <span />
          )}
          {handling(lukk)}
        </div>
      </div>
    </div>
  );
}

// Demoene ---------------------------------------------------------------------------

export function MetodeDemo({ metode }: { metode: Metode["id"] }) {
  const el = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const rot = el.current;
    if (!rot || reduserBevegelse()) return;
    let tl: gsap.core.Timeline | undefined;
    const ctx = gsap.context(() => {
      if (metode === "pomodoro") {
        const tall = rot.querySelector<HTMLElement>("[data-tall]")!;
        const ring = rot.querySelector<SVGCircleElement>("[data-ring]")!;
        const c = 2 * Math.PI * 40;
        const klokke = { s: 300 };
        const tegn = () => {
          tall.textContent = `${Math.floor(klokke.s / 60)}:${String(Math.floor(klokke.s % 60)).padStart(2, "0")}`;
          ring.setAttribute("stroke-dasharray", `${(klokke.s / 300) * c} ${c}`);
        };
        tl = gsap
          .timeline({ repeat: -1, repeatDelay: 0.6 })
          .set("[data-fokus]", { autoAlpha: 1, scale: 1 })
          .set("[data-pause]", { autoAlpha: 0, scale: 0.9 })
          .call(() => {
            klokke.s = 300;
            tegn();
          })
          .to("[data-fokus]", { autoAlpha: 0, scale: 0.9, duration: 0.4, delay: 1.6 })
          .to("[data-pause]", { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(1.5)" })
          .to(klokke, { s: 0, duration: 3.6, ease: "none", onUpdate: tegn })
          .to("[data-pause]", { autoAlpha: 0, duration: 0.4, delay: 0.5 });
      } else if (metode === "blurting") {
        const linjer = rot.querySelectorAll("[data-linje]");
        tl = gsap
          .timeline({ repeat: -1, repeatDelay: 1 })
          .set(linjer, { scaleX: 1, autoAlpha: 1, backgroundColor: "rgba(247,244,238,0.22)" })
          .set("[data-ark]", { autoAlpha: 0 })
          .to(linjer, { scaleX: 0, transformOrigin: "left", duration: 0.5, ease: "power2.in", stagger: 0.08, delay: 1.2 })
          .to("[data-ark]", { autoAlpha: 1, duration: 0.3 })
          .to("[data-ark]", { autoAlpha: 0, duration: 0.3, delay: 1 })
          .to(linjer, {
            scaleX: 1,
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.1,
            backgroundColor: (i: number) => ["#2e9e67", "#f6e05e", "#2e9e67", "#d65252", "#f6e05e"][i % 5],
          });
      } else {
        tl = gsap
          .timeline({ repeat: -1, repeatDelay: 1.4 })
          .set("[data-boble]", { autoAlpha: 0, y: 10 })
          .to("[data-boble]", { autoAlpha: 1, y: 0, duration: 0.5, ease: "back.out(1.6)", stagger: 1.3 })
          .to("[data-boble]", { autoAlpha: 0, duration: 0.4, delay: 2.2 });
      }
    }, rot);
    // Demoen står stille når den er utenfor skjermen.
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl?.play() : tl?.pause()));
    io.observe(rot);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, [metode]);

  if (metode === "pomodoro") {
    const c = 2 * Math.PI * 40;
    return (
      <div ref={el} className="relative grid place-items-center min-h-56" aria-hidden="true">
        <div data-fokus className="absolute inline-flex items-center gap-2 rounded-full bg-background text-foreground pl-3 pr-4 py-2 text-sm font-semibold">
          <span className="size-2 rounded-full bg-primary" />
          Fokus <span className="text-muted font-medium">· økt 1</span>
        </div>
        <div data-pause className="absolute grid place-items-center opacity-0">
          <svg viewBox="0 0 100 100" className="size-52 -rotate-90">
            <circle cx="50" cy="50" r="40" fill="none" stroke="var(--natt-linje)" strokeWidth="2" />
            <circle data-ring cx="50" cy="50" r="40" fill="none" stroke="var(--lampe)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={`${c} ${c}`} />
          </svg>
          <span data-tall className="absolute font-display text-5xl font-semibold tabular-nums tracking-[-0.03em]">
            5:00
          </span>
        </div>
      </div>
    );
  }
  if (metode === "blurting") {
    return (
      <div ref={el} className="relative flex flex-col gap-3.5 py-6" aria-hidden="true">
        {[92, 78, 86, 64, 72].map((b, i) => (
          <span key={i} data-linje className="h-3.5 rounded-full bg-background/20" style={{ width: `${b}%` }} />
        ))}
        <span data-ark className="absolute inset-0 grid place-items-center text-sm font-semibold text-background/70 opacity-0">
          Skriv alt du husker …
        </span>
      </div>
    );
  }
  return (
    <div ref={el} className="flex flex-col gap-3 py-2" aria-hidden="true">
      <span data-boble className="self-end max-w-[85%] rounded-2xl rounded-br-md bg-primary text-white px-4 py-2.5 text-[15px] leading-snug">
        Fotosyntese er når planter bruker sollys til å lage sukker.
      </span>
      <span data-boble className="self-start max-w-[85%] rounded-2xl rounded-bl-md bg-background text-foreground px-4 py-2.5 text-[15px] leading-snug">
        Men hvor får planten sukkeret fra? Den spiser jo ikke.
      </span>
      <span data-boble className="self-end max-w-[85%] rounded-2xl rounded-br-md bg-primary text-white px-4 py-2.5 text-[15px] leading-snug">
        Den lager det selv av vann og luft – sollyset er energien.
      </span>
      <span data-boble className="self-start rounded-full bg-success text-white px-3 py-1 text-xs font-semibold">
        12-åringen skjønte det
      </span>
    </div>
  );
}
