"use client";

import { useEffect, useRef } from "react";

// Bryter på natt-flatene: knapper på rekke der den kremhvite brikken glir til
// den som er valgt. Knappene er like brede, så brikken bare flyttes (transform).
// Til den er målt opp (og uten JavaScript) har den valgte knappen fargen selv.
export function Bryter({
  navn,
  valg,
  valgt,
  velg,
  className = "",
  knapp = "",
}: {
  navn: string;
  valg: { id: string; navn: string }[];
  valgt: number;
  velg: (i: number) => void;
  className?: string;
  knapp?: string;
}) {
  const rot = useRef<HTMLDivElement>(null);
  const brikke = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = rot.current;
    const b = brikke.current;
    if (!el || !b) return;
    const plasser = () => {
      const k = el.querySelectorAll<HTMLElement>("button")[valgt];
      if (!k?.offsetWidth) return;
      b.style.width = `${k.offsetWidth}px`;
      b.style.height = `${k.offsetHeight}px`;
      b.style.transform = `translate3d(${k.offsetLeft}px, ${k.offsetTop}px, 0)`;
      // Overgangen slås på etter første plassering, så brikken ikke glir inn
      // fra hjørnet når siden åpnes.
      requestAnimationFrame(() => el.setAttribute("data-maalt", ""));
    };
    plasser();
    const ro = new ResizeObserver(plasser);
    ro.observe(el);
    return () => ro.disconnect();
  }, [valgt]);

  return (
    <div
      ref={rot}
      role="group"
      aria-label={navn}
      className={`bryter relative isolate gap-1 p-1 rounded-2xl border border-natt-linje bg-natt-hevet ${className}`}
    >
      <span ref={brikke} aria-hidden="true" className="bryter-brikke" />
      {valg.map((v, i) => (
        <button
          key={v.id}
          type="button"
          aria-pressed={i === valgt}
          onClick={() => velg(i)}
          className={`bryter-knapp rounded-xl text-sm font-semibold whitespace-nowrap ${knapp}`}
        >
          {v.navn}
        </button>
      ))}
    </div>
  );
}
