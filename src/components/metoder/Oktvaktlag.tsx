"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { installerOktvakt, svar, useSporsmal, type Sporsmal } from "@/lib/oktsteg";

// «Avslutte økta?» (ligger i rot-layouten). Kommer når eleven trykker på en
// lenke ut av en Feynman-, Blurting- eller Pomodoro-økt, eller går tilbake
// forbi starten av den. Selve vakta og stegene står i lib/oktsteg.
export function Oktvaktlag() {
  const router = useRouter();
  const sporsmal = useSporsmal();
  useEffect(() => installerOktvakt((href) => router.push(href)), [router]);
  return sporsmal ? <Bekreft s={sporsmal} /> : null;
}

function Bekreft({ s }: { s: Sporsmal }) {
  const rot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const tidligere = html.style.overflow;
    html.style.overflow = "hidden";
    const forrige = document.activeElement as HTMLElement | null;
    rot.current?.querySelector<HTMLElement>("[data-fortsett]")?.focus({ preventScroll: true });
    const tast = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        svar(false);
      } else if (e.key === "Tab") {
        // Fokus blir i dialogen.
        const knapper = [...(rot.current?.querySelectorAll<HTMLElement>("button") ?? [])];
        const i = knapper.indexOf(document.activeElement as HTMLElement);
        const neste = knapper[(i + (e.shiftKey ? -1 : 1) + knapper.length) % knapper.length];
        if (neste) {
          e.preventDefault();
          neste.focus();
        }
      }
    };
    document.addEventListener("keydown", tast);
    return () => {
      html.style.overflow = tidligere;
      document.removeEventListener("keydown", tast);
      forrige?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    // data-lenis-prevent: på forsiden styrer Lenis musehjulet for hele siden.
    <div ref={rot} data-lenis-prevent className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-6">
      <div className="rise-rask absolute inset-0 bg-natt/55 backdrop-blur-[2px] [animation-name:ton-inn]" onClick={() => svar(false)} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="okt-tittel"
        aria-describedby="okt-tekst"
        className="rise-rask relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-surface border border-border shadow-lift px-6 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-7 flex flex-col gap-6"
      >
        <div className="flex flex-col gap-2">
          <h2 id="okt-tittel" className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-tight">
            {s.tittel}
          </h2>
          <p id="okt-tekst" className="text-ink-soft leading-relaxed">
            {s.tekst}
          </p>
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={() => svar(true)}
            className="rounded-xl border-[1.5px] border-border-strong px-5 py-3.5 text-sm font-semibold text-danger-ink hover:border-danger transition-colors"
          >
            Ja, avslutt
          </button>
          <button
            type="button"
            data-fortsett
            onClick={() => svar(false)}
            className="trykk trykk-blaa rounded-xl bg-primary text-white px-5 py-3.5 text-sm font-semibold hover:bg-primary-dark"
          >
            Fortsett økta
          </button>
        </div>
      </div>
    </div>
  );
}
