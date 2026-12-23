"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { SporAi } from "@/components/AiHjelp";
import { AppBar } from "@/components/AppBar";
import { ArrowRight, Book, Lock, Mindmap } from "@/components/icons";
import { PremiumTilbud, useTilPremium } from "@/components/Las";
import { Sammendragtekst } from "@/components/ovinger/Sammendragtekst";
import { useOvingsinnhold } from "@/components/Ovingsramme";
import { Tankekart } from "@/components/Tankekart";
import { Laster, sideknapp } from "@/components/Tilstand";
import { Tips } from "@/components/Tips";
import { useAuth, useTilgang } from "@/lib/auth";
import { hentBegreper, hentFlashcards, hentSammendrag, hentTankekart, hentTema, temaHref } from "@/lib/pensum";
import { byggKart } from "@/lib/tankekart";
import { useHent } from "@/lib/useHent";
import { TIPS } from "@/lib/tips";

const hent = async (id: string) => {
  const [sammendrag, tema] = await Promise.all([hentSammendrag(id), hentTema(id)]);
  return { sammendrag, tema };
};

export default function SammendragPage() {
  return (
    <div className="flex flex-col flex-1">
      <Suspense fallback={<Laster />}>
        <Sammendrag />
      </Suspense>
    </div>
  );
}

function Sammendrag() {
  const { id, data, tilstand, tilbake } = useOvingsinnhold("sammendrag", hent);
  const [visning, setVisning] = useState<"tekst" | "kart">("tekst");
  const { bruker } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  const tilPremium = useTilPremium();
  // Tankekartet er Premium og hentes først når eleven åpner det. Forklaringene
  // til punktene finnes fra begrepene og flashcardene i samme tema.
  const kart = useHent(
    visning === "kart" && data && bruker && premium ? `tankekart:${id}:${bruker.id}` : null,
    async () => {
      const [rot, kort, begreper] = await Promise.all([
        hentTankekart(id),
        hentFlashcards(id).catch(() => []),
        hentBegreper(id).catch(() => []),
      ]);
      return byggKart(rot, {
        flashcards: kort.map((k) => ({ begrep: k.begrep, tekst: k.forklaring })),
        begreper: begreper.map((b) => ({ begrep: b.venstre, tekst: b.hoyre })),
      });
    }
  );

  return (
    <>
      <AppBar back={tilbake} backLabel={data ? data.tema.navn : "Tilbake"} />
      {tilstand ??
        (data && (
          <main id="innhold" className="px-5 sm:px-8 pt-10 pb-24 flex flex-col gap-10 max-w-5xl w-full mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 rise">
              <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-muted">{data.tema.fagNavn}</p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.05] hyphens-auto" lang="nb">
                  {data.tema.navn}
                </h1>
              </div>
              <div
                role="tablist"
                aria-label="Visning"
                className="flex gap-1 p-1 bg-sunken rounded-2xl w-fit shrink-0 print:hidden"
              >
                {(
                  [
                    ["tekst", "Sammendrag", <Book key="b" size={16} />],
                    ["kart", "Tankekart", <Mindmap key="m" size={16} />],
                  ] as const
                ).map(([verdi, navn, ikon]) => (
                  <button
                    key={verdi}
                    role="tab"
                    aria-selected={visning === verdi}
                    aria-controls={`panel-${verdi}`}
                    onClick={() => (verdi === "kart" && !tilgangLaster && !premium ? tilPremium() : setVisning(verdi))}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 ${
                      visning === verdi
                        ? "bg-surface text-foreground shadow-[0_1px_3px_rgba(60,48,30,0.12)]"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    {ikon}
                    {navn}
                    {verdi === "kart" && !tilgangLaster && !premium && (
                      <>
                        <Lock size={13} className="text-faint" />
                        <span className="sr-only">(Premium)</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {visning === "tekst" ? (
              <article id="panel-tekst" role="tabpanel" className="max-w-[68ch] rise-rask">
                <Sammendragtekst kilde={data.sammendrag} />
              </article>
            ) : (
              <section id="panel-kart" role="tabpanel" aria-label="Tankekart" className="rise-rask">
                {tilgangLaster ? (
                  <Laster />
                ) : !premium ? (
                  <PremiumTilbud
                    tittel="Tankekartet er med i Premium"
                    tekst={`Se hele «${data.tema.navn}» på ett blikk, trykk på et begrep for forklaringen og test deg selv gren for gren. Sammendraget, flashcardsene og quizen er gratis.`}
                  />
                ) : kart.feil ? (
                  <div className="flex flex-col items-start gap-5 border-t border-border-strong pt-6">
                    <p className="text-lg text-ink-soft">Fikk ikke hentet tankekartet. Sjekk nettet og prøv igjen.</p>
                    <button type="button" onClick={() => window.location.reload()} className={sideknapp}>
                      Prøv igjen
                    </button>
                  </div>
                ) : !kart.data ? (
                  <Laster />
                ) : (
                  <Tankekart key={id} kart={kart.data} temaId={id} temaNavn={data.tema.navn} intro={data.tema.intro} />
                )}
              </section>
            )}

            <div className="flex flex-wrap gap-3 pt-6 border-t border-border print:hidden">
              <Link
                href={temaHref("/flashcards", id)}
                className="group inline-flex items-center gap-2 bg-primary text-white px-5 py-3.5 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98]"
              >
                Øv med flashcards
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href={temaHref("/quiz", id)}
                className="inline-flex items-center border-[1.5px] border-border-strong px-5 py-3.5 rounded-xl text-sm font-semibold hover:border-foreground transition-[color,background-color,border-color,scale] active:scale-[0.98]"
              >
                Ta quizen
              </Link>
            </div>
          </main>
        ))}
      {data && <SporAi temaId={id} temaNavn={data.tema.navn} fagNavn={data.tema.fagNavn} />}
      {data && <Tips tips={TIPS.sammendrag} flytende />}
    </>
  );
}
