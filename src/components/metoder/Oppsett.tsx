"use client";

import { gsap } from "gsap";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avkrysning } from "@/components/Avkrysning";
import { ArrowRight, ChevronLeft } from "@/components/icons";
import { Laster } from "@/components/Tilstand";
import { useAuth } from "@/lib/auth";
import { adresse, byttTil, gaaFram, tilbakeTil } from "@/lib/oktsteg";
import { reduserBevegelse } from "@/lib/feiring";
import { REPETISJON, hentKatalog, hentSisteTemaer, hentTemaer, type TemaKort } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";

export type Valg = { fagId: string; fagNavn: string; temaer: TemaKort[] };

// Skjermbildene i hver studiemetode (rang i lib/oktsteg): fagvalg 0,
// temavalg 1, økta 2 og (Feynman: begrepet, Blurting: skrivearket) 3.

// Start økta fra temavalget: temaene lagres i temavalget sin oppføring (så
// tilbake og «Bytt» viser dem krysset av), og økta legges oppå.
export function startOkt(v: Valg, okt: Record<string, string | null> = { okt: "1" }) {
  byttTil(adresse({ temaer: v.temaer.map((t) => t.slug).join(",") }), 1);
  gaaFram(adresse(okt), 2);
  window.scrollTo({ top: 0 });
}

// Fra økta tilbake til temavalget eller fagvalget (knappene «Bytt»).
export function tilTemaene() {
  tilbakeTil(1, adresse({ okt: null, begrep: null, skriv: null }));
  window.scrollTo({ top: 0 });
}
export function tilFagene() {
  tilbakeTil(0, adresse({ fag: null, temaer: null, okt: null, begrep: null, skriv: null }));
  window.scrollTo({ top: 0 });
}

// Økta etter en ny innlasting: valget hentes fra adressen.
export function useValg(fagId: string | null, slugs: string[]) {
  const katalog = useHent("katalog", hentKatalog);
  const temaer = useHent(fagId ? `temaer:${fagId}` : null, () => hentTemaer(fagId!));
  const fag = katalog.data?.flatMap((t) => t.fag).find((f) => f.id === fagId);
  const nokkel = slugs.join(",");
  const valg = useMemo<Valg | null>(() => {
    const valgte = nokkel.split(",");
    const liste = temaer.data?.filter((t) => valgte.includes(t.slug)) ?? [];
    return fagId && fag && liste.length ? { fagId, fagNavn: fag.navn, temaer: liste } : null;
  }, [fagId, fag, temaer.data, nokkel]);
  return { valg, laster: !!fagId && (katalog.laster || temaer.laster) };
}

// Første del av hver studiemetode: velg fag og så temaer. Valget står i
// adressen (?fag=…&temaer=a,b), så en lenke fra et tema kan hoppe rett til
// temavalget med temaet krysset av, og en ny innlasting beholder valget. Hvert
// steg er en egen oppføring i historikken, så tilbakeknappen går ett steg
// tilbake. styrt: valget holdes av den som bruker Oppsett og står ikke i
// adressen (bytt temaer midt i en Pomodoro-økt).
export function Oppsett({
  tittel,
  knapp,
  onStart,
  merknad,
  ekstra,
  maksTemaer,
  passerFag,
  styrt,
}: {
  tittel: string;
  // Teksten på knappen som starter (eller går videre til begrepene).
  knapp: (antall: number) => string;
  onStart: (valg: Valg) => void;
  // Noe kort ved hvert tema, for eksempel forrige blurting-resultat.
  merknad?: (temaId: string) => React.ReactNode;
  // Innstillinger over startknappen (Pomodoro-rytmen).
  ekstra?: React.ReactNode;
  maksTemaer?: number;
  // Fagnavn der metoden passer ekstra godt (METODER[].passerFag).
  passerFag?: RegExp;
  styrt?: { fag: string | null; onFag: (id: string | null) => void; valgt: string[] };
}) {
  const params = useSearchParams();
  const fagId = styrt ? styrt.fag : params.get("fag");
  const forhandsvalgt = styrt ? styrt.valgt : (params.get("temaer")?.split(",").filter(Boolean) ?? []);

  const velgFag = (id: string | null) => {
    if (styrt) styrt.onFag(id);
    else if (id) gaaFram(adresse({ fag: id, temaer: null }), 1);
    else tilbakeTil(0, adresse({ fag: null, temaer: null }));
    window.scrollTo({ top: 0 });
  };

  return fagId ? (
    <Temasteg
      key={fagId}
      fagId={fagId}
      forhandsvalgt={forhandsvalgt}
      knapp={knapp}
      onStart={onStart}
      onTilbake={() => velgFag(null)}
      merknad={merknad}
      ekstra={ekstra}
      maksTemaer={maksTemaer}
    />
  ) : (
    <Fagsteg tittel={tittel} onVelg={velgFag} passerFag={passerFag} />
  );
}

function useInn(avhengighet: unknown) {
  const rot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tw = gsap.from(el.querySelectorAll("[data-rad]"), { y: 12, autoAlpha: 0, duration: 0.45, ease: "power3.out", stagger: 0.025 });
    return () => {
      tw.revert();
    };
  }, [avhengighet]);
  return rot;
}

function Fagsteg({ tittel, onVelg, passerFag }: { tittel: string; onVelg: (id: string) => void; passerFag?: RegExp }) {
  const { bruker, profil } = useAuth();
  const katalog = useHent("katalog", hentKatalog);
  const siste = useHent(bruker ? `siste:${bruker.id}` : null, () => hentSisteTemaer(8));
  const [trinnValg, setTrinnValg] = useState<string | null>(null);
  const trinnId = trinnValg ?? profil?.trinn ?? katalog.data?.[0]?.id ?? null;
  const trinn = katalog.data?.find((t) => t.id === trinnId);
  const rot = useInn(`${trinnId}:${!!katalog.data}`);

  // Fagene eleven har øvd på sist, uten dubletter.
  const nylig = [...new Map((siste.data ?? []).map((t) => [t.id.split(":")[0], t])).entries()].slice(0, 4);

  if (katalog.laster) return <Laster />;
  return (
    <div ref={rot} className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted">Steg 1 av 2</p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em]">{tittel}</h2>
      </div>

      {nylig.length > 0 && (
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-muted">Nylig</span>
          <div className="flex flex-wrap gap-2">
            {nylig.map(([id, t]) => (
              <button
                key={id}
                type="button"
                data-rad
                onClick={() => onVelg(id)}
                className="trykk rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:border-primary/50"
              >
                {t.fagNavn}
                <span className="ml-1.5 font-medium text-muted">{t.trinnNavn}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Trinn" className="grid grid-cols-4 sm:flex gap-1 p-1 bg-sunken rounded-2xl w-full sm:w-fit">
          {katalog.data?.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === trinnId}
              onClick={() => setTrinnValg(t.id)}
              className={`px-1.5 sm:px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ${
                t.id === trinnId ? "bg-surface text-foreground shadow-[0_1px_3px_rgba(60,48,30,0.12)]" : "text-muted hover:text-foreground"
              }`}
            >
              {t.navn}
            </button>
          ))}
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-8 border-t border-border-strong">
          {trinn?.fag
            .filter((f) => f.antallTemaer > 0)
            .map((f) => (
              <li key={f.id} data-rad className="border-b border-border">
                <button
                  type="button"
                  onClick={() => onVelg(f.id)}
                  className="group w-full flex items-baseline justify-between gap-4 py-4 text-left rounded-lg"
                >
                  <span className="min-w-0 flex flex-col items-start gap-1">
                    <span lang="nb" className="break-words font-display text-xl font-semibold leading-snug hyphens-auto">
                      {f.navn}
                    </span>
                    {passerFag?.test(f.navn) && (
                      <span className="rounded-md bg-success-tint text-success-ink px-1.5 py-0.5 text-xs font-semibold">Passer godt</span>
                    )}
                  </span>
                  <span className="shrink-0 flex items-center gap-2 text-sm text-muted tabular-nums">
                    {f.antallTemaer} temaer
                    <ArrowRight size={16} className="text-faint transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </span>
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

function Temasteg({
  fagId,
  forhandsvalgt,
  knapp,
  onStart,
  onTilbake,
  merknad,
  ekstra,
  maksTemaer,
}: {
  fagId: string;
  forhandsvalgt: string[];
  knapp: (antall: number) => string;
  onStart: (valg: Valg) => void;
  onTilbake: () => void;
  merknad?: (temaId: string) => React.ReactNode;
  ekstra?: React.ReactNode;
  maksTemaer?: number;
}) {
  const katalog = useHent("katalog", hentKatalog);
  const temaer = useHent(`temaer:${fagId}`, () => hentTemaer(fagId));
  const fag = katalog.data?.flatMap((t) => t.fag.map((f) => ({ ...f, trinn: t.navn }))).find((f) => f.id === fagId);
  const [valgt, setValgt] = useState<Set<string>>(() => new Set(forhandsvalgt));
  const rot = useInn(!!temaer.data);

  if (temaer.laster || katalog.laster) return <Laster />;
  if (temaer.feil || !temaer.data?.length) {
    return (
      <div className="flex flex-col gap-4 items-start">
        <p className={temaer.feil ? "text-danger-ink" : "text-ink-soft"}>
          {temaer.feil ? "Fikk ikke hentet temaene. Sjekk nettet og prøv igjen." : "Det er ingen temaer i dette faget ennå."}
        </p>
        <button type="button" onClick={onTilbake} className="text-sm font-semibold text-primary">
          Velg et annet fag
        </button>
      </div>
    );
  }
  const liste = temaer.data;
  const veksle = (slug: string) => {
    const ny = new Set(valgt);
    if (ny.has(slug)) ny.delete(slug);
    else if (!maksTemaer || ny.size < maksTemaer) ny.add(slug);
    else if (maksTemaer === 1) {
      ny.clear();
      ny.add(slug);
    }
    setValgt(ny);
  };
  const valgte = liste.filter((t) => valgt.has(t.slug));

  return (
    <div ref={rot} className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onTilbake}
          className="group -ml-1 w-fit inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
        >
          <ChevronLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
          Steg 2 av 2 · bytt fag
        </button>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em]">
          {fag ? `${fag.navn}` : "Velg temaer"}
          {fag && <span className="text-muted font-normal text-2xl sm:text-3xl"> · {fag.trinn}</span>}
        </h2>
        <p className="text-ink-soft">
          {maksTemaer === 1 ? "Velg ett tema." : "Velg temaene du vil øve på."}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {!maksTemaer && (
          <div className="flex justify-end gap-4 text-sm font-semibold">
            <button type="button" onClick={() => setValgt(new Set(liste.filter((t) => t.slug !== REPETISJON).map((t) => t.slug)))} className="text-primary hover:text-primary-dark">
              Alle
            </button>
            <button type="button" onClick={() => setValgt(new Set())} className="text-primary hover:text-primary-dark">
              Ingen
            </button>
          </div>
        )}
        <ul className="flex flex-col border-t border-border">
          {liste.map((t, i) => {
            const id = `${fagId}:${t.slug}`;
            const erRep = t.slug === REPETISJON;
            return (
              <li key={t.slug} data-rad className="border-b border-border">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={valgt.has(t.slug)}
                  onClick={() => veksle(t.slug)}
                  className="w-full flex items-center gap-4 py-3.5 px-1 text-left rounded-lg hover:bg-sunken/60 transition-colors"
                >
                  <Avkrysning tilstand={valgt.has(t.slug)} />
                  <span className="w-7 shrink-0 text-sm font-semibold text-faint tabular-nums">
                    {erRep ? "★" : String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 min-w-0 flex flex-col">
                    <span className="font-semibold leading-snug">{erRep ? "Hele faget" : t.navn}</span>
                    {erRep && <span className="text-sm text-muted">Det viktigste fra alle temaene</span>}
                  </span>
                  {merknad && <span className="shrink-0 text-right">{merknad(id)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {ekstra}

      <div className="sticky bottom-0 -mx-5 sm:mx-0 px-5 sm:px-0 py-4 bg-background/95 backdrop-blur sm:bg-transparent sm:backdrop-blur-none">
        <button
          type="button"
          disabled={!valgte.length}
          onClick={() => onStart({ fagId, fagNavn: fag?.navn ?? "", temaer: valgte })}
          className="group trykk trykk-blaa w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-4 text-base font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:pointer-events-none"
        >
          {valgte.length ? knapp(valgte.length) : maksTemaer === 1 ? "Velg et tema" : "Velg minst ett tema"}
          <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
