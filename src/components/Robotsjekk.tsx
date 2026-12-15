"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { lagRobotsjekk, TURNSTILE_NOKKEL, type Sjekk } from "@/lib/robotsjekk";

export type Robot = {
  /** Beviset som sendes til Supabase som captchaToken. */
  hent: () => Promise<string | undefined>;
};

/**
 * Robotsjekken i et skjema (se lib/robotsjekk). Den går i bakgrunnen og synes
 * bare når Cloudflare vil at eleven skal krysse av i en boks. Med `vedBehov`
 * starter den først når beviset trengs.
 */
export function Robotsjekk({ ref, vedBehov = false }: { ref: React.Ref<Robot>; vedBehov?: boolean }) {
  const boks = useRef<HTMLDivElement>(null);
  const sjekk = useRef<Sjekk | null>(null);
  const [trykk, setTrykk] = useState(false);
  const [vist, setVist] = useState(false);

  useEffect(() => {
    if (!TURNSTILE_NOKKEL || !boks.current) return;
    const ny = lagRobotsjekk({
      nokkel: TURNSTILE_NOKKEL,
      boks: boks.current,
      bredde: boks.current.closest("form")?.clientWidth ?? 300,
      trengerTrykk: (ja) => {
        setTrykk(ja);
        if (ja) setVist(true);
      },
    });
    sjekk.current = ny;
    // Feiler det her, prøver hent() igjen når skjemaet sendes.
    if (!vedBehov) ny.start().catch(() => {});
    return () => {
      ny.stopp();
      sjekk.current = null;
    };
  }, [vedBehov]);

  useImperativeHandle(ref, () => ({ hent: async () => sjekk.current?.hent() }), []);

  if (!TURNSTILE_NOKKEL) return null;
  return (
    // Uten boks skal sjekken ikke lage luft mellom feltene. Er den først vist,
    // beholder den plassen sin, så den aldri legger seg over knappen.
    <div className={vist ? "flex flex-col gap-2.5" : "absolute"}>
      <p role="status" className={trykk ? "text-sm font-medium text-background/75" : "sr-only"}>
        {trykk ? "Kryss av i boksen for å vise at du ikke er en robot." : ""}
      </p>
      <div ref={boks} />
    </div>
  );
}
