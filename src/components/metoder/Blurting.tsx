"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "@/components/icons";
import { Ovingstopp } from "@/components/Ovingsramme";
import { Inline, Sammendragtekst } from "@/components/ovinger/Sammendragtekst";
import { Tall } from "@/components/Tall";
import { Laster } from "@/components/Tilstand";
import { Byttmeny } from "@/components/metoder/Byttmeny";
import { tilFagene, tilTemaene } from "@/components/metoder/Oppsett";
import { Skrivefelt } from "@/components/metoder/Skrivefelt";
import { gnister, konfetti, reduserBevegelse } from "@/lib/feiring";
import {
  dekning,
  lagreBlurtresultat,
  merkSitater,
  metodefeiltekst,
  rettBlurting,
  type Blurtretting,
  type Del,
} from "@/lib/metoder";
import { adresse, gaaFram, tilbakeTil } from "@/lib/oktsteg";
import { hentSammendrag, type TemaKort } from "@/lib/pensum";
import { useHent } from "@/lib/useHent";

// Blurting, ett tema om gangen:
//   les → skriv (teksten er borte) → KI retter → resultat
// Resultatet viser hele sammendraget med det eleven husket i grønt, det hen
// glemte i gult og feil i rødt. «Prøv igjen» viser den samme teksten med bare
// det gule og røde framhevet, og så et nytt blankt ark.

const MAKS = 5000;
const BRA_NOK = 85;

type Fase = "les" | "skriv" | "retter" | "resultat";

// Lesingen er ett steg i historikken og skrivearket (med rettingen og
// resultatet) steget over (?skriv=1), så tilbake fra arket går til teksten.
// Neste tema går tilbake til lese-steget med det nye temaet (lib/oktsteg).
const tilLesing = () => tilbakeTil(2, adresse({ skriv: null }));

export function Blurting({
  fagId,
  fagNavn,
  temaer,
  skriv,
  onFerdig,
}: {
  fagId: string;
  fagNavn: string;
  temaer: TemaKort[];
  skriv: boolean;
  // Alle temaene er ferdige: økta er over, så vakta skal ikke spørre lenger.
  onFerdig: () => void;
}) {
  const [indeks, setIndeks] = useState(0);
  const [ferdig, setFerdig] = useState<{ navn: string; prosent: number }[]>([]);
  const tema = temaer[indeks];

  if (!tema) return <Oppsummering resultater={ferdig} fagNavn={fagNavn} />;
  return (
    <Temablurt
      key={tema.slug}
      temaId={`${fagId}:${tema.slug}`}
      navn={tema.slug === "repetisjon" ? `Hele faget` : tema.navn}
      fagNavn={fagNavn}
      nr={indeks + 1}
      av={temaer.length}
      skriv={skriv}
      onNeste={(prosent) => {
        setFerdig((f) => [...f, { navn: tema.navn, prosent }]);
        if (indeks + 1 >= temaer.length) onFerdig();
        setIndeks((i) => i + 1);
        tilLesing();
      }}
    />
  );
}

function Temablurt({
  temaId,
  navn,
  fagNavn,
  nr,
  av,
  skriv,
  onNeste,
}: {
  temaId: string;
  navn: string;
  fagNavn: string;
  nr: number;
  av: number;
  skriv: boolean;
  onNeste: (prosent: number) => void;
}) {
  const sammendrag = useHent(`sammendrag:${temaId}`, () => hentSammendrag(temaId));
  // fase gjelder skrivearket. Det vises når adressen sier skriv=1 og eleven
  // har trykket «Jeg er klar» for dette temaet (et nytt tema starter alltid
  // med lesingen, også før tilbake-steget er ferdig).
  const [arkFase, setFase] = useState<Exclude<Fase, "les">>("skriv");
  const [klar, setKlar] = useState(false);
  const fase: Fase = skriv && klar ? arkFase : "les";
  const [tekst, setTekst] = useState("");
  const [retting, setRetting] = useState<Blurtretting | null>(null);
  const [historikk, setHistorikk] = useState<number[]>([]);
  const [feil, setFeil] = useState("");
  const [hint, setHint] = useState(false);
  const runde = historikk.length + 1;
  const lagring = `studer-blurt:${temaId}:${runde}`;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [fase]);

  async function rett() {
    setFeil("");
    setFase("retter");
    try {
      const r = await rettBlurting(temaId, tekst);
      const p = dekning(r.deler);
      setRetting(r);
      setHistorikk((h) => [...h, p]);
      lagreBlurtresultat(temaId, p, navn);
      try {
        sessionStorage.removeItem(lagring);
      } catch {
        // ignorer
      }
      setFase("resultat");
    } catch (e) {
      setFeil(metodefeiltekst(e));
      setFase("skriv");
    }
  }

  function provIgjen() {
    setTekst("");
    setHint(false);
    tilLesing();
  }

  // «Jeg er klar»: til skrivearket. Etter et resultat er det en ny runde med
  // blankt ark.
  function tilArket() {
    if (arkFase === "resultat") {
      setTekst("");
      setHint(false);
    }
    setFase("skriv");
    setKlar(true);
    if (!skriv) gaaFram(adresse({ skriv: "1" }), 3);
  }

  const topp = (
    <Ovingstopp
      tilbake="/metoder"
      avsluttTekst="Avslutt blurting"
      meny={<Byttmeny fagNavn={fagNavn} onTema={tilTemaene} onFag={tilFagene} />}
    >
      <div className="flex flex-col">
        <span className="text-xs font-medium text-muted">
          Blurting{av > 1 ? ` · tema ${nr} av ${av}` : ""}
          {runde > 1 ? ` · runde ${runde}` : ""}
        </span>
        <span className="font-semibold truncate">{navn}</span>
      </div>
    </Ovingstopp>
  );

  if (sammendrag.laster) return (<>{topp}<Laster /></>);
  if (sammendrag.feil || !sammendrag.data) {
    return (
      <>
        {topp}
        <p className="px-5 py-16 text-center text-danger-ink">Fikk ikke hentet sammendraget. Sjekk nettet og prøv igjen.</p>
      </>
    );
  }

  return (
    <>
      {topp}
      <main id="innhold" className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-40">
        {fase === "les" && (
          <Les
            kilde={sammendrag.data}
            forrige={retting}
            runde={runde}
            navn={navn}
            onKlar={tilArket}
          />
        )}
        {(fase === "skriv" || fase === "retter") && (
          <Skriv
            navn={navn}
            tekst={tekst}
            setTekst={setTekst}
            lagring={lagring}
            retter={fase === "retter"}
            feil={feil}
            titler={hint ? overskrifter(sammendrag.data) : null}
            onHint={() => setHint(true)}
            onRett={rett}
            onLesIgjen={tilLesing}
          />
        )}
        {fase === "resultat" && retting && (
          <Resultat
            retting={retting}
            tekst={tekst}
            historikk={historikk}
            hint={hint}
            sist={nr === av}
            onIgjen={provIgjen}
            onNeste={() => onNeste(Math.max(...historikk))}
          />
        )}
      </main>
    </>
  );
}

const overskrifter = (kilde: string) =>
  kilde
    .split("\n")
    .filter((l) => l.trim().startsWith("## "))
    .map((l) => l.trim().slice(3));

// Les -------------------------------------------------------------------------------

function Les({
  kilde,
  forrige,
  runde,
  navn,
  onKlar,
}: {
  kilde: string;
  forrige: Blurtretting | null;
  runde: number;
  navn: string;
  onKlar: () => void;
}) {
  const rot = useRef<HTMLDivElement>(null);
  const ord = kilde.split(/\s+/).length;
  const minutter = Math.max(1, Math.round(ord / 170));
  const [skjuler, setSkjuler] = useState(false);

  // «Jeg er klar»: teksten viskes ut linje for linje før arket kommer.
  function klar() {
    const el = rot.current;
    if (!el || reduserBevegelse()) return onKlar();
    setSkjuler(true);
    const blokker = el.querySelectorAll("[data-tekst] > *");
    gsap
      .timeline({ onComplete: onKlar })
      .to(blokker, { autoAlpha: 0, y: -10, filter: "blur(4px)", duration: 0.35, ease: "power2.in", stagger: { amount: 0.45 } })
      .to(el.querySelector("[data-hode]"), { autoAlpha: 0, duration: 0.2 }, "<");
  }

  return (
    <div ref={rot} className="flex flex-col gap-8">
      <div data-hode className="flex flex-col gap-3 rise">
        <p className="text-sm font-medium text-muted">
          {runde === 1 ? `Les · ca. ${minutter} min` : "Les det du glemte"}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">{navn}</h1>
        <p className="text-ink-soft max-w-[52ch]">
          {runde === 1
            ? "Les aktivt: legg merke til de fete ordene og hvordan ting henger sammen. Når du trykker «Jeg er klar», forsvinner teksten."
            : "Det gule glemte du, det røde var feil. Les det nøye – resten kan du skumme."}
        </p>
        {runde > 1 && <Fargeforklaring />}
      </div>

      <div data-tekst className="flex flex-col gap-5 rise [animation-delay:80ms]">
        {forrige ? <Markert deler={forrige.deler} fokus /> : <Sammendragtekst kilde={kilde} />}
      </div>

      {forrige && forrige.feil.length > 0 && <Rettelser feil={forrige.feil} />}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <span className="hidden sm:block text-sm text-muted">Teksten forsvinner når du går videre.</span>
          <button
            type="button"
            onClick={klar}
            disabled={skjuler}
            className="group trykk trykk-blaa w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark disabled:opacity-60"
          >
            Jeg er klar – skjul teksten
            <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Skriv -----------------------------------------------------------------------------

function Skriv({
  navn,
  tekst,
  setTekst,
  lagring,
  retter,
  feil,
  titler,
  onHint,
  onRett,
  onLesIgjen,
}: {
  navn: string;
  tekst: string;
  setTekst: (t: string) => void;
  lagring: string;
  retter: boolean;
  feil: string;
  titler: string[] | null;
  onHint: () => void;
  onRett: () => void;
  onLesIgjen: () => void;
}) {
  const kanRette = tekst.trim().length >= 20;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rise">
        <p className="text-sm font-medium text-muted">Blankt ark</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">
          Skriv alt du husker om {navn.charAt(0).toLowerCase() + navn.slice(1)}
        </h1>
        <p className="text-ink-soft max-w-[52ch]">
          Stikkord, setninger, formler og eksempler – alt teller. Ikke tenk på rekkefølgen.
        </p>
      </div>

      {titler ? (
        <div className="flex flex-col gap-2 rise-rask">
          <span className="text-sm font-medium text-muted">Overskriftene i teksten</span>
          <div className="flex flex-wrap gap-2">
            {titler.map((t) => (
              <span key={t} className="rounded-lg bg-sunken px-3 py-1.5 text-sm font-medium">
                {t}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onHint}
          className="w-fit text-sm font-semibold text-primary hover:text-primary-dark"
        >
          Står du fast? Vis overskriftene
        </button>
      )}

      <div className={`relative rise [animation-delay:60ms] ${retter ? "pointer-events-none" : ""}`}>
        <Skrivefelt
          verdi={tekst}
          onEndre={setTekst}
          lagring={lagring}
          etikett={`Alt du husker om ${navn}`}
          plassholder="Begynn med det første du kommer på …"
          ingenLiming
          maks={MAKS}
        />
        {retter && <Skanner />}
      </div>

      {feil && (
        <p role="alert" className="rounded-xl bg-danger-tint text-danger-ink px-4 py-3 text-sm font-medium">
          {feil}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onLesIgjen}
            disabled={retter}
            className="text-sm font-semibold text-muted hover:text-foreground px-2 py-2 -ml-2 rounded-lg disabled:opacity-50"
          >
            Les teksten igjen
          </button>
          <button
            type="button"
            onClick={onRett}
            disabled={!kanRette || retter}
            className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:pointer-events-none"
          >
            {retter ? "KI sammenligner …" : "Rett med KI"}
            {!retter && <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// En lysstripe som går over arket mens KI retter.
function Skanner() {
  return (
    <div className="absolute inset-0 rounded-2xl overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-surface/50" />
      <div className="skanner absolute inset-x-0 h-24" />
      <div className="absolute inset-0 grid place-items-center">
        <span className="rounded-full bg-foreground text-background px-4 py-2 text-sm font-semibold shadow-lift">
          KI sammenligner med sammendraget …
        </span>
      </div>
    </div>
  );
}

// Resultat ---------------------------------------------------------------------------

function Resultat({
  retting,
  tekst,
  historikk,
  hint,
  sist,
  onIgjen,
  onNeste,
}: {
  retting: Blurtretting;
  tekst: string;
  historikk: number[];
  hint: boolean;
  sist: boolean;
  onIgjen: () => void;
  onNeste: () => void;
}) {
  const prosent = historikk[historikk.length - 1];
  const kan = prosent >= BRA_NOK && retting.feil.length === 0;
  const tall = useRef<HTMLSpanElement>(null);
  const tekstRef = useRef<HTMLDivElement>(null);
  const punkter = retting.deler.filter((d) => d.nr != null);
  const antall = (s: Del["status"]) => punkter.filter((d) => d.status === s).length;

  const forrige = historikk.length > 1 ? historikk[historikk.length - 2] : null;
  const forbedring = forrige != null ? prosent - forrige : 0;
  const pluss = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Konfetti når tallet har talt seg opp; gnister fra «+N %» når du ble bedre.
    const ider: number[] = [];
    if (prosent >= BRA_NOK) ider.push(window.setTimeout(() => konfetti(tall.current, prosent >= 95 ? "stor" : "liten"), 1100));
    if (forbedring > 0) ider.push(window.setTimeout(() => gnister(pluss.current, 16), 1350));
    return () => ider.forEach((id) => window.clearTimeout(id));
  }, [prosent, forbedring]);

  // Merkepennen: fargene trekkes over setningene én etter én.
  useLayoutEffect(() => {
    const el = tekstRef.current;
    if (!el || reduserBevegelse()) return;
    const tw = gsap.from(el.querySelectorAll(".mk"), {
      backgroundSize: "0% 100%",
      duration: 0.5,
      ease: "power2.out",
      stagger: { amount: 1.4 },
      delay: 0.5,
    });
    return () => {
      tw.revert();
    };
  }, []);

  const dom = kan
    ? "Du kan dette!"
    : prosent >= 60
      ? "Nesten! Les det gule og prøv igjen."
      : "Les teksten én gang til, og prøv igjen.";

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5 rise">
        <div className="flex items-center gap-5 sm:gap-7 flex-wrap">
          <Resultatring prosent={prosent} tallRef={tall} />
          <span className="flex flex-col gap-2.5 min-w-0 flex-1 basis-60">
            <span className={`text-xl sm:text-2xl font-semibold tracking-[-0.01em] ${kan ? "text-success-ink" : ""}`}>{dom}</span>
            {forbedring > 0 && (
              <span
                ref={pluss}
                className="pluss-pop self-start rounded-full bg-success-tint text-success-ink px-3 py-1 text-sm font-bold tabular-nums"
              >
                +{forbedring} % fra forrige runde
              </span>
            )}
            <Fordeling husket={antall("husket")} delvis={antall("delvis")} glemt={antall("glemt")} feil={antall("feil")} />
            <span className="text-sm text-muted">
              {antall("husket")} husket · {antall("delvis")} delvis · {antall("glemt")} glemt
              {antall("feil") ? ` · ${antall("feil")} feil` : ""}
              {hint ? " · med overskriftene som hjelp" : ""}
            </span>
          </span>
        </div>
        {historikk.length > 1 && (
          <p className="text-sm font-medium text-ink-soft">
            {historikk.map((h, i) => `Runde ${i + 1}: ${h} %`).join("  →  ")}
          </p>
        )}
        <p className="text-lg text-ink-soft leading-relaxed max-w-[60ch]">{retting.tilbakemelding}</p>
      </div>

      <section aria-labelledby="sammendraget" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h2 id="sammendraget" className="text-sm font-medium text-muted">
            Sammendraget
          </h2>
          <Fargeforklaring />
        </div>
        <div ref={tekstRef} className="flex flex-col gap-5">
          <Markert deler={retting.deler} />
        </div>
      </section>

      {retting.feil.length > 0 && <Rettelser feil={retting.feil} />}

      <section aria-labelledby="du-skrev" className="flex flex-col gap-3">
        <h2 id="du-skrev" className="text-sm font-medium text-muted">
          Det du skrev
        </h2>
        <p className="whitespace-pre-wrap rounded-2xl border border-border bg-surface px-5 py-4 text-[16px] leading-[1.8] text-ink-soft">
          {merkSitater(tekst, retting.feil.map((f) => ({ sitat: f.sitat, type: "feil" as const, riktig: f.riktig }))).map((b, i) =>
            b.merke ? (
              <mark key={i} className="mk mk-feil" title={b.merke.riktig ? `Riktig: ${b.merke.riktig}` : undefined}>
                {b.tekst}
              </mark>
            ) : (
              <span key={i}>{b.tekst}</span>
            )
          )}
        </p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-4 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
          {kan ? (
            <>
              <button
                type="button"
                onClick={onIgjen}
                className="inline-flex items-center justify-center rounded-xl border-[1.5px] border-border-strong px-5 py-3.5 text-sm font-semibold hover:border-foreground transition-colors"
              >
                Prøv igjen likevel
              </button>
              <button
                type="button"
                onClick={onNeste}
                className="group trykk trykk-gronn inline-flex items-center justify-center gap-2 rounded-xl bg-success text-white px-6 py-3.5 text-base font-semibold"
              >
                {sist ? "Ferdig" : "Neste tema"}
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onNeste}
                className="inline-flex items-center justify-center rounded-xl border-[1.5px] border-border-strong px-5 py-3.5 text-sm font-semibold hover:border-foreground transition-colors"
              >
                {sist ? "Avslutt" : "Hopp til neste tema"}
              </button>
              <button
                type="button"
                onClick={onIgjen}
                className="group trykk trykk-blaa inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-3.5 text-base font-semibold hover:bg-primary-dark"
              >
                Les det gule og prøv igjen
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Prosenten i en ring som fyller seg mens tallet teller opp. Grønn fra 85 %,
// gul fra 60 %, ellers rød.
function Resultatring({ prosent, tallRef }: { prosent: number; tallRef: React.RefObject<HTMLSpanElement | null> }) {
  const ring = useRef<SVGCircleElement>(null);
  const r = 44;
  const c = 2 * Math.PI * r;
  const farge = prosent >= BRA_NOK ? "var(--success)" : prosent >= 60 ? "var(--merke-dark)" : "var(--danger)";
  useLayoutEffect(() => {
    const el = ring.current;
    if (!el || reduserBevegelse()) return;
    const tw = gsap.fromTo(
      el,
      { attr: { "stroke-dasharray": `0 ${c}` } },
      { attr: { "stroke-dasharray": `${(prosent / 100) * c} ${c}` }, duration: 1.1, delay: 0.25, ease: "power2.out" }
    );
    return () => {
      tw.revert();
    };
  }, [prosent, c]);
  return (
    <span className="relative grid place-items-center size-36 sm:size-44 shrink-0">
      <svg viewBox="0 0 100 100" className="resultatring absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="7" />
        <circle
          ref={ring}
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={farge}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(prosent / 100) * c} ${c}`}
        />
      </svg>
      <span ref={tallRef} className="relative font-display text-4xl sm:text-5xl font-semibold tracking-[-0.04em] leading-none tabular-nums">
        <Tall verdi={prosent} varighet={1100} format={(n) => `${Math.round(n)} %`} />
      </span>
    </span>
  );
}

// Stolpen under: hvor mye som ble husket, delvis husket, glemt og feil – i
// samme farger som merkepennen i teksten. Delene glir inn etter hverandre.
function Fordeling({ husket, delvis, glemt, feil }: { husket: number; delvis: number; glemt: number; feil: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const sum = Math.max(1, husket + delvis + glemt + feil);
  useLayoutEffect(() => {
    const rot = el.current;
    if (!rot || reduserBevegelse()) return;
    const tw = gsap.from(rot.children, { scaleX: 0, transformOrigin: "left center", duration: 0.5, ease: "power3.out", stagger: 0.18, delay: 0.35 });
    return () => {
      tw.revert();
    };
  }, []);
  return (
    <span ref={el} className="flex h-3 w-full max-w-md gap-1" aria-hidden="true">
      {(
        [
          [husket, "bg-success"],
          [delvis, "bg-merke/55"],
          [glemt, "bg-merke"],
          [feil, "bg-danger"],
        ] as const
      )
        .filter(([n]) => n > 0)
        .map(([n, farge], i) => (
          <span key={i} className={`h-full rounded-full ${farge}`} style={{ width: `${(n / sum) * 100}%` }} />
        ))}
    </span>
  );
}

function Fargeforklaring() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Fargene">
      <li className="flex items-center gap-2">
        <span className="mk mk-husket px-2">Husket</span>
      </li>
      <li className="flex items-center gap-2">
        <span className="mk mk-delvis px-2">Delvis</span>
      </li>
      <li className="flex items-center gap-2">
        <span className="mk mk-glemt px-2">Glemt</span>
      </li>
      <li className="flex items-center gap-2">
        <span className="mk mk-feil px-2">Feil</span>
      </li>
    </ul>
  );
}

function Rettelser({ feil }: { feil: { sitat: string; riktig: string }[] }) {
  return (
    <section aria-labelledby="rettelser" className="flex flex-col gap-3 rounded-2xl border border-danger/30 bg-danger-tint/60 px-5 py-4">
      <h2 id="rettelser" className="text-sm font-semibold text-danger-ink">
        Dette var feil
      </h2>
      <ul className="flex flex-col gap-3">
        {feil.map((f, i) => (
          <li key={i} className="flex flex-col gap-0.5 text-[15px] leading-snug">
            <span className="text-ink-soft line-through decoration-danger/60">«{f.sitat}»</span>
            <span className="font-medium">{f.riktig}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Sammendraget med en farge per punkt. fokus: det eleven husket, er dempet, så
// det gule og røde står fram (lesingen før neste runde).
function Markert({ deler, fokus = false }: { deler: Del[]; fokus?: boolean }) {
  const blokker: Del[][] = [];
  for (const d of deler) {
    const siste = blokker[blokker.length - 1];
    if (siste && siste[0].blokk === d.blokk) siste.push(d);
    else blokker.push([d]);
  }
  const klasse = (d: Del) => {
    const s = d.status ?? "husket";
    return `mk mk-${s}${fokus && s === "husket" ? " mk-dempet" : ""}`;
  };
  const statusTekst = (d: Del) =>
    d.status === "husket" ? "" : d.status === "delvis" ? " (delvis husket)" : d.status === "glemt" ? " (glemt)" : d.status === "feil" ? " (feil)" : "";

  return (
    <>
      {blokker.map((b, i) => {
        const forste = b[0];
        if (forste.type === "tittel") {
          return (
            <h3 key={i} className="font-display text-2xl sm:text-[26px] font-semibold tracking-[-0.015em] leading-tight mt-4 first:mt-0">
              {forste.tekst}
            </h3>
          );
        }
        if (forste.type === "punkt") {
          return (
            <ul key={i} className="flex flex-col gap-2 pl-1">
              {b.map((d) => (
                <li key={d.nr} className="flex gap-3 text-[17px] leading-[1.75] text-ink-soft">
                  <span className="mt-[0.75em] w-1.5 h-1.5 shrink-0 rounded-full bg-border-strong" aria-hidden="true" />
                  <span>
                    <span className={klasse(d)}>
                      <Inline tekst={d.tekst} />
                    </span>
                    <span className="sr-only">{statusTekst(d)}</span>
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="text-[17px] leading-[1.85] text-ink-soft">
            {b.map((d, j) => (
              <span key={d.nr}>
                {j > 0 && " "}
                <span className={klasse(d)}>
                  <Inline tekst={d.tekst} />
                </span>
                <span className="sr-only">{statusTekst(d)}</span>
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}

// Etter siste tema ---------------------------------------------------------------------

function Oppsummering({ resultater, fagNavn }: { resultater: { navn: string; prosent: number }[]; fagNavn: string }) {
  return (
    <>
      <Ovingstopp tilbake="/metoder" avsluttTekst="Tilbake til studiemetodene">
        <span className="font-semibold">Blurting · {fagNavn}</span>
      </Ovingstopp>
      <main id="innhold" className="w-full max-w-3xl mx-auto px-5 sm:px-8 py-14 flex flex-col gap-8 rise">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-muted">Ferdig</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em]">Bra jobba.</h1>
          <p className="text-lg text-ink-soft max-w-[52ch]">
            Blurt de samme temaene igjen om et par dager. Jo oftere du henter stoffet fram, jo lenger husker du det.
          </p>
        </div>
        <ul className="border-t border-border">
          {resultater.map((r) => (
            <li key={r.navn} className="flex items-center justify-between gap-4 border-b border-border py-4">
              <span className="font-semibold">{r.navn}</span>
              <span className={`tabular-nums font-semibold ${r.prosent >= BRA_NOK ? "text-success-ink" : "text-ink-soft"}`}>
                {r.prosent} %
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={tilTemaene}
            className="trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3.5 text-sm font-semibold hover:bg-primary-dark"
          >
            Blurt andre temaer
          </button>
          <button
            type="button"
            onClick={tilFagene}
            className="inline-flex items-center rounded-xl border-[1.5px] border-border-strong px-5 py-3.5 text-sm font-semibold hover:border-foreground transition-colors"
          >
            Et annet fag
          </button>
          <Link
            href="/metoder"
            className="inline-flex items-center rounded-xl border-[1.5px] border-border-strong px-5 py-3.5 text-sm font-semibold hover:border-foreground transition-colors"
          >
            Andre studiemetoder
          </Link>
        </div>
      </main>
    </>
  );
}
