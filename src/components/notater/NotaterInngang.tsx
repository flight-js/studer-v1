"use client";

import Link from "next/link";
import { ChevronRight, Plus } from "@/components/icons";
import { PremiumMerke } from "@/components/Las";
import { useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { hentEgneTemaer } from "@/lib/egne";
import { temaHref } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";

// På startsiden (natt-flaten): «Øv med egne notater» og de to siste egne
// temaene. Vises ikke før funksjonen er slått på (migrasjonen er kjørt).
export function NotaterInngang({ brukerId }: { brukerId: string }) {
  const egne = useHent(`egne:${brukerId}`, hentEgneTemaer);
  // Egne notater er Premium. Uten Premium vises inngangen likevel, med merket,
  // og /notater forklarer hva Premium gir.
  const { laster, premium } = useTilgang();
  if (egne.laster || egne.feil || egne.data === null) return null;
  const siste = (egne.data ?? []).filter((t) => t.status === "klar").slice(0, 2);
  const antall = egne.data?.length ?? 0;

  return (
    <div className="mt-14 lg:mt-20 flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-sm font-medium text-background/65">
          Egne notater
          {!laster && !premium && <PremiumMerke />}
        </h2>
        {antall > 0 && (
          <Link href="/notater" className="text-sm font-semibold text-background/75 hover:text-background">
            Se alle ({antall})
          </Link>
        )}
      </div>
      <ul className="border-t border-natt-linje">
        <li className="border-b border-natt-linje">
          <Link href={!laster && !premium ? abonnementHref("/notater/ny") : "/notater/ny"} className="trykk-forelder group flex items-center justify-between gap-6 py-6 sm:py-7 rounded-lg">
            <span className="flex flex-col gap-2 min-w-0">
              <span className="font-display font-semibold text-[26px] leading-[1.08] sm:text-4xl tracking-[-0.025em]">
                Øv med dine egne notater
              </span>
              <span className="text-xs sm:text-sm text-background/70 max-w-[52ch]">
                Ta bilde av notatene eller last opp et dokument, så lager Studer flashcards, sammendrag, quiz og miniprøve av
                det.
              </span>
            </span>
            <span className="trykk trykk-gul shrink-0 inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold group-hover:bg-merke-dark">
              <Plus size={18} />
              <span className="hidden sm:inline">Last opp notater</span>
              <span className="sm:hidden">Last opp</span>
            </span>
          </Link>
        </li>
        {siste.map((t) => (
          <li key={t.id} className="border-b border-natt-linje">
            <Link href={temaHref("/tema", t.id)} className="group flex items-center justify-between gap-6 py-4 rounded-lg">
              <span className="flex flex-col gap-1 min-w-0">
                <span className="text-lg font-semibold break-words">{t.navn}</span>
                {t.fag && <span className="text-xs text-background/60">{t.fag}</span>}
              </span>
              <ChevronRight size={20} className="shrink-0 text-background/50 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
