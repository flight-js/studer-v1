import Link from "next/link";
import { useState } from "react";
import { kortfarge } from "@/components/fag/Kortstokk";
import { Strek } from "@/components/fag/Strek";
import { ChevronRight } from "@/components/icons";
import { delbart } from "@/lib/fagvalg";

export type Fagrad = {
  id: string;
  href: string;
  navn: string;
  // Hvor mye som er gjennomgått. 0: ikke begynt.
  prosent: number;
  // Hele statusen, for skjermlesere: «10 temaer, 3 i gang».
  tekst: string;
  kommer: boolean;
};

// Kortet for ett trinn, tatt opp av bunken: trinnet øverst, og fagene på kortet.
// Fag man har begynt på, har en strek i stedet for skillelinja under.
export function Trinnkort({
  navn,
  nr,
  ditt,
  rader,
  antall,
  ankomst,
  bunkeHref,
  tilBunken,
  velg,
}: {
  navn: string;
  // Plassen i bunken, som bestemmer fargen.
  nr: number;
  ditt: boolean;
  // undefined mens fremdriften hentes. Den bestemmer rekkefølgen, så radene
  // kommer ikke før den er klar. Ellers ville de byttet plass.
  rader: Fagrad[] | undefined;
  antall: number;
  // inn = siden åpnes, kort = tatt opp av bunken, ellers står alt der (flytt.ts tar seg av resten).
  ankomst: "inn" | "kort" | "fly" | "ro";
  bunkeHref: string;
  tilBunken: () => void;
  velg: (id: string, rad: HTMLElement) => void;
}) {
  // Radene venter til kortet er på vei opp, men ikke når det var de vi ventet på.
  const [vent] = useState(rader ? (ankomst === "kort" ? 7 : 3) : 0);
  const stig = ankomst === "inn" || ankomst === "kort";
  return (
    <section aria-labelledby="trinn-navn" data-apent className="ks-papir ks-apent" style={kortfarge(nr, ditt)}>
      <span aria-hidden="true" data-kant className="ks-kant" />
      <span aria-hidden="true" data-kant className="ks-kant" />
      <div data-flate className="ks-flate" />

      <div data-topp data-ditt={ditt || undefined} className="ks-hode">
        <h1
          id="trinn-navn"
          data-navn
          tabIndex={-1}
          className="font-display text-[44px] sm:text-[60px] font-semibold leading-none tracking-[-0.035em] outline-none"
        >
          {navn}
        </h1>
        <Link
          href={bunkeHref}
          prefetch={false}
          data-innad
          data-tekst
          scroll={false}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            tilBunken();
          }}
          className="ks-bytt inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full pl-4 pr-3 text-sm font-semibold"
        >
          Bytt trinn
          <ChevronRight size={18} className="rotate-90" />
        </Link>
      </div>

      <ul aria-label={`Fag på ${navn}`} aria-busy={!rader} className="ks-liste">
        {rader
          ? rader.map((r, i) => (
              <li key={r.id} data-rute={r.id} className={stig ? "fv-inn" : ""} style={{ "--i": i + vent } as React.CSSProperties}>
                <Link
                  href={r.href}
                  prefetch={false}
                  data-innad
                  scroll={false}
                  aria-label={`${r.navn}, ${r.tekst}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    velg(r.id, e.currentTarget);
                  }}
                  className="fv-rute group flex h-full min-h-[3.75rem] items-center justify-between gap-4 rounded-lg py-3"
                >
                  <span data-navn lang="nb" className="min-w-0 break-words font-display text-[21px] sm:text-[22px] font-semibold leading-[1.15] tracking-[-0.015em]">
                    <span className="fs-merk">{delbart(r.navn)}</span>
                  </span>
                  <span data-tekst className="flex shrink-0 items-center gap-1.5 text-sm text-muted">
                    {r.kommer ? "Kommer snart" : r.prosent > 0 && <span className="font-semibold text-(--kort-tall)">{r.prosent} %</span>}
                    <ChevronRight size={18} className="-mr-1 text-faint transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </span>
                </Link>
                {r.prosent > 0 ? <Strek prosent={r.prosent} className="absolute inset-x-0 bottom-0" /> : <span aria-hidden="true" className="ks-skille" />}
              </li>
            ))
          : Array.from({ length: antall }, (_, i) => (
              <li key={i} aria-hidden="true" className="flex min-h-[3.75rem] items-center">
                <span className="h-5 animate-pulse rounded bg-sunken" style={{ width: `${46 + ((i * 17) % 30)}%` }} />
                <span className="ks-skille" />
              </li>
            ))}
      </ul>
    </section>
  );
}
