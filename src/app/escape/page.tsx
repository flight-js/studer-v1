"use client";

import { Suspense } from "react";
import { Kartspill } from "@/components/escape/Kartspill";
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
  const { id, data, tilstand, tilbake } = useOvingsinnhold("escape", hentTema, {
    premium: {
      tittel: "Escape room er med i Premium",
      tekst: "Velg et huskepalass og legg hvert begrep på et fast sted. Husk hva som lå hvor for å komme deg ut.",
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
          tegn="sporsmal"
          tittel="Escape room finnes ikke her"
          tekst="Escape room bygger et huskepalass av begrepene i ett tema i et fag. Velg et tema for å spille."
          href={tilbake}
          lenketekst="Tilbake til temaet"
        />
      </>
    );
  }
  return <Kartspill api={supabaseApi} temaId={id} temaNavn={data.navn} tilbake={tilbake} />;
}
