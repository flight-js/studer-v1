"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Escape } from "@/components/escape/Escape";
import { Rute } from "@/components/escape/Rute";
import { Ovingstopp, useOvingsinnhold } from "@/components/Ovingsramme";
import { Feil, Laster } from "@/components/Tilstand";
import { erEgetTema } from "@/lib/egne";
import { supabaseApi } from "@/lib/escape/palass";
import { hentTema, REPETISJON } from "@/lib/pensum";

// Escape room (huskepalass) for et tema. Med ?rute: «Gå ruten», repetisjonen av
// palasset (lenket fra «I dag» på startsiden).
export default function EscapePage() {
  return (
    <div className="flex flex-col flex-1">
      <Suspense fallback={<Laster />}>
        <EscapeInnhold />
      </Suspense>
    </div>
  );
}

function EscapeInnhold() {
  const rute = useSearchParams().has("rute");
  const { id, data, tilstand, tilbake } = useOvingsinnhold("escape", hentTema, {
    premium: {
      tittel: "Escape room er med i Premium",
      tekst: "Lær begrepene i temaet med et huskepalass: legg dem på faste steder i Faraoens grav, se dem for deg, og husk hva som lå hvor for å komme deg ut.",
    },
  });
  if (tilstand || !data) {
    return (
      <>
        <Ovingstopp tilbake={tilbake} avsluttTekst="Avslutt escape room" />
        {tilstand}
      </>
    );
  }
  // Egne notater har ingen faste begreper å bygge et palass av, og
  // repetisjonstemaet er for stort til fire rom.
  if (erEgetTema(id) || data.slug === REPETISJON) {
    return (
      <>
        <Ovingstopp tilbake={tilbake} avsluttTekst="Tilbake" />
        <Feil
          tittel="Escape room finnes ikke her"
          tekst="Escape room bygger et huskepalass av begrepene i ett tema i et fag. Velg et tema for å spille."
          href={tilbake}
          lenketekst="Tilbake til temaet"
        />
      </>
    );
  }
  return rute ? (
    <Rute key={id} api={supabaseApi} temaId={id} temaNavn={data.navn} tilbake={tilbake} />
  ) : (
    <Escape key={id} api={supabaseApi} temaId={id} temaNavn={data.navn} tilbake={tilbake} />
  );
}
