"use client";

import { AppBar } from "@/components/AppBar";
import { KreverAbonnement } from "@/components/Las";
import { Notatskjema } from "@/components/notater/Notatskjema";
import { KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";

// Nytt tema fra egne notater (skjemaet er components/notater/Notatskjema.tsx).
export default function NyttFraNotaterPage() {
  const { bruker, laster } = useAuth();
  const { laster: tilgangLaster, abonnement } = useTilgang();
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/notater" backLabel="Egne notater" />
      {laster || tilgangLaster ? (
        <Laster />
      ) : !bruker ? (
        <KreverInnlogging tittel="Logg inn for å øve med notatene dine" tekst="Du trenger en konto for å lage øvinger av egne notater." />
      ) : !abonnement ? (
        <KreverAbonnement tilbake="/notater" />
      ) : (
        <Notatskjema />
      )}
    </div>
  );
}
