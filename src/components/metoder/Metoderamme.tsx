"use client";

import { useState } from "react";
import { AppBar } from "@/components/AppBar";
import { KreverPremium } from "@/components/Las";
import { MetodeIntro } from "@/components/metoder/MetodeIntro";
import { KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";
import { metode, useIntroSkjult, type MetodeId } from "@/lib/metoder";

// Felles for /metoder/pomodoro, /metoder/blurting og /metoder/feynman:
// innlogging og Premium (alle tre metodene er Premium), og introen «Slik virker
// det» første gang – til eleven krysser av for «Ikke vis igjen».
// oppsett: mens eleven velger fag og temaer vises topplinjen med «Slik virker
// det»; under selve økta har øvingen sin egen topplinje.
export function Metoderamme({
  id,
  oppsett,
  children,
}: {
  id: MetodeId;
  oppsett: boolean;
  children: React.ReactNode;
}) {
  const { bruker, laster } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  const m = metode(id);
  const skjult = useIntroSkjult(id);
  // null: følg «Ikke vis igjen». true/false: eleven har åpnet eller lukket den.
  const [valgt, setIntro] = useState<boolean | null>(null);
  const intro = premium && (valgt ?? !skjult);

  const topp = (
    <AppBar back="/metoder" backLabel="Studiemetoder">
      {premium && (
        <button
          type="button"
          onClick={() => setIntro(true)}
          className="inline-flex px-3 py-2 rounded-lg text-sm font-semibold text-ink-soft hover:text-foreground hover:bg-sunken transition-colors"
        >
          Slik virker det
        </button>
      )}
    </AppBar>
  );

  let innhold: React.ReactNode;
  if (laster || tilgangLaster) innhold = <Laster />;
  else if (!bruker)
    innhold = <KreverInnlogging tittel={`Logg inn for å bruke ${m.navn}`} tekst="Studiemetodene er med i Premium." tegn="timeglass" />;
  else if (!premium)
    innhold = (
      <KreverPremium
        tittel={`${m.navn} er med i Premium`}
        tekst={m.kort}
        tilbake="/metoder"
        tilbakeTekst="Til studiemetodene"
      />
    );
  else innhold = null;

  if (innhold || oppsett) {
    return (
      <div className="flex flex-col flex-1">
        {topp}
        {innhold ?? (
          <main id="innhold" className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16 flex-1">
            {children}
          </main>
        )}
        {intro && !innhold && (
          <MetodeIntro
            metode={m}
            onLukk={() => setIntro(false)}
            handling={(lukk) => (
              <button
                type="button"
                onClick={lukk}
                className="trykk trykk-blaa inline-flex items-center justify-center rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark"
              >
                Kom i gang
              </button>
            )}
          />
        )}
      </div>
    );
  }
  return <div className="flex flex-col flex-1">{children}</div>;
}
