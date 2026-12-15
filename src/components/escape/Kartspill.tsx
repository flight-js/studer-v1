"use client";

import { useSearchParams } from "next/navigation";
import { finnKart } from "@/lib/escape/kart";
import type { EscapeApi } from "@/lib/escape/palass";
import { Escape } from "./Escape";
import { Rute } from "./Rute";

export function Kartspill(props: {
  api: EscapeApi;
  temaId: string;
  temaNavn: string;
  tilbake: string;
}) {
  const valg = useSearchParams();
  const kart = finnKart(valg.get("kart"));
  const Spill = valg.has("rute") ? Rute : Escape;
  // Nytt kart starter med egen intro og egen forespørsel om palasset.
  return <Spill key={props.temaId + ":" + kart.id} {...props} kart={kart} />;
}
