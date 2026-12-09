"use client";

import { Suspense, useState } from "react";
import { Feynman } from "@/components/metoder/Feynman";
import { Metoderamme } from "@/components/metoder/Metoderamme";
import { Oppsett, type Valg } from "@/components/metoder/Oppsett";
import { metode } from "@/lib/metoder";
import { Laster } from "@/components/Tilstand";

export default function FeynmanPage() {
  return (
    <Suspense fallback={<Laster />}>
      <Innhold />
    </Suspense>
  );
}

function Innhold() {
  const [valg, setValg] = useState<Valg | null>(null);
  return (
    <Metoderamme id="feynman" oppsett={!valg}>
      {valg ? (
        <Feynman fagId={valg.fagId} fagNavn={valg.fagNavn} temaer={valg.temaer} />
      ) : (
        <Oppsett
          passerFag={metode("feynman").passerFag}
          tittel="Hvilket fag vil du forklare?"
          knapp={(n) => `Velg begrep · ${n} ${n === 1 ? "tema" : "temaer"}`}
          onStart={(v) => {
            setValg(v);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </Metoderamme>
  );
}
