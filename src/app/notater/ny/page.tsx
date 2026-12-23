"use client";

import { AppBar } from "@/components/AppBar";
import { KreverPremium } from "@/components/Las";
import { Notatskjema } from "@/components/notater/Notatskjema";
import { KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";

// Nytt tema fra egne notater (skjemaet er components/notater/Notatskjema.tsx).
// Egne notater er Premium – det er KI som leser notatene.
export default function NyttFraNotaterPage() {
  const { bruker, laster } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/notater" backLabel="Egne notater" />
      {laster || tilgangLaster ? (
        <Laster />
      ) : !bruker ? (
        <KreverInnlogging tittel="Logg inn for å øve med notatene dine" tekst="Ta bilde av notatene, så lager Studer øvinger av dem. Egne notater er med i Premium." kort="notater" />
      ) : !premium ? (
        <KreverPremium
          tittel="Øv med egne notater med Premium"
          tekst="Ta bilde av notatene, eller last opp PDF, Word eller PowerPoint. Studer lager flashcards, sammendrag, quiz og miniprøve av det."
          tilbake="/notater"
          tilbakeTekst="Tilbake"
        />
      ) : (
        <Notatskjema />
      )}
    </div>
  );
}
