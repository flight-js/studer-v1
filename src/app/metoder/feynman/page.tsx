"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Feynman } from "@/components/metoder/Feynman";
import { Metoderamme } from "@/components/metoder/Metoderamme";
import { Oppsett, startOkt, tilTemaene, useValg } from "@/components/metoder/Oppsett";
import { metode } from "@/lib/metoder";
import { useOktStartet, useOktvakt, useStegside } from "@/lib/oktsteg";
import { Laster } from "@/components/Tilstand";

export default function FeynmanPage() {
  return (
    <Suspense fallback={<Laster />}>
      <Innhold />
    </Suspense>
  );
}

// Skjermbildene står i adressen: ?fag (temavalg) → &temaer&okt=1 (begrepene)
// → &begrep (forklaringen). Hvert er et steg i historikken (lib/oktsteg).
function Innhold() {
  const params = useSearchParams();
  const fag = params.get("fag");
  const slugs = params.get("temaer")?.split(",").filter(Boolean) ?? [];
  const iOkt = !!fag && slugs.length > 0 && params.get("okt") === "1";
  const begrep = iOkt ? params.get("begrep") : null;
  const rang = !fag ? 0 : !iOkt ? 1 : begrep ? 3 : 2;

  useStegside(rang, () => {
    const p = new URLSearchParams(window.location.search);
    const uten = (...k: string[]) => {
      const q = new URLSearchParams(p);
      k.forEach((n) => q.delete(n));
      return `?${q}`;
    };
    if (rang === 3) return [{ rang: 1, url: uten("okt", "begrep") }, { rang: 2, url: uten("begrep") }];
    if (rang === 2) return [{ rang: 1, url: uten("okt") }];
    return [];
  });
  const [startet] = useOktStartet(iOkt);
  useOktvakt(
    startet
      ? {
          tittel: "Avslutte Feynman-økta?",
          tekst: "Begrepene du har forklart, er lagret, og vises som forklart neste gang.",
          sti: "/metoder/feynman",
          grense: 0,
          ut: true,
        }
      : null
  );
  const { valg, laster } = useValg(iOkt ? fag : null, slugs);

  return (
    <Metoderamme id="feynman" oppsett={!iOkt}>
      {iOkt ? (
        valg ? (
          <Feynman fagId={valg.fagId} fagNavn={valg.fagNavn} temaer={valg.temaer} begrep={begrep} />
        ) : laster ? (
          <Laster />
        ) : (
          <div className="px-5 py-16 flex flex-col items-center gap-4 text-center">
            <p className="text-danger-ink">Fant ikke temaene. Sjekk nettet, eller velg temaer på nytt.</p>
            <button type="button" onClick={tilTemaene} className="text-sm font-semibold text-primary hover:text-primary-dark">
              Velg temaer på nytt
            </button>
          </div>
        )
      ) : (
        <Oppsett
          passerFag={metode("feynman").passerFag}
          tittel="Hvilket fag vil du forklare?"
          knapp={(n) => `Velg begrep · ${n} ${n === 1 ? "tema" : "temaer"}`}
          onStart={(v) => startOkt(v)}
        />
      )}
    </Metoderamme>
  );
}
