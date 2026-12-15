import { Lyspare } from "@/components/icons";
import { huskebilde } from "@/lib/escape/huskebilde";
import type { Sted } from "@/lib/escape/kart";
import type { Ting } from "@/lib/escape/palass";

export function Huskebilde({ sted, ting }: { sted: Sted; ting: Ting }) {
  return (
    <p lang="nb" className="mt-2 flex items-start gap-2 text-[15px] leading-snug text-lampe">
      <Lyspare size={17} className="mt-0.5 shrink-0" />
      <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">
        <span className="sr-only">Huskebilde. </span>
        {huskebilde(sted, ting)}
      </span>
    </p>
  );
}
