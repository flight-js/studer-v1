import Link from "next/link";
import { Strek } from "@/components/fag/Strek";
import { delbart } from "@/lib/fagvalg";

export type Oppslag = {
  id: string;
  href: string;
  navn: string;
  // Hvor mye som er gjennomgått. Uten: ingen strek (trinnene).
  prosent?: number;
  tekst: string;
};

// Fagene (eller trinnene) som et register: navnet stort, og en strek
// under dem man har begynt på.
// stig: rutene kommer etter hverandre. Av når man kommer tilbake fra et fag –
// da er det fly() i flytt.ts som flytter dem.
export function Fagregister({
  navn,
  oppslag,
  stor = false,
  stig,
  velg,
}: {
  navn: string;
  oppslag: Oppslag[];
  // Trinnene: få oppslag med korte navn, så de kan være store.
  stor?: boolean;
  stig: boolean;
  velg: (id: string, el: HTMLElement) => void;
}) {
  return (
    <ul aria-label={navn} className="grid grid-cols-2 lg:grid-cols-3 gap-x-5 sm:gap-x-10">
      {oppslag.map((o, i) => (
        <li
          key={o.id}
          data-rute={o.id}
          className={`border-t border-border-strong ${stig ? "fv-inn" : ""}`}
          style={{ "--i": i } as React.CSSProperties}
        >
          <Link
            href={o.href}
            prefetch={false}
            data-innad
            scroll={false}
            aria-label={`${o.navn}, ${o.tekst}`}
            onClick={(e) => {
              // Nytt vindu og lignende styrer nettleseren selv.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              velg(o.id, e.currentTarget);
            }}
            className="fv-rute group flex h-full flex-col rounded-lg pt-3.5 pb-5 sm:pt-4 sm:pb-7"
          >
            <span
              data-navn
              lang="nb"
              className={`block w-fit max-w-full break-words font-display font-semibold leading-[1.12] ${
                stor ? "text-[31px] sm:text-[40px] tracking-[-0.025em]" : "text-[21px] sm:text-[26px] tracking-[-0.015em]"
              }`}
            >
              <span className="fs-merk">{delbart(o.navn)}</span>
            </span>
            <span data-tekst className="mt-1.5 text-[13px] sm:text-sm text-muted tabular-nums">{o.tekst}</span>
            {o.prosent !== undefined && <Strek prosent={o.prosent} className="mt-2.5" />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
