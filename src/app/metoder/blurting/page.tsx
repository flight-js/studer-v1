"use client";

import { Suspense, useState } from "react";
import { Blurting } from "@/components/metoder/Blurting";
import { Metoderamme } from "@/components/metoder/Metoderamme";
import { Oppsett, type Valg } from "@/components/metoder/Oppsett";
import { Laster } from "@/components/Tilstand";
import { klarIgjen, metode, nar, useBlurtresultater } from "@/lib/metoder";

export default function BlurtingPage() {
  return (
    <Suspense fallback={<Laster />}>
      <Innhold />
    </Suspense>
  );
}

function Innhold() {
  const [valg, setValg] = useState<Valg | null>(null);
  const resultater = useBlurtresultater();
  return (
    <Metoderamme id="blurting" oppsett={!valg}>
      {valg ? (
        <Blurting fagId={valg.fagId} fagNavn={valg.fagNavn} temaer={valg.temaer} />
      ) : (
        <Oppsett
          passerFag={metode("blurting").passerFag}
          tittel="Hvilket fag vil du blurte?"
          knapp={(n) => `Start blurting · ${n} ${n === 1 ? "tema" : "temaer"}`}
          onStart={(v) => {
            setValg(v);
            window.scrollTo({ top: 0 });
          }}
          merknad={(id) => {
            const r = resultater[id];
            if (!r) return null;
            return (
              <span className="flex flex-col items-end text-xs leading-tight">
                <span className={`font-semibold tabular-nums ${r.beste >= 85 ? "text-success-ink" : "text-ink-soft"}`}>{r.sist} %</span>
                <span className={klarIgjen(r) ? "font-semibold text-primary" : "text-muted"}>{klarIgjen(r) ? "Klar igjen" : nar(r.dato)}</span>
              </span>
            );
          }}
        />
      )}
    </Metoderamme>
  );
}
