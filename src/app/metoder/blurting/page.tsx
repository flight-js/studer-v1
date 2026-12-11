"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Blurting } from "@/components/metoder/Blurting";
import { Metoderamme } from "@/components/metoder/Metoderamme";
import { Oppsett, startOkt, tilTemaene, useValg } from "@/components/metoder/Oppsett";
import { Laster } from "@/components/Tilstand";
import { klarIgjen, metode, nar, useBlurtresultater } from "@/lib/metoder";
import { useOktStartet, useOktvakt, useStegside } from "@/lib/oktsteg";

export default function BlurtingPage() {
  return (
    <Suspense fallback={<Laster />}>
      <Innhold />
    </Suspense>
  );
}

// Skjermbildene står i adressen: ?fag (temavalg) → &temaer&okt=1 (les) →
// &skriv=1 (skrivearket, rettingen og resultatet). Hvert er et steg i
// historikken (lib/oktsteg).
function Innhold() {
  const params = useSearchParams();
  const fag = params.get("fag");
  const slugs = params.get("temaer")?.split(",").filter(Boolean) ?? [];
  const iOkt = !!fag && slugs.length > 0 && params.get("okt") === "1";
  const skriv = iOkt && params.get("skriv") === "1";
  const rang = !fag ? 0 : !iOkt ? 1 : skriv ? 3 : 2;
  const resultater = useBlurtresultater();

  useStegside(rang, () => {
    const p = new URLSearchParams(window.location.search);
    const uten = (...k: string[]) => {
      const q = new URLSearchParams(p);
      k.forEach((n) => q.delete(n));
      return `?${q}`;
    };
    if (rang === 3) return [{ rang: 1, url: uten("okt", "skriv") }, { rang: 2, url: uten("skriv") }];
    if (rang === 2) return [{ rang: 1, url: uten("okt") }];
    return [];
  });
  const [startet, setStartet] = useOktStartet(iOkt);
  useOktvakt(
    startet
      ? {
          tittel: "Avslutte blurtingen?",
          tekst: "Temaene du har fått rettet, er lagret. Det du skriver nå, blir ikke rettet.",
          sti: "/metoder/blurting",
          grense: 0,
          ut: true,
        }
      : null
  );
  const { valg, laster } = useValg(iOkt ? fag : null, slugs);

  return (
    <Metoderamme id="blurting" oppsett={!iOkt}>
      {iOkt ? (
        valg ? (
          <Blurting
            fagId={valg.fagId}
            fagNavn={valg.fagNavn}
            temaer={valg.temaer}
            skriv={skriv}
            onFerdig={() => setStartet(false)}
          />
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
          passerFag={metode("blurting").passerFag}
          tittel="Hvilket fag vil du blurte?"
          knapp={(n) => `Start blurting · ${n} ${n === 1 ? "tema" : "temaer"}`}
          onStart={(v) => startOkt(v)}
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
