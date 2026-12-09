"use client";

import Link from "next/link";
import type { CSSProperties, PointerEvent } from "react";
import { ArrowRight } from "@/components/icons";
import { PremiumMerke } from "@/components/Las";
import { useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { METODER, METODE_AKSENT } from "@/lib/metoder";
import { usePomodoro } from "@/lib/pomodoro";

// På startsiden (natt-flaten), under egne notater: de tre studiemetodene som
// små lysende kort i hver metodes farge, i samme stil som kortene på /metoder.
// Hele overskriften er en lenke til /metoder, så eleven kan se metodene uten
// å velge én først. Uten Premium vises de likevel, med merket, og kortene går
// til prissiden.
export function MetoderInngang() {
  const { laster, premium } = useTilgang();
  const p = usePomodoro();
  const laast = !laster && !premium;

  // Kortet vipper litt etter pekeren, og et lys i metodens farge følger den
  // (.metodekort i globals.css).
  const folg = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const k = e.currentTarget;
    const r = k.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    k.style.setProperty("--mx", `${x * 100}%`);
    k.style.setProperty("--my", `${y * 100}%`);
    k.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
    k.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
  };
  const slipp = (e: PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--rx", "0deg");
  };

  return (
    <div className="mt-14 lg:mt-20 flex flex-col gap-6">
      <Link href="/metoder" className="group flex items-end justify-between gap-4 rounded-lg">
        <h2 className="flex flex-col gap-2 min-w-0">
          <span className="flex items-center gap-2.5 text-sm font-medium text-background/65">
            Studiemetoder
            {laast && <PremiumMerke />}
          </span>
          <span className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.05]">
            Tre måter å få stoffet til å sitte
          </span>
        </h2>
        <span className="shrink-0 inline-flex items-center gap-2 rounded-full border border-natt-linje px-4 py-2.5 text-sm font-semibold text-background/80 transition-colors duration-200 group-hover:bg-background group-hover:text-natt group-hover:border-background">
          <span className="hidden sm:inline">Se alle metodene</span>
          <span className="sm:hidden">Alle</span>
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </Link>

      <ul className="grid sm:grid-cols-3 gap-3 sm:gap-4">
        {METODER.map((m, i) => {
          const pagar = m.id === "pomodoro" && p;
          return (
            <li key={m.id} className="[perspective:1100px]">
              <Link
                href={laast ? abonnementHref(`/metoder/${m.id}`) : `/metoder/${m.id}`}
                onPointerMove={folg}
                onPointerLeave={slipp}
                style={{ "--aksent": METODE_AKSENT[m.id] } as CSSProperties}
                className="metodekort group relative h-full flex flex-col overflow-hidden rounded-[24px] border border-natt-linje bg-background/[0.03] px-5 pt-5 pb-6 sm:px-6 sm:pt-6 sm:pb-7"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-24 h-60 bg-[radial-gradient(closest-side,rgb(var(--aksent)/0.4),transparent)] opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                />
                <span aria-hidden="true" className="kort-lys pointer-events-none absolute inset-0" />

                <span className="relative flex items-center justify-between gap-3">
                  <span className="font-display text-sm font-semibold tabular-nums text-background/50">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="grid place-items-center size-9 rounded-full bg-background/10 text-background/75 transition-[background-color,color,translate] duration-200 group-hover:translate-x-0.5 group-hover:bg-[rgb(var(--aksent))] group-hover:text-natt">
                    <ArrowRight size={16} />
                  </span>
                </span>

                <span className="relative mt-8 sm:mt-12 font-display font-semibold text-4xl sm:text-[42px] leading-none tracking-[-0.035em]">
                  {m.navn}
                </span>
                <span className="relative mt-3 text-sm text-background/70 leading-snug">
                  {pagar ? (
                    <span className="inline-flex items-center gap-2 font-semibold text-[rgb(var(--aksent))]">
                      <span className="pomodoro-prikk size-2 rounded-full bg-[rgb(var(--aksent))]" aria-hidden="true" />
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
