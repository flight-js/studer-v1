"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PremiumMerke } from "@/components/Las";
import { useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { METODER } from "@/lib/metoder";
import { usePomodoro } from "@/lib/pomodoro";

// På startsiden (natt-flaten), under egne notater: de tre studiemetodene.
// Uten Premium vises de likevel, med merket; /metoder forklarer resten.
export function MetoderInngang() {
  const { laster, premium } = useTilgang();
  const p = usePomodoro();
  const laast = !laster && !premium;
  return (
    <div className="mt-14 lg:mt-20 flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-sm font-medium text-background/65">
          Studiemetoder
          {!laster && !premium && <PremiumMerke />}
        </h2>
        <Link href="/metoder" className="text-sm font-semibold text-background/75 hover:text-background">
          Hva er dette?
        </Link>
      </div>
      <ul className="grid sm:grid-cols-3 gap-x-8 border-t border-natt-linje">
        {METODER.map((m, i) => {
          const pagar = m.id === "pomodoro" && p;
          return (
            <li key={m.id} className="border-b border-natt-linje sm:border-b-0">
              <Link href={laast ? abonnementHref(`/metoder/${m.id}`) : `/metoder/${m.id}`} className="group flex flex-col gap-2 py-5 sm:py-7 rounded-lg">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold tabular-nums text-background/45">{String(i + 1).padStart(2, "0")}</span>
                  <ArrowRight size={16} className="text-background/40 transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-background" />
                </span>
                <span className="font-display font-semibold text-[26px] sm:text-3xl leading-none tracking-[-0.025em]">{m.navn}</span>
                <span className="text-sm text-background/70 leading-snug">
                  {pagar ? (
                    <span className="inline-flex items-center gap-2 font-semibold text-merke">
                      <span className="pomodoro-prikk size-2 rounded-full bg-merke" aria-hidden="true" />
                      {p.fase === "fokus" ? `Pågår · økt ${p.okt}` : "Pause nå"}
                    </span>
                  ) : (
                    m.kort
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
