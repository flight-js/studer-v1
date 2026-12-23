"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Kortvifte } from "@/components/Kortvifte";
import { Stigtittel } from "@/components/Stigtittel";
import type { Kortsett } from "@/lib/kortsett";

// Felles visninger for lasting, feil, tomme sider og innhold som krever innlogging.

export function Laster({ tekst = "Henter innhold" }: { tekst?: string }) {
  return (
    <div role="status" className="flex-1 flex flex-col items-center justify-center gap-4 py-24 text-muted">
      <span className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-border-strong animate-pulse"
            style={{ animationDelay: `${i * 160}ms` }}
          />
        ))}
      </span>
      <span className="text-sm">{tekst} …</span>
    </div>
  );
}

export const hovedknapp =
  "group trykk trykk-gul inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-merke px-6 text-[15px] font-semibold text-pa-merke hover:bg-merke-dark";
export const sideknapp =
  "trykk inline-flex min-h-13 items-center justify-center rounded-xl border-[1.5px] border-border-strong bg-surface px-6 text-[15px] font-semibold text-foreground";

export const Pil = () => (
  <ArrowRight size={17} className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
);

// Hel side med ett budskap: tre flashcards øverst (til høyre på store skjermer), så
// overskriften, én setning og knappene nederst, der tommelen er.
// natt: på de mørke flatene (.fs-natt), der tekstfargene er lyse.
export function Tilstandsside({
  kort,
  tittel,
  tekst,
  natt = false,
  children,
}: {
  kort: Kortsett;
  tittel: string;
  tekst: string;
  natt?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main
      id="innhold"
      // Kortet som kastes, går ut over kanten av skjermen.
      className="flex-1 w-full flex flex-col overflow-x-clip"
    >
      <div className="flex-1 w-full max-w-5xl mx-auto flex flex-col px-5 sm:px-8 pb-12 lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-10 lg:pb-0">
        <Kortvifte sett={kort} className="flex-1 min-h-56 lg:order-2 lg:h-full lg:min-h-[30rem]" />
        <div className="flex flex-col items-start pt-2 lg:py-16">
          <h1
            className={`max-w-full break-words font-semibold tracking-[-0.035em] text-balance ${
              tittel.length > 26
                ? "text-[clamp(34px,10vw,60px)] leading-[1.02]"
                : "text-[clamp(42px,12.4vw,76px)] leading-[0.98]"
            }`}
          >
            <Stigtittel>{tittel}</Stigtittel>
          </h1>
          <p
            className={`fv-inn mt-4 max-w-[40ch] text-[17px] sm:text-lg leading-relaxed ${natt ? "text-background/75" : "text-ink-soft"}`}
            style={{ "--i": 6 } as React.CSSProperties}
          >
            {tekst}
          </p>
          <div className="fv-inn mt-7 flex w-full flex-wrap gap-3" style={{ "--i": 9 } as React.CSSProperties}>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

export function Feil({
  tittel = "Noe gikk galt",
  tekst,
  kort = "nett",
  href = "/fag",
  lenketekst = "Til fagoversikten",
}: {
  tittel?: string;
  tekst: string;
  // «nett»: noe kunne ikke hentes, så det går an å prøve igjen.
  kort?: Kortsett;
  href?: string;
  lenketekst?: string;
}) {
  const provIgjen = kort === "nett";
  return (
    <Tilstandsside kort={kort} tittel={tittel} tekst={tekst}>
      {provIgjen && (
        <button type="button" onClick={() => window.location.reload()} className={hovedknapp}>
          Prøv igjen
        </button>
      )}
      <Link href={href} className={provIgjen ? sideknapp : hovedknapp}>
        {lenketekst}
        {!provIgjen && <Pil />}
      </Link>
    </Tilstandsside>
  );
}

export function KreverInnlogging({
  tittel = "Logg inn for å øve",
  tekst = "Med en gratis konto kan du øve med flashcards, quiz og sammendrag i alle fag.",
  kort = "ovinger",
  natt,
}: {
  tittel?: string;
  tekst?: string;
  kort?: Kortsett;
  natt?: boolean;
}) {
  const neste = typeof window === "undefined" ? "/fag" : window.location.pathname + window.location.search;
  const q = `?neste=${encodeURIComponent(neste)}`;
  return (
    <Tilstandsside kort={kort} tittel={tittel} tekst={tekst} natt={natt}>
      <Link href={`/registrer${q}`} className={`${hovedknapp} grow sm:grow-0`}>
        Lag gratis konto
        <Pil />
      </Link>
      <Link href={`/logg-inn${q}`} className={`${sideknapp} max-[359px]:w-full`}>
        Logg inn
      </Link>
    </Tilstandsside>
  );
}
