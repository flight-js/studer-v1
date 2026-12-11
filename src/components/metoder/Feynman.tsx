"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check } from "@/components/icons";
import { Ovingstopp } from "@/components/Ovingsramme";
import { Laster } from "@/components/Tilstand";
import { Byttmeny } from "@/components/metoder/Byttmeny";
import { tilFagene, tilTemaene } from "@/components/metoder/Oppsett";
import { Skrivefelt } from "@/components/metoder/Skrivefelt";
import { gnister, konfetti, reduserBevegelse } from "@/lib/feiring";
import {
  feynmanNokkelFor,
  hentFeynmanresultater,
  lagreFeynmanresultat,
  merkSitater,
  metodefeiltekst,
  rettFeynman,
  type Feynmanretting,
} from "@/lib/metoder";
import { adresse, byttTil, gaaFram, tilbakeTil } from "@/lib/oktsteg";
import { hentFlashcards, type TemaKort } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";

// Feynman: eleven velger et begrep og forklarer det så en 12-åring skjønner
// det. KI svarer som 12-åringen, markerer fagord (gult) og feil (rødt) i
// forklaringen og spør om det som var uklart. Eleven forbedrer forklaringen
// til 12-åringen skjønner (forstod ≥ 4 og faglig riktig), høyst tre runder.
// Fasiten fra flashcardet vises først når eleven er ferdig.

const MAKS = 2500;
const RUNDER = 3;

type Kort = { temaId: string; temaNavn: string; begrep: string; kjerne: boolean };
const klarte = (r: Feynmanretting) => r.forstod >= 4 && r.riktig === "riktig";
const kortNokkel = (k: Kort) => `${k.temaId}|${k.begrep}`;

// begrep: begrepet i adressen (?begrep=temaId|begrep). Å velge et begrep er et
// nytt steg i historikken, så tilbake går til begrepslisten (lib/oktsteg).
export function Feynman({
  fagId,
  fagNavn,
  temaer,
  begrep,
}: {
  fagId: string;
  fagNavn: string;
  temaer: TemaKort[];
  begrep: string | null;
}) {
  const nokkel = `feynman:${fagId}:${temaer.map((t) => t.slug).join(",")}`;
  const kort = useHent(nokkel, async () => {
    const lister = await Promise.all(
      temaer.map(async (t) => {
        const id = `${fagId}:${t.slug}`;
        const fc = await hentFlashcards(id);
        return fc.map((f) => ({ temaId: id, temaNavn: t.slug === "repetisjon" ? "Hele faget" : t.navn, begrep: f.begrep, kjerne: f.kjerne }));
      })
    );
    return lister.flat();
  });
  const [teller, setTeller] = useState(0);
  const valgt = (begrep && kort.data?.find((k) => kortNokkel(k) === begrep)) || null;
  const bytt = <Byttmeny fagNavn={fagNavn} onTema={tilTemaene} onFag={tilFagene} />;

  if (kort.laster) {
    return (
      <>
        <Ovingstopp tilbake="/metoder" avsluttTekst="Avslutt Feynman" meny={bytt} />
        <Laster />
      </>
    );
  }
  if (kort.feil || !kort.data) {
    return (
      <>
        <Ovingstopp tilbake="/metoder" avsluttTekst="Avslutt Feynman" meny={bytt} />
        <p className="px-5 py-16 text-center text-danger-ink">Fikk ikke hentet begrepene. Sjekk nettet og prøv igjen.</p>
      </>
    );
  }
  if (!valgt) {
    return (
      <Begrepsvalg
        fagNavn={fagNavn}
        kort={kort.data}
        flereTemaer={temaer.length > 1}
        meny={bytt}
        onVelg={(k) => {
          gaaFram(adresse({ begrep: kortNokkel(k) }), 3);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  return (
    <Forklaring
      key={`${kortNokkel(valgt)}|${teller}`}
      kort={valgt}
      meny={bytt}
      onNytt={() => {
        tilbakeTil(2, adresse({ begrep: null }));
        window.scrollTo({ top: 0 });
      }}
      onNeste={() => {
        setTeller((t) => t + 1);
        byttTil(adresse({ begrep: kortNokkel(nesteKort(kort.data!, valgt)) }), 3);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

// Neste begrep: helst kjernebegreper eleven ikke har forklart ennå.
function nesteKort(alle: Kort[], forrige: Kort | null): Kort {
  const resultater = hentFeynmanresultater();
  const ikkeGjort = alle.filter((k) => !resultater[feynmanNokkelFor(k.temaId, k.begrep)]?.riktig && k !== forrige);
  const kjerne = ikkeGjort.filter((k) => k.kjerne);
  const utvalg = kjerne.length ? kjerne : ikkeGjort.length ? ikkeGjort : alle.filter((k) => k !== forrige);
  return utvalg[Math.floor(Math.random() * utvalg.length)] ?? alle[0];
}

function Begrepsvalg({
  fagNavn,
  kort,
  flereTemaer,
  meny,
  onVelg,
}: {
  fagNavn: string;
  kort: Kort[];
  flereTemaer: boolean;
  meny: React.ReactNode;
  onVelg: (k: Kort) => void;
}) {
  const [sok, setSok] = useState("");
  const resultater = useMemo(() => hentFeynmanresultater(), []);
  const forklart = (k: Kort) => {
    const r = resultater[feynmanNokkelFor(k.temaId, k.begrep)];
    return !!r?.riktig && r.forstod >= 4;
  };
  const alleForklart = kort.length > 0 && kort.every(forklart);
  const rot = useRef<HTMLDivElement>(null);
  const filtrert = kort.filter((k) => k.begrep.toLowerCase().includes(sok.trim().toLowerCase()));
  const grupper = [...new Set(filtrert.map((k) => k.temaNavn))].map((navn) => ({
    navn,
    kort: filtrert.filter((k) => k.temaNavn === navn),
  }));

  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tw = gsap.from(el.querySelectorAll("[data-rad]"), { y: 10, autoAlpha: 0, duration: 0.4, ease: "power3.out", stagger: 0.015 });
    return () => {
      tw.revert();
    };
  }, []);

  return (
    <>
      <Ovingstopp tilbake="/metoder" avsluttTekst="Avslutt Feynman" meny={meny}>
        <span className="font-semibold">Feynman · {fagNavn}</span>
      </Ovingstopp>
      <main id="innhold" ref={rot} className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-24 flex flex-col gap-7">
        <div className="flex flex-col gap-3 rise">
          <p className="text-sm font-medium text-muted">Velg et begrep</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">
            Hva vil du forklare?
          </h1>
          <p className="text-ink-soft max-w-[52ch]">Ta et begrep du synes er vanskelig – det er der Feynman hjelper mest.</p>
        </div>
        {alleForklart && (
          <div className="rounded-2xl bg-success-tint px-5 py-5 flex flex-col gap-3 rise">
            <p className="font-display text-xl font-semibold tracking-[-0.01em] text-success-ink">
              Du har forklart alle begrepene i {flereTemaer ? "temaene" : "temaet"}.
            </p>
            <p className="text-ink-soft">Ta dem igjen om noen dager, eller gå videre til noe nytt.</p>
            <Videre />
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="flex-1">
            <span className="sr-only">Søk etter begrep</span>
            <input
              type="search"
              value={sok}
              onChange={(e) => setSok(e.target.value)}
              placeholder="Søk etter begrep"
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
            />
          </label>
          <button
            type="button"
            onClick={() => onVelg(nesteKort(kort, null))}
            className="trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-sm font-semibold hover:bg-primary-dark"
          >
            Velg for meg
          </button>
        </div>
        {grupper.map((g) => (
          <section key={g.navn} className="flex flex-col gap-2">
            {grupper.length > 1 && <h2 className="text-sm font-medium text-muted">{g.navn}</h2>}
            <ul className="border-t border-border">
              {g.kort.map((k) => {
                const r = resultater[feynmanNokkelFor(k.temaId, k.begrep)];
                return (
                  <li key={`${k.temaId}|${k.begrep}`} data-rad className="border-b border-border">
                    <button
                      type="button"
                      onClick={() => onVelg(k)}
                      className="group w-full flex items-center justify-between gap-4 py-3.5 px-1 text-left rounded-lg hover:bg-sunken/60 transition-colors"
                    >
                      <span className="font-semibold leading-snug">{k.begrep}</span>
                      <span className="shrink-0 flex items-center gap-2 text-sm text-muted">
                        {r?.riktig && r.forstod >= 4 ? (
                          <span className="inline-flex items-center gap-1 text-success-ink font-semibold">
                            <Check size={14} /> Forklart
                          </span>
                        ) : r ? (
                          <span>Prøvd</span>
                        ) : !k.kjerne ? (
                          <span>Ekstra</span>
                        ) : null}
                        <ArrowRight size={16} className="text-faint transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!filtrert.length && <p className="text-muted">Ingen begreper passer til søket.</p>}
        {!alleForklart && filtrert.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-border pt-6">
            <p className="text-sm font-medium text-muted">Ferdig her?</p>
            <Videre />
          </div>
        )}
      </main>
    </>
  );
}

type Runde = { tekst: string; retting: Feynmanretting };

// Videre til andre temaer eller et annet fag uten å gå ut av Feynman.
function Videre() {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={tilTemaene}
        className="inline-flex items-center rounded-xl border-[1.5px] border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold hover:border-foreground transition-colors"
      >
        Andre temaer
      </button>
      <button
        type="button"
        onClick={tilFagene}
        className="inline-flex items-center rounded-xl border-[1.5px] border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold hover:border-foreground transition-colors"
      >
        Et annet fag
      </button>
    </div>
  );
}

function Forklaring({
  kort,
  meny,
  onNytt,
  onNeste,
}: {
  kort: Kort;
  meny: React.ReactNode;
  onNytt: () => void;
  onNeste: () => void;
}) {
  const [runder, setRunder] = useState<Runde[]>([]);
  const [tekst, setTekst] = useState("");
  const [retter, setRetter] = useState(false);
  const [feil, setFeil] = useState("");
  const siste = runder[runder.length - 1];
  const ferdig = !!siste && (klarte(siste.retting) || runder.length >= RUNDER);
  const lagring = `studer-feynman:${kort.temaId}|${kort.begrep}:${runder.length + 1}`;
  const bunn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!runder.length) return;
    bunn.current?.scrollIntoView({ behavior: reduserBevegelse() ? "auto" : "smooth", block: "start" });
  }, [runder.length]);

  async function send() {
    setFeil("");
    setRetter(true);
    try {
      const r = await rettFeynman(kort.temaId, kort.begrep, tekst, runder.length + 1, siste?.retting.svar ?? "");
      setRunder((rr) => [...rr, { tekst, retting: r }]);
      lagreFeynmanresultat(kort.temaId, kort.begrep, r.forstod, r.riktig === "riktig");
      try {
        sessionStorage.removeItem(lagring);
      } catch {
        // ignorer
      }
      if (klarte(r)) window.setTimeout(() => konfetti(null, r.forstod === 5 ? "stor" : "liten"), 1500);
    } catch (e) {
      setFeil(metodefeiltekst(e));
    } finally {
      setRetter(false);
    }
  }

  return (
    <>
      <Ovingstopp tilbake="/metoder" avsluttTekst="Avslutt Feynman" meny={meny}>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-muted">
            Feynman · {kort.temaNavn}
            {runder.length > 0 && !ferdig ? ` · runde ${runder.length + 1}` : ""}
          </span>
          <span className="font-semibold truncate">{kort.begrep}</span>
        </div>
      </Ovingstopp>
      <main id="innhold" className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-40 flex flex-col gap-8">
        <div className="flex flex-col gap-3 rise">
          <p className="text-sm font-medium text-muted">Forklar så en 12-åring skjønner det</p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1]">{kort.begrep}</h1>
          {!runder.length && (
            <ul className="flex flex-wrap gap-2 mt-1" aria-label="Tips">
              {["Bruk vanlige ord", "Ta med et eksempel", "Si hvorfor, ikke bare hva", "Sammenlign med noe fra hverdagen"].map((t) => (
                <li key={t} className="rounded-lg bg-sunken px-3 py-1.5 text-sm font-medium text-ink-soft">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>

        {runder.map((r, i) => (
          <Samtale key={i} runde={r} nr={i + 1} />
        ))}

        <div ref={bunn} className="scroll-mt-24" />

        {ferdig ? (
          <Avslutning kort={kort} siste={siste!.retting} />
        ) : (
          <div className="flex flex-col gap-4 rise">
            {siste && (
              <p className="text-sm font-semibold text-primary">
                Runde {runder.length + 1} av {RUNDER}: svar på spørsmålet og gjør forklaringen enklere.
              </p>
            )}
            <Skrivefelt
              key={runder.length}
              verdi={tekst}
              onEndre={setTekst}
              lagring={lagring}
              etikett={`Forklaringen din av ${kort.begrep}`}
              plassholder={siste ? "Skriv forklaringen på nytt – enklere, og med svar på spørsmålet …" : "Tenk deg at du forklarer det til en lillebror eller lillesøster …"}
              ingenLiming
              maks={MAKS}
              minHoyde="min-h-[30svh]"
            />
            {feil && (
              <p role="alert" className="rounded-xl bg-danger-tint text-danger-ink px-4 py-3 text-sm font-medium">
                {feil}
              </p>
            )}
          </div>
        )}

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onNytt}
              className="text-sm font-semibold text-muted hover:text-foreground px-2 py-2 -ml-2 rounded-lg"
            >
              Velg et annet begrep
            </button>
            {ferdig ? (
              <button
                type="button"
                onClick={onNeste}
                className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark"
              >
                Neste begrep
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={send}
                disabled={tekst.trim().length < 15 || retter}
                className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:pointer-events-none"
              >
                {retter ? "12-åringen leser …" : siste ? "Prøv igjen" : "Forklar til 12-åringen"}
                {!retter && <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />}
              </button>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

function Samtale({ runde, nr }: { runde: Runde; nr: number }) {
  const { retting: r, tekst } = runde;
  const rot = useRef<HTMLDivElement>(null);
  const stempel = useRef<HTMLSpanElement>(null);
  const skjonte = klarte(r);
  useEffect(() => {
    if (!skjonte) return;
    const id = window.setTimeout(() => gnister(stempel.current, 18), 1550);
    return () => window.clearTimeout(id);
  }, [skjonte]);
  const biter = merkSitater(tekst, [
    ...r.feil.map((f) => ({ sitat: f.sitat, type: "feil" as const, riktig: f.riktig })),
    ...r.fagord.map((o) => ({ sitat: o, type: "fagord" as const })),
  ]);

  useLayoutEffect(() => {
    const el = rot.current;
    if (!el || reduserBevegelse()) return;
    const tl = gsap.timeline();
    tl.from(el.querySelector("[data-du]"), { y: 14, autoAlpha: 0, duration: 0.4, ease: "power3.out" })
      .from(el.querySelector("[data-barn]"), { y: 14, autoAlpha: 0, scale: 0.97, transformOrigin: "left bottom", duration: 0.5, ease: "back.out(1.6)" }, "+=0.15")
      .from(el.querySelectorAll("[data-mal] > *"), { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.06 }, "-=0.2")
      .from(el.querySelectorAll(".mk"), { backgroundSize: "0% 100%", duration: 0.45, stagger: 0.12 }, "-=0.2");
    return () => {
      tl.revert();
    };
  }, []);

  return (
    <div ref={rot} className="flex flex-col gap-4">
      <div data-du className="self-end max-w-[92%] flex flex-col items-end gap-1.5">
        <span className="text-xs font-medium text-muted">Du · runde {nr}</span>
        <p className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary-tint px-5 py-3.5 text-[16px] leading-[1.75] text-foreground">
          {biter.map((b, i) =>
            b.merke ? (
              <mark
                key={i}
                className={`mk ${b.merke.type === "feil" ? "mk-feil" : "mk-glemt"}`}
                title={b.merke.type === "feil" ? `Riktig: ${b.merke.riktig}` : "Fagord – forklar det eller bytt det ut"}
              >
                {b.tekst}
              </mark>
            ) : (
              <span key={i}>{b.tekst}</span>
            )
          )}
        </p>
      </div>

      <div data-barn className="self-start max-w-[92%] flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">12-åringen</span>
        <div className="rounded-2xl rounded-bl-md border border-border bg-surface px-5 py-4 flex flex-col gap-4 shadow-card">
          <p className="text-[17px] leading-relaxed">{r.svar}</p>
          <div data-mal className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="flex items-center gap-2">
              <span className="text-muted">Skjønte</span>
              <span className="flex gap-1" role="img" aria-label={`${r.forstod} av 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={`size-2.5 rounded-full ${
                      n <= r.forstod ? `prikk-inn ${r.forstod >= 4 ? "bg-success" : "bg-primary"}` : "bg-border-strong"
                    }`}
                    style={n <= r.forstod ? { animationDelay: `${0.95 + n * 0.11}s` } : undefined}
                  />
                ))}
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                r.riktig === "riktig" ? "bg-success-tint text-success-ink" : r.riktig === "delvis" ? "bg-sunken text-ink-soft" : "bg-danger-tint text-danger-ink"
              }`}
            >
              {r.riktig === "riktig" ? "Faglig riktig" : r.riktig === "delvis" ? "Delvis riktig" : "Noe er feil"}
            </span>
            {skjonte && (
              <span ref={stempel} className="stempel-pop [animation-delay:1.5s] rounded-full bg-success text-white px-3 py-1 text-xs font-bold">
                Skjønte det!
              </span>
            )}
          </div>
          {(r.fagord.length > 0 || r.feil.length > 0 || r.mangler.length > 0 || r.tips) && (
            <ul className="flex flex-col gap-2 border-t border-border pt-3 text-[15px] leading-snug">
              {r.fagord.length > 0 && (
                <li>
                  <span className="mk mk-glemt px-1.5">Fagord</span>{" "}
                  <span className="text-ink-soft">{r.fagord.map((o) => `«${o}»`).join(", ")} – forklar dem eller bytt dem ut.</span>
                </li>
              )}
              {r.feil.map((f, i) => (
                <li key={i}>
                  <span className="mk mk-feil px-1.5">Feil</span> <span className="text-ink-soft">{f.riktig}</span>
                </li>
              ))}
              {r.mangler.map((m, i) => (
                <li key={i} className="text-ink-soft">
                  <span className="font-semibold text-foreground">Mangler:</span> {m}
                </li>
              ))}
              {r.tips && (
                <li className="text-ink-soft">
                  <span className="font-semibold text-foreground">Tips:</span> {r.tips}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Avslutning({ kort, siste }: { kort: Kort; siste: Feynmanretting }) {
  const ok = klarte(siste);
  return (
    <div className="flex flex-col gap-4 rise">
      <div className={`rounded-2xl px-5 py-5 flex flex-col gap-2 ${ok ? "bg-success-tint" : "bg-sunken"}`}>
        <p className={`font-display text-2xl font-semibold tracking-[-0.015em] ${ok ? "text-success-ink" : ""}`}>
          {ok ? "12-åringen skjønte det!" : "Godt forsøk – se hvordan flashcardet sier det."}
        </p>
        <p className="text-ink-soft">
          {ok
            ? "Du kan forklare det enkelt, så du har forstått det. Sammenlign med flashcardet:"
            : "Les forklaringen under, og prøv begrepet igjen senere."}
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-surface px-5 py-4 flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Flashcardet</span>
        <span className="font-semibold">{kort.begrep}</span>
        <span className="text-ink-soft leading-relaxed">{siste.fasit}</span>
      </div>
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-sm font-medium text-muted">Ferdig med temaet?</p>
        <Videre />
      </div>
    </div>
  );
}
