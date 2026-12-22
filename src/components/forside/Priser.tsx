"use client";

import Link from "next/link";
import { useState } from "react";
import { Bryter } from "@/components/forside/Bryter";
import { Check } from "@/components/icons";
import { ARLIG_SPARING, FORDELER, GRATIS_FORDELER, PRIS, PROVEDAGER, type Plan } from "@/lib/priser";

// Prisene på forsiden: Gratis og Premium side om side. Premium har en bryter
// for måned eller år, så fordelene bare står én gang. Prisen etter
// prøveperioden står rett under knappen.

const VALG: { id: Plan; navn: string }[] = [
  { id: "maned", navn: "Måned" },
  { id: "ar", navn: "År" },
];

export function Priser() {
  const [plan, setPlan] = useState<Plan>("ar");
  const ar = plan === "ar";
  return (
    <div data-vis-gruppe className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 lg:gap-5">
      <div data-vis className="rounded-3xl p-7 sm:p-9 flex flex-col gap-7 bg-surface border border-border">
        <h3 className="text-2xl font-semibold tracking-[-0.01em] min-h-11 flex items-center">Gratis</h3>
        <div className="flex flex-col gap-1.5">
          <span className="font-display text-6xl font-semibold tracking-[-0.03em] leading-none tabular-nums">0 kr</span>
          <span className="text-[15px] text-muted">For alltid, uten kort</span>
        </div>
        <Fordeler liste={GRATIS_FORDELER} />
        <Link
          href="/registrer"
          className="mt-auto text-center px-4 py-4 rounded-xl font-semibold bg-foreground text-background transition-[opacity,scale] duration-200 hover:opacity-85 active:scale-[0.98]"
        >
          Lag gratis konto
        </Link>
      </div>

      <div data-vis className="fs-natt rounded-3xl p-7 sm:p-9 flex flex-col gap-7 bg-natt shadow-lift">
        <div className="flex items-center justify-between gap-4 min-h-11">
          <h3 className="text-2xl font-semibold tracking-[-0.01em]">Premium</h3>
          <Bryter
            navn="Betal per måned eller år"
            valg={VALG}
            valgt={ar ? 1 : 0}
            velg={(i) => setPlan(VALG[i].id)}
            className="grid grid-cols-2"
            knapp="min-h-9 px-4"
          />
        </div>
        <div aria-live="polite" className="flex flex-col gap-1.5">
          <span key={plan} className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2">
            <span className="font-display text-6xl font-semibold tracking-[-0.03em] leading-none tabular-nums">
              <span className="sr-only">{PRIS[plan]} kr</span>
              <span aria-hidden="true">
                {[...`${PRIS[plan]} kr`].map((tegn, i) => (
                  <span key={i} className="siffer-maske">
                    <span className="siffer" style={{ animationDelay: `${i * 45}ms` }}>
                      {tegn === " " ? "\u00a0" : tegn}
                    </span>
                  </span>
                ))}
              </span>
            </span>
            <span className="text-[15px] text-background/65">{ar ? "i året" : "i måneden"}</span>
            {ar && (
              <span className="fs-ikon self-center rounded-md bg-merke text-pa-merke px-2 py-1 text-xs font-semibold">
                Spar {ARLIG_SPARING} kr
              </span>
            )}
          </span>
          <span className="text-[15px] text-background/65">
            {ar ? `Rundt ${Math.round(PRIS.ar / 12)} kr i måneden` : "Betal måned for måned"}
          </span>
        </div>
        <div className="flex flex-col gap-3.5">
          <p className="text-[15px] font-semibold">Alt i Gratis, og:</p>
          <Fordeler liste={FORDELER} mork />
        </div>
        <div className="mt-auto flex flex-col gap-3">
          <Link
            href={`/abonnement?plan=${plan}`}
            className="trykk trykk-gul bg-merke text-pa-merke hover:bg-merke-dark text-center px-4 py-4 rounded-xl font-semibold"
          >
            Prøv gratis i {PROVEDAGER} dager
          </Link>
          <p className="text-sm leading-relaxed text-background/60">
            Deretter {PRIS[plan]} kr {ar ? "i året" : "i måneden"}. Avslutter du før prøveperioden er over, betaler du
            ingenting.
          </p>
        </div>
      </div>
    </div>
  );
}

function Fordeler({ liste, mork = false }: { liste: string[]; mork?: boolean }) {
  return (
    <ul
      className={`grid gap-x-8 gap-y-3 text-[15px] leading-snug ${mork ? "sm:grid-cols-2 text-background/80" : "text-ink-soft"}`}
    >
      {liste.map((f) => (
        <li key={f} className="flex items-start gap-2.5">
          <Check size={17} className={`shrink-0 mt-0.5 ${mork ? "text-merke" : "text-faint"}`} />
          {f}
        </li>
      ))}
    </ul>
  );
}
