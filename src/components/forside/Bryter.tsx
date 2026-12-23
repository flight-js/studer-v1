"use client";

import { useEffect, useRef } from "react";

// Bryter: knapper på rekke der brikken glir til den som er valgt. På natt-flatene
// er brikken kremhvit, og med flate="dag" (sidene i appen) er den mørk. Knappene er like brede, så brikken bare flyttes (transform).
// Inni brikken ligger de samme ordene i mørkt, og de flyttes like langt motsatt
// vei. Da står ordene stille mens brikken glir over dem, og skifter farge
// akkurat der den er. Til den er målt opp (og uten JavaScript) har den valgte
// knappen fargen selv.
export function Bryter({
  navn,
  valg,
  valgt,
  velg,
  flate = "natt",
  className = "",
  knapp = "",
}: {
  navn: string;
  valg: { id: string; navn: string }[];
  valgt: number;
  velg: (i: number) => void;
  flate?: "natt" | "dag";
  className?: string;
  knapp?: string;
}) {
  const rot = useRef<HTMLDivElement>(null);
  const brikke = useRef<HTMLSpanElement>(null);
  const ordene = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = rot.current;
    const b = brikke.current;
    const o = ordene.current;
    if (!el || !b || !o) return;
    const plasser = () => {
      const k = el.querySelectorAll<HTMLElement>("button")[valgt];
      if (!k?.offsetWidth) return;
      b.style.width = `${k.offsetWidth}px`;
      b.style.height = `${k.offsetHeight}px`;
      b.style.transform = `translate3d(${k.offsetLeft}px, ${k.offsetTop}px, 0)`;
      o.style.width = `${el.clientWidth}px`;
      o.style.height = `${el.clientHeight}px`;
      o.style.transform = `translate3d(${-k.offsetLeft}px, ${-k.offsetTop}px, 0)`;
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
      className={`bryter relative isolate gap-1 p-1 rounded-2xl ${
        flate === "dag" ? "bryter-dag bg-sunken" : "border border-natt-linje bg-natt-hevet"
      } ${className}`}
    >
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
      <span ref={brikke} aria-hidden="true" className="bryter-brikke">
        <span ref={ordene} className={`bryter-ord gap-1 p-1 ${className}`}>
          {valg.map((v) => (
            <span key={v.id} className={`flex items-center justify-center text-sm font-semibold whitespace-nowrap ${knapp}`}>
              {v.navn}
            </span>
          ))}
        </span>
      </span>
    </div>
  );
}
