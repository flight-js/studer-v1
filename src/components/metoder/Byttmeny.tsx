"use client";

import { useEffect, useRef, useState } from "react";
import { ApenBok, ArrowRight, Utvalg } from "@/components/icons";
import { tilFagene, tilTemaene } from "@/components/metoder/Oppsett";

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

// Vei videre fra en økt: samme to valg som i «Bytt»-menyen, som kort.
export function Videre({ fagNavn, sporsmal, className = "" }: { fagNavn: string; sporsmal?: string; className?: string }) {
  const valg = [
    { tittel: "Andre temaer", tekst: `i ${fagNavn}`, ikon: <Utvalg size={18} />, gjor: tilTemaene },
    { tittel: "Et annet fag", tekst: "Velg fag og temaer på nytt", ikon: <ApenBok size={18} />, gjor: tilFagene },
  ];
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {sporsmal && <h2 className="font-display text-xl font-semibold tracking-[-0.01em]">{sporsmal}</h2>}
      <div className="grid gap-2 sm:grid-cols-2">
        {valg.map((v) => (
          <button
            key={v.tittel}
            type="button"
            onClick={v.gjor}
            className="group flex items-center gap-3 rounded-2xl border-[1.5px] border-border bg-surface px-4 py-3.5 text-left transition-[border-color,scale] duration-200 hover:border-border-strong active:scale-[0.99]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sunken text-muted transition-colors group-hover:text-foreground">
              {v.ikon}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold leading-snug">{v.tittel}</span>
              <span className="truncate text-sm text-muted">{v.tekst}</span>
            </span>
            <ArrowRight
              size={16}
              className="shrink-0 text-faint transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-foreground"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
