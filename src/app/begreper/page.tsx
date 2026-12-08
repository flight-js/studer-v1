"use client";

import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Koble } from "@/components/icons";
import { Formelmatch } from "@/components/ovinger/Formelmatch";
import { Ovingstopp, useOvingsinnhold } from "@/components/Ovingsramme";
import { Laster } from "@/components/Tilstand";
import { MINST, kanSpilles } from "@/lib/formelmatch";
import { REPETISJON, hentBegreper, temaHref, temaId as lagTemaId, type Formel } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";

// Begrepmatch: formelmatch med begreper. Et begrep kobles med en kort
// forklaring eller et synonym (laget av flashcardene). Gratis, også med
// begrepene fra hele faget (repetisjonstemaet).
export default function BegreperPage() {
  return (
    <div className="flex flex-col flex-1">
      <Suspense fallback={<Laster />}>
        <BegreperInnhold />
      </Suspense>
    </div>
  );
}

function BegreperInnhold() {
  const { id, data, tilstand, tilbake } = useOvingsinnhold("begreper", hentBegreper, { gratisIRepetisjon: true });
  if (tilstand || !data || !kanSpilles(data)) {
    return (
      <>
        <Ovingstopp tilbake={tilbake} avsluttTekst="Avslutt begrepmatch" />
        {tilstand ?? (data ? <ForFaBegreper temaId={id} begreper={data} tilbake={tilbake} /> : <Laster />)}
      </>
    );
  }
  return <Formelmatch key={id} modus="begrep" temaId={id} formler={data} tilbake={tilbake} />;
}

// Har temaet for få begreper til en runde (eller er de ikke laget ennå), kan
// eleven spille med begrepene fra hele faget i stedet – hvis faget har nok.
function ForFaBegreper({ temaId, begreper, tilbake }: { temaId: string; begreper: Formel[]; tilbake: string }) {
  const [fag, slug] = temaId.split(":");
  const repetisjon = lagTemaId(fag, REPETISJON);
  const erRepetisjon = slug === REPETISJON;
  const faget = useHent(erRepetisjon ? null : `begreper:${repetisjon}`, () => hentBegreper(repetisjon).catch(() => []));
  if (!erRepetisjon && faget.laster) return <Laster />;
  const medFaget = !erRepetisjon && kanSpilles(faget.data ?? []);

  const n = begreper.length;
  const tittel = n === 0 ? "Ingen begreper å koble her ennå" : "For få begreper til en runde";
  const tekst = erRepetisjon
    ? `Faget har ${n === 0 ? "ingen begreper" : n === 1 ? "bare ett begrep" : `bare ${n} begreper`} å koble ennå, og en runde trenger minst ${MINST}. Prøv flashcards i stedet.`
    : n === 0
      ? medFaget
        ? "Dette temaet har ingen begreper å koble ennå. Spill med begrepene fra hele faget i stedet."
        : "Dette temaet har ingen begreper å koble ennå. Prøv flashcards i stedet."
      : `Temaet har ${n === 1 ? "bare ett begrep" : `bare ${n} begreper`}, og en runde trenger minst ${MINST}. ${
          medFaget ? "Spill dem sammen med begrepene fra resten av faget." : "Prøv flashcards i stedet."
        }`;

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 px-5 py-24 text-center rise">
      <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-sunken text-muted" aria-hidden="true">
        <Koble size={26} />
      </span>
      <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">{tittel}</h1>
      <p className="text-ink-soft max-w-[44ch]">{tekst}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {medFaget ? (
          <Link
            href={temaHref("/begreper", repetisjon)}
            className="group trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-sm font-semibold hover:bg-primary-dark"
          >
            Begrepmatch med hele faget
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <Link
            href={temaHref("/flashcards", temaId)}
            className="group trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-sm font-semibold hover:bg-primary-dark"
          >
            Øv med flashcards
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
        <Link
          href={tilbake}
          className="inline-flex items-center gap-2 border-[1.5px] border-border-strong px-5 py-3 rounded-xl text-sm font-semibold hover:border-foreground transition-[color,background-color,border-color,scale] active:scale-[0.98]"
        >
          Tilbake til temaet
        </Link>
      </div>
    </div>
  );
}
