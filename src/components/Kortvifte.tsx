"use client";

import { useState } from "react";
import { KORTSETT, type Kortsett } from "@/lib/kortsett";

// Tre flashcards i en bunke: de bakerste stikker opp så fagnavnet synes. Det
// øverste kan snus, og neste trykk kaster det til side og henter fram det neste.
// Kortene fyller plassen de får (se .kv i globals.css).
export function Kortvifte({ sett, className = "" }: { sett: Kortsett; className?: string }) {
  const kort = KORTSETT[sett];
  const [oppe, setOppe] = useState(0);
  const [snudd, setSnudd] = useState(false);
  // Kortet som ble kastet sist.
  const [kastet, setKastet] = useState<number | null>(null);

  const trykk = () => {
    if (!snudd) return setSnudd(true);
    setSnudd(false);
    setKastet(oppe);
    setOppe((oppe + 1) % kort.length);
  };
  const { fag, term, def } = kort[oppe];

  return (
    <div className={`kv ${className}`}>
      <div className="kv-rom">
        <button
          type="button"
          onClick={trykk}
          data-rort={kastet !== null || undefined}
          aria-label={snudd ? `Forklaring: ${def} Trykk for neste kort.` : `Flashcard. ${fag}: ${term}. Trykk for å snu.`}
          className="kv-bunke"
        >
          {kort.map((k, i) => {
            const plass = (i - oppe + kort.length) % kort.length;
            return (
              <span
                key={i}
                aria-hidden="true"
                className="kv-kort"
                data-plass={plass}
                data-kastet={kastet === i || undefined}
                style={{ "--tegn": k.term.length, "--fagtegn": k.fag.length } as React.CSSProperties}
              >
                <span className="kv-snu" data-snudd={(plass === 0 && snudd) || undefined}>
                  <span className="kv-flate">
                    <span className="kv-lapp kv-fag">{k.fag}</span>
                    <span lang="nb" className="kv-term">{k.term}</span>
                    <span className="kv-lapp kv-hint">Trykk for å snu</span>
                  </span>
                  <span className="kv-flate kv-bak">
                    <span className="kv-lapp">{k.term}</span>
                    <span lang="nb" className="kv-def">{k.def}</span>
                    <span className="kv-lapp kv-hint">Neste kort</span>
                  </span>
                </span>
              </span>
            );
          })}
        </button>
      </div>
    </div>
  );
}
