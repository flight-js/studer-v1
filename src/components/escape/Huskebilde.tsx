import { useEffect, useState } from "react";
import { Lyspare } from "@/components/icons";
import { huskenokkel, huskesetning } from "@/lib/escape/huskesteder";
import type { Sted } from "@/lib/escape/kart";
import type { Ting } from "@/lib/escape/palass";

export type Huskekoblinger = Record<string, string>;

// Én liten fil per tema, hentet mens eleven ser introen. Feiler den, vises
// kortet uten huskebilde – spillet venter aldri på den.
export function useHuskekoblinger(temaId: string): Huskekoblinger {
  const [koblinger, sett] = useState<Huskekoblinger>({});
  useEffect(() => {
    let aktiv = true;
    fetch(`/escape/husk/${temaId.split(":").map(encodeURIComponent).join("/")}.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((k) => aktiv && sett(k))
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [temaId]);
  return koblinger;
}

export function Huskebilde({ sted, ting, koblinger }: { sted: Sted; ting: Ting; koblinger: Huskekoblinger }) {
  const nokkel = huskenokkel(ting.begrep);
  const setning = Object.hasOwn(koblinger, nokkel) ? huskesetning(sted.navn, koblinger[nokkel]) : null;
  if (!setning) return null;
  return (
    <p lang="nb" className="mt-2 flex items-start gap-2 text-[15px] leading-snug text-lampe">
      <Lyspare size={17} className="mt-0.5 shrink-0" />
      <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">
        <span className="sr-only">Huskebilde. </span>
        {setning}
      </span>
    </p>
  );
}
