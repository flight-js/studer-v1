"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { useAuth } from "@/lib/auth";

// Knappen fra en åpen pensumside til øvingene. Innloggede går rett dit; andre
// lager en gratis konto først og kommer så tilbake til samme sted. Siden er
// statisk, så knappen viser registreringen til innloggingen er sjekket.
export function Ovknapp({ til, tekst, className = "" }: { til: string; tekst: string; className?: string }) {
  const { bruker } = useAuth();
  const href = bruker ? til : `/registrer?neste=${encodeURIComponent(til)}`;
  return (
    <Link
      href={href}
      className={`group trykk trykk-gul inline-flex items-center justify-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-3.5 text-base font-semibold hover:bg-merke-dark ${className}`}
    >
      {tekst}
      <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}
