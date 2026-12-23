"use client";

import Link from "next/link";
import { Close } from "@/components/icons";
import { KreverPremium } from "@/components/Las";
import { Feil, KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";
import { erEgetTema } from "@/lib/egne";
import { kreverPremium, temaHref } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";
import { useTemaId } from "@/lib/useTemaId";

// Felles for flashcards, quiz, miniprøve, sammendrag og formelmatch: henter
// innholdet for temaet i adressen, og viser innlogging, Premium, lasting og
// feil på samme måte. Øvingene er gratis for alle innloggede, men
// repetisjonen av hele faget og egne temaer er Premium – unntatt formelmatch
// og begrepmatch med hele faget (gratisIRepetisjon). Øvinger som alltid er
// Premium (miniprøven), sender med teksten til låsesiden (premium).
export function useOvingsinnhold<T>(
  navn: string,
  hent: (temaId: string) => Promise<T>,
  {
    gratisIRepetisjon = false,
    premium: alltidPremium,
  }: { gratisIRepetisjon?: boolean; premium?: { tittel: string; tekst: string } } = {}
) {
  const id = useTemaId();
  const { bruker } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  const krever = !!alltidPremium || (kreverPremium(id) && !(gratisIRepetisjon && !erEgetTema(id ?? "")));
  const apen = !krever || premium;
  const innhold = useHent(id && bruker && apen ? `${navn}:${id}:${bruker.id}` : null, () => hent(id!));
  const tilbake = id ? temaHref("/tema", id) : "/fag";

  let tilstand: React.ReactNode = null;
  if (!id) tilstand = <Feil tegn="sporsmal" tittel="Fant ikke temaet" tekst="Lenken mangler fag eller tema." />;
  else if (tilgangLaster) tilstand = <Laster />;
  else if (!bruker) tilstand = <KreverInnlogging />;
  else if (!apen)
    tilstand = alltidPremium ? (
      <KreverPremium tittel={alltidPremium.tittel} tekst={alltidPremium.tekst} tilbake={tilbake} />
    ) : erEgetTema(id) ? (
      <KreverPremium
        tittel="Egne notater er med i Premium"
        tekst="Med Premium lager Studer flashcards, quiz og miniprøver av notatene, bildene og dokumentene dine."
        tilbake="/"
        tilbakeTekst="Til startsiden"
      />
    ) : (
      <KreverPremium
        tittel="Repetisjon av hele faget er med i Premium"
        tekst="Øv på alt i faget på én gang før prøver og eksamen: flashcards, quiz og en lang miniprøve med skriveoppgaver rettet av KI."
        tilbake={tilbake}
      />
    );
  else if (innhold.feil) tilstand = <Feil tekst="Fikk ikke hentet innholdet. Sjekk nettet og prøv igjen." href={tilbake} lenketekst="Tilbake til temaet" />;
  else if (innhold.laster) tilstand = <Laster />;

  return { id: id!, data: innhold.data, tilstand, tilbake };
}

export function Ovingstopp({
  tilbake,
  avsluttTekst,
  children,
  hoyre,
  meny,
  bred,
}: {
  tilbake: string;
  avsluttTekst: string;
  children?: React.ReactNode;
  hoyre?: React.ReactNode;
  // Ytterst til høyre, for eksempel temavalget i repetisjonstemaet.
  meny?: React.ReactNode;
  bred?: boolean;
}) {
  return (
    <header className="dekk-topp sticky top-0 z-40 bg-background lg:bg-background/85 border-b border-border">
      <div className={`${bred ? "max-w-5xl" : "max-w-3xl"} mx-auto flex items-center gap-5 px-5 sm:px-8 h-16`}>
        <Link
          href={tilbake}
          aria-label={avsluttTekst}
          className="p-2 -ml-2 rounded-lg text-muted hover:text-foreground hover:bg-sunken transition-colors"
        >
          <Close size={20} />
        </Link>
        <div className="flex-1 min-w-0">{children}</div>
        {hoyre && (
          <div className="text-sm font-semibold text-muted tabular-nums whitespace-nowrap">{hoyre}</div>
        )}
        {meny && <div className="-mr-2.5 sm:mr-0">{meny}</div>}
      </div>
    </header>
  );
}
