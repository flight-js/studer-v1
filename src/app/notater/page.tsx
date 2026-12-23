"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppBar } from "@/components/AppBar";
import { Bunnlenker } from "@/components/Bunnlenker";
import { ArrowRight, Bilde, ChevronRight, Dokument, Kamera, Notater } from "@/components/icons";
import { KreverPremium } from "@/components/Las";
import { KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth, useTilgang } from "@/lib/auth";
import { hentEgneTemaer, type EgetTemaKort } from "@/lib/egne";
import { prosentGjennomgatt, temaHref } from "@/lib/pensum";

// Egne notater: temaene Studer har laget av elevens notater, og knappen for å
// lage et nytt. Spør på nytt hvert fjerde sekund mens et tema lages.
export default function NotaterPage() {
  const { bruker, laster } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/" backLabel="Hjem" />
      {laster || tilgangLaster ? (
        <Laster />
      ) : !bruker ? (
        <KreverInnlogging tittel="Logg inn for å øve med notatene dine" tekst="Ta bilde av notatene, så lager Studer øvinger av dem. Egne notater er med i Premium." kort="notater" />
      ) : !premium ? (
        <KreverPremium
          tittel="Øv med egne notater med Premium"
          tekst="Ta bilde av notatene, eller last opp PDF, Word eller PowerPoint. Studer lager flashcards, sammendrag, quiz og miniprøve av det."
          tilbake="/"
          tilbakeTekst="Til startsiden"
        />
      ) : (
        <Oversikt />
      )}
    </div>
  );
}

function Oversikt() {
  const [temaer, setTemaer] = useState<EgetTemaKort[] | null>(null);
  const [feil, setFeil] = useState(false);
  const [avslatt, setAvslatt] = useState(false);
  const lager = temaer?.some((t) => t.status === "lager");

  useEffect(() => {
    let aktiv = true;
    let tidtaker: number | undefined;
    const hent = async () => {
      try {
        const liste = await hentEgneTemaer();
        if (!aktiv) return;
        if (!liste) {
          setAvslatt(true);
          return;
        }
        setTemaer(liste);
        if (liste.some((t) => t.status === "lager")) tidtaker = window.setTimeout(hent, 4000);
      } catch {
        if (aktiv) setFeil(true);
      }
    };
    void hent();
    return () => {
      aktiv = false;
      window.clearTimeout(tidtaker);
    };
  }, [lager]);

  return (
    <main id="innhold" className="flex-1 flex flex-col">
      <div className="max-w-4xl w-full mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-24 flex flex-col gap-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 rise">
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1]">Egne notater</h1>
            <p className="text-lg text-ink-soft max-w-[46ch]">
              Ta bilde av notatene eller last opp et dokument, så lager Studer flashcards, sammendrag, quiz og miniprøve av
              det. Bare du ser temaene dine.
            </p>
          </div>
          <Link
            href="/notater/ny"
            className="trykk trykk-blaa group shrink-0 w-fit inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 text-sm font-semibold hover:bg-primary-dark"
          >
            Nytt fra notater
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {avslatt ? (
          <p className="text-ink-soft">Egne notater er ikke slått på ennå. Kom tilbake snart!</p>
        ) : feil ? (
          <p className="text-danger-ink">Fikk ikke hentet temaene dine. Sjekk nettet og prøv igjen.</p>
        ) : !temaer ? (
          <div className="border-t border-border" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="border-b border-border py-6 flex flex-col gap-2">
                <span className="h-5 w-1/2 rounded bg-sunken animate-pulse" />
                <span className="h-3 w-1/4 rounded bg-sunken animate-pulse" />
              </div>
            ))}
          </div>
        ) : temaer.length === 0 ? (
          <Tomt />
        ) : (
          <ul className="border-t border-border">
            {temaer.map((t) => (
              <Rad key={t.id} tema={t} />
            ))}
          </ul>
        )}
      </div>
      <footer className="max-w-4xl w-full mx-auto px-5 sm:px-8 pb-12">
        <Bunnlenker className="pt-8 border-t border-border" />
      </footer>
    </main>
  );
}

const dato = (iso: string) => new Date(iso).toLocaleDateString("nb-NO", { day: "numeric", month: "long" });

function Rad({ tema: t }: { tema: EgetTemaKort }) {
  const pst = prosentGjennomgatt(t.fremdrift);
  return (
    <li className="border-b border-border">
      <Link href={temaHref("/tema", t.id)} className="group flex items-center gap-4 py-5 sm:py-6 rounded-lg">
        <span className="size-11 shrink-0 rounded-xl bg-primary-tint text-primary inline-flex items-center justify-center" aria-hidden="true">
          <Notater size={20} />
        </span>
        <span className="flex-1 min-w-0 flex flex-col gap-1">
          <span className="text-lg font-semibold leading-snug break-words">{t.navn}</span>
          <span className="text-sm text-muted">
            {[t.fag, dato(t.opprettet)].filter(Boolean).join(" · ")}
          </span>
        </span>
        {t.status === "lager" ? (
          <span className="shrink-0 inline-flex items-center gap-2 rounded-full bg-primary-tint text-primary px-3 py-1 text-xs font-semibold">
            <span className="size-1.5 rounded-full bg-primary notat-puls" aria-hidden="true" />
            Lages
          </span>
        ) : t.status === "feil" ? (
          <span className="shrink-0 rounded-full bg-danger-tint text-danger-ink px-3 py-1 text-xs font-semibold">Feilet</span>
        ) : (
          <span className="shrink-0 text-sm font-semibold tabular-nums text-muted">{pst} %</span>
        )}
        <ChevronRight size={20} className="shrink-0 text-faint transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </li>
  );
}

// Før eleven har laget noe: hva det er, i tre steg.
function Tomt() {
  const steg = [
    { ikon: <Kamera size={22} />, tittel: "Ta bilde eller last opp", tekst: "Notater, et utdrag fra boka, tavla, en PDF eller et Word-dokument." },
    { ikon: <Dokument size={22} />, tittel: "Studer leser det", tekst: "Begrepene blir flashcards, og resten blir sammendrag og tankekart." },
    { ikon: <Bilde size={22} />, tittel: "Øv som vanlig", tekst: "Quiz, miniprøve med retting, og formelmatch når det er formler." },
  ];
  return (
    <ol className="grid sm:grid-cols-3 gap-4">
      {steg.map((s, i) => (
        <li key={s.tittel} className="rise rounded-2xl border border-border bg-surface p-5 flex flex-col gap-3" style={{ animationDelay: `${80 + i * 70}ms` }}>
          <span className="size-11 rounded-xl bg-primary-tint text-primary inline-flex items-center justify-center" aria-hidden="true">
            {s.ikon}
          </span>
          <span className="text-xs font-semibold text-muted tabular-nums">{i + 1}</span>
          <span className="text-lg font-semibold leading-snug">{s.tittel}</span>
          <span className="text-sm text-ink-soft">{s.tekst}</span>
        </li>
      ))}
    </ol>
  );
}
