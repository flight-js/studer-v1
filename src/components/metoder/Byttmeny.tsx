"use client";

import { useEffect, useRef, useState } from "react";
import { Utvalg } from "@/components/icons";

// «Bytt» i topplinjen under en Feynman- eller Blurting-økt: tilbake til
// temavalget (med temaene krysset av) eller til fagvalget, uten å gå ut av
// metoden.
export function Byttmeny({ fagNavn, onTema, onFag }: { fagNavn: string; onTema: () => void; onFag: () => void }) {
  const [apen, setApen] = useState(false);
  const boks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!apen) return;
    const utenfor = (e: PointerEvent) => !boks.current?.contains(e.target as Node) && setApen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setApen(false);
    document.addEventListener("pointerdown", utenfor);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", utenfor);
      document.removeEventListener("keydown", esc);
    };
  }, [apen]);

  const velg = (gjor: () => void) => () => {
    setApen(false);
    gjor();
  };

  return (
    <div ref={boks} className="relative">
      <button
        type="button"
        onClick={() => setApen((a) => !a)}
        aria-expanded={apen}
        aria-haspopup="menu"
        aria-label="Bytt tema eller fag"
        className={`flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-sm font-semibold transition-colors ${
          apen ? "bg-sunken text-foreground" : "text-muted hover:text-foreground hover:bg-sunken"
        }`}
      >
        <Utvalg size={18} />
        <span>Bytt</span>
      </button>
      {apen && (
        <div
          role="menu"
          aria-label="Bytt tema eller fag"
          className="rise-rask fixed inset-x-4 top-[4.5rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 z-50 rounded-2xl border border-border bg-surface shadow-lift p-2 flex flex-col text-left"
        >
          <button
            type="button"
            role="menuitem"
            onClick={velg(onTema)}
            className="flex flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-left hover:bg-sunken transition-colors"
          >
            <span className="font-semibold">Andre temaer</span>
            <span className="text-sm text-muted">i {fagNavn}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={velg(onFag)}
            className="flex flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-left hover:bg-sunken transition-colors"
          >
            <span className="font-semibold">Et annet fag</span>
            <span className="text-sm text-muted">Velg fag og temaer på nytt</span>
          </button>
        </div>
      )}
    </div>
  );
}
