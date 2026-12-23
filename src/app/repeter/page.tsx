"use client";

import Link from "next/link";
import { useState } from "react";
import { Repeterrunde } from "@/components/ovinger/Repeterrunde";
import { Ovingstopp } from "@/components/Ovingsramme";
import { Feil, hovedknapp, KreverInnlogging, Laster, Pil, Tilstandsside } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";
import { hentRepetisjon } from "@/lib/minne";
import { useHent } from "@/lib/useHent";

// Repetisjonen som husker hva eleven kan, er med i gratisplanen.
export default function RepeterPage() {
  const { bruker } = useAuth();
  const { laster } = useTilgang();
  // Øker når eleven vil ta en runde til, så det hentes nytt.
  const [runde, setRunde] = useState(0);
  const innhold = useHent(bruker ? `repeter:${bruker.id}:${runde}` : null, hentRepetisjon);

  let tilstand: React.ReactNode = null;
  if (laster) tilstand = <Laster />;
  else if (!bruker) tilstand = <KreverInnlogging tittel="Logg inn for å repetere" tekst="Studer husker hva du bommet på, og tar det fram igjen når det er på tide." kort="repeter" />;
  else if (innhold.feil) tilstand = <Feil tekst="Fikk ikke hentet repetisjonen. Sjekk nettet og prøv igjen." href="/" lenketekst="Til startsiden" />;
  else if (innhold.laster) tilstand = <Laster tekst="Henter det du skal repetere" />;

  return (
    <div className="flex flex-col flex-1">
      {tilstand || !innhold.data ? (
        <>
          <Ovingstopp tilbake="/" avsluttTekst="Avslutt repetisjonen" />
          {tilstand}
        </>
      ) : innhold.data.elementer.length ? (
        <Repeterrunde
          key={runde}
          elementer={innhold.data.elementer}
          igjen={innhold.data.igjen}
          onFlere={() => setRunde((r) => r + 1)}
        />
      ) : (
        <>
          <Ovingstopp tilbake="/" avsluttTekst="Avslutt repetisjonen" />
          <Tilstandsside
            kort="repeter"
            tittel="Ingenting å repetere nå"
            tekst="Når du øver, husker Studer hva du kan og hva du bommer på. Det dukker opp her når det er på tide å ta det igjen."
          >
            <Link href="/fag" className={hovedknapp}>
              Velg noe å øve på
              <Pil />
            </Link>
          </Tilstandsside>
        </>
      )}
    </div>
  );
}
