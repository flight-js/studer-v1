"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Oye, OyeAv } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { BEGREPER, TELLING, type Begrep } from "@/lib/forsidedata";
import { loggInnMedGoogle } from "@/lib/supabase";

// Felles ramme og skjemafelt for innlogging, kontoregistrering, koden og
// passord. Alt står på den mørke pulten under leselampa, som forsiden og
// velkomststegene, så veien inn i Studer henger sammen. På store skjermer
// står et ekte flashcard under lampa til høyre (Pult, bare pynt).
//
// Bevegelsene er CSS (.pult-ord, .pult-inn og .pult-glod i globals.css): de
// spilles fra første tegning, før JavaScript er lastet, og siden står ferdig
// også uten.

// Lenker og tekstknapper på pulten: krem tekst med gul understrek.
export const pultLenke =
  "font-semibold text-background underline decoration-merke/50 decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-merke";

const nr = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function AuthRamme({
  tittel,
  undertittel,
  children,
  bunn,
}: {
  tittel: string;
  undertittel?: React.ReactNode;
  children?: React.ReactNode;
  bunn?: React.ReactNode;
}) {
  return (
    <div className="fs-natt flex min-h-svh flex-1 flex-col bg-natt text-background lg:grid lg:grid-cols-2">
      <div className="relative isolate flex flex-1 flex-col overflow-hidden">
        {/* Lampelyset over skjemaet. */}
        <div
          aria-hidden="true"
          className="pult-glod fs-glod pointer-events-none absolute left-1/2 top-0 -z-10 size-[min(760px,140vw)] -translate-x-1/2 -translate-y-[38%] rounded-full"
        />
        <header className="flex h-16 w-full items-center px-5 sm:px-8 lg:px-12">
          <Link href="/" aria-label="Studer – forsiden" className="rounded-md">
            <Logo className="text-[26px]" />
          </Link>
        </header>
        <main
          id="innhold"
          className="flex flex-1 flex-col px-5 pb-16 pt-8 sm:px-8 sm:pt-14 lg:justify-center lg:px-12 lg:pb-20 lg:pt-4"
        >
          <div className="mx-auto flex w-full max-w-[26rem] flex-col gap-8">
            <div className="flex flex-col gap-3">
              <Pulttittel tekst={tittel} className="text-[44px] sm:text-5xl" />
              {undertittel && (
                <p className="pult-inn text-[17px] leading-relaxed text-background/70" style={nr(0)}>
                  {undertittel}
                </p>
              )}
            </div>
            {children && (
              <div className="pult-inn" style={nr(1)}>
                {children}
              </div>
            )}
            {bunn && (
              <p className="pult-inn text-center text-sm text-background/60" style={nr(2)}>
                {bunn}
              </p>
            )}
          </div>
        </main>
      </div>
      <Pult />
    </div>
  );
}

// Overskrift som kommer inn ord for ord. Skjermlesere får hele teksten fra
// sr-only-kopien; ordene er aria-hidden og står der som vanlig tekst uten
// animasjon.
export function Pulttittel({ tekst, className = "" }: { tekst: string; className?: string }) {
  const ord = tekst.split(" ");
  return (
    <h1 className={`font-display font-semibold leading-[1.02] tracking-[-0.03em] ${className}`}>
      <span className="sr-only">{tekst}</span>
      <span aria-hidden="true">
        {ord.map((o, i) => (
          <span key={i}>
            <span className="ord-maske">
              <span className="pult-ord" style={nr(i)}>
                {o}
              </span>
            </span>
            {i < ord.length - 1 && " "}
          </span>
        ))}
      </span>
    </h1>
  );
}

export function Felt({
  label,
  hjelp,
  ...input
}: { label: string; hjelp?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = input.id ?? input.name;
  const passord = input.type === "password";
  const [vis, setVis] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-background/85">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          {...input}
          type={passord && vis ? "text" : input.type}
          className={`w-full rounded-xl border-[1.5px] border-natt-linje bg-natt-hevet px-4 py-3.5 text-base text-background placeholder:text-background/30 transition-[border-color,box-shadow] duration-200 hover:border-background/25 focus:border-merke focus:shadow-[0_0_0_4px_rgb(246_224_94/0.1)] focus:outline-none ${
            passord ? "pr-13" : ""
          }`}
        />
        {passord && (
          <button
            type="button"
            onClick={() => setVis((v) => !v)}
            aria-label={vis ? "Skjul passordet" : "Vis passordet"}
            aria-controls={id}
            className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-background/50 transition-colors duration-200 hover:bg-background/[0.06] hover:text-background"
          >
            {vis ? <OyeAv size={18} /> : <Oye size={18} />}
          </button>
        )}
      </div>
      {hjelp && <span className="text-xs text-background/55">{hjelp}</span>}
    </div>
  );
}

export function Knapp({
  laster,
  deaktivert,
  children,
}: {
  laster?: boolean;
  deaktivert?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={laster || deaktivert}
      className={`mt-1 inline-flex items-center justify-center gap-2.5 rounded-xl bg-merke px-5 py-3.5 text-base font-semibold text-pa-merke transition-[background-color,scale,opacity,box-shadow] duration-200 hover:bg-merke-dark hover:shadow-[0_14px_36px_-14px_rgba(246,224,94,0.55)] active:scale-[0.98] disabled:opacity-50 disabled:hover:bg-merke disabled:hover:shadow-none ${
        laster ? "cursor-wait" : "disabled:cursor-not-allowed"
      }`}
    >
      {laster && (
        <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-pa-merke/25 border-t-pa-merke" />
      )}
      {children}
    </button>
  );
}

export function Melding({ type, children }: { type: "feil" | "ok"; children: React.ReactNode }) {
  return (
    <div
      role={type === "feil" ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
        type === "feil" ? "bg-[#c43d3d]/15 text-[#ffb4a8]" : "bg-[#1f8a58]/20 text-[#a6e3c0]"
      }`}
    >
      {children}
    </div>
  );
}

// Hvor man sendes etter innlogging. Bare lokale stier godtas.
// «Fortsett med Google» i Googles mørke variant (flate #131314, kant #8E918F,
// tekst #E3E3E3) med den firefargede G-en, så den kjennes igjen. Knappen
// sender eleven til Google; svaret kommer tilbake til /innlogget
// (se loggInnMedGoogle i lib/supabase.ts).
export function GoogleKnapp({ neste, forSending }: { neste: string; forSending?: () => void }) {
  const [sender, setSender] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  async function start() {
    setSender(true);
    setFeil(null);
    forSending?.();
    try {
      await loggInnMedGoogle(neste);
    } catch {
      setSender(false);
      setFeil("Fikk ikke startet innloggingen med Google. Prøv igjen.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {feil && <Melding type="feil">{feil}</Melding>}
      <button
        type="button"
        onClick={start}
        disabled={sender}
        className="inline-flex items-center justify-center gap-3 rounded-xl border border-[#8e918f] bg-[#131314] px-5 py-3.5 text-base font-semibold text-[#e3e3e3] transition-[background-color,border-color,scale] duration-200 hover:border-[#c4c7c5] hover:bg-[#1e1f20] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
      >
        {sender ? (
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-[#e3e3e3]/25 border-t-[#e3e3e3]" />
        ) : (
          <GoogleG />
        )}
        Fortsett med Google
      </button>
    </div>
  );
}

function GoogleG() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// Tynn strek med tekst i midten mellom Google-knappen og e-postskjemaet.
export function Skille({ tekst }: { tekst: string }) {
  return (
    <div className="flex items-center gap-4 text-xs font-medium text-background/45">
      <span aria-hidden="true" className="h-px flex-1 bg-background/12" />
      {tekst}
      <span aria-hidden="true" className="h-px flex-1 bg-background/12" />
    </div>
  );
}

export function useNeste(standard = "/") {
  const neste = useSearchParams().get("neste");
  return neste && neste.startsWith("/") && !neste.startsWith("//") ? neste : standard;
}

// Pulten til høyre på store skjermer: ekte flashcards fra Studer under
// lampa, som snur seg av seg selv, foran samme tekstvegg av begreper som i
// heroen på forsiden. Bare pynt (aria-hidden), uten knapper. Står stille med
// «redusert bevegelse» (da står definisjonen under begrepet), og venter mens
// fanen er skjult eller skjermen er smal.
const FREMMEDE = new Set(["Engelsk", "Engelsk fordypning", "Tysk", "Fransk", "Spansk", "Kinesisk"]);
const KORT: Begrep[] = BEGREPER.filter((b) => !FREMMEDE.has(b.fag) && b.term.length <= 24 && b.def.length <= 120).slice(
  0,
  30,
);
const VEGG = BEGREPER.slice(0, 64).map((b) => b.term);
// Tusenskille med hardt mellomrom, likt på server og i nettleser.
const tall = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

function Pult() {
  const [foran, setForan] = useState(0);
  const [bak, setBak] = useState(0);
  const [snudd, setSnudd] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stor = window.matchMedia("(min-width: 1024px)");
    let erSnudd = false;
    let neste = 0;
    let t = 0;
    // Baksiden får nytt innhold mens forsiden vises, og forsiden mens
    // baksiden vises, så man aldri ser et kort bytte tekst.
    const steg = () => {
      if (document.hidden || !stor.matches) {
        t = window.setTimeout(steg, 1500);
        return;
      }
      if (!erSnudd) {
        setBak(neste);
        setSnudd(true);
        t = window.setTimeout(steg, 4200);
      } else {
        neste = (neste + 1) % KORT.length;
        setForan(neste);
        setSnudd(false);
        t = window.setTimeout(steg, 3200);
      }
      erSnudd = !erSnudd;
    };
    t = window.setTimeout(steg, 2800);
    return () => window.clearTimeout(t);
  }, []);

  const vegg = "absolute inset-0 -z-10 flex flex-wrap content-center justify-center gap-x-7 gap-y-4 p-10 font-display text-[26px] font-semibold leading-none";

  return (
    <aside
      aria-hidden="true"
      className="relative isolate hidden overflow-hidden border-l border-natt-linje bg-natt lg:flex lg:flex-col lg:items-center lg:justify-center"
    >
      {/* Litt mørkere enn skjemasiden, i samme natt-farge (også med premium-tema). */}
      <div className="absolute inset-0 -z-20 bg-black/30" />
      <div className="pult-glod fs-glod pointer-events-none absolute left-1/2 top-[44%] -z-10 size-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      {/* To like lag med begreper: svakt over hele flaten, klarere der lampa lyser. */}
      <div className={`${vegg} text-background/[0.045] [mask-image:radial-gradient(closest-side,black,transparent)]`}>
        {VEGG.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
      <div className={`${vegg} text-background/[0.13] [mask-image:radial-gradient(circle_at_50%_46%,black,transparent_30%)]`}>
        {VEGG.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>

      <div className="flex w-full max-w-[30rem] flex-col items-center gap-8 px-10">
        <p className="pult-inn text-sm font-medium text-background/60" style={nr(2)}>
          Fra flashcardene i Studer
        </p>
        <div className="pult-inn flip-scene w-full -rotate-[1.5deg]" style={nr(3)}>
          <div className="flip-card relative aspect-[8/5] w-full" data-flipped={snudd}>
            <Kortside begrep={KORT[foran]} merke="Begrep">
              <p className="font-display text-[34px] font-semibold leading-tight tracking-[-0.02em]">{KORT[foran].term}</p>
              <p className="hidden text-ink-soft leading-snug motion-reduce:block">{KORT[foran].def}</p>
            </Kortside>
            <Kortside begrep={KORT[bak]} merke="Forklaring" bak>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{KORT[bak].term}</p>
              <p className="text-xl leading-snug text-foreground">{KORT[bak].def}</p>
            </Kortside>
          </div>
        </div>
        <div className="pult-inn grid w-full grid-cols-3 gap-4 border-t border-natt-linje pt-6 text-center" style={nr(4)}>
          {(
            [
              [TELLING.flashcards, "flashcards"],
              [TELLING.quiz, "quizspørsmål"],
              [TELLING.fag, "fag"],
            ] as const
          ).map(([n, navn]) => (
            <div key={navn} className="flex flex-col gap-1">
              <span className="font-display text-2xl font-semibold tabular-nums">{tall(n)}</span>
              <span className="text-xs text-background/55">{navn}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function Kortside({
  begrep,
  merke,
  bak = false,
  children,
}: {
  begrep: Begrep;
  merke: string;
  bak?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flip-face absolute inset-0 flex flex-col overflow-hidden rounded-[22px] bg-background p-7 text-foreground shadow-[0_50px_90px_-40px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,217,140,0.14)] ${
        bak ? "flip-back" : ""
      }`}
    >
      {/* Lampelyset faller på kortet ovenfra. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,217,140,0.22),transparent_62%)]" />
      <div className="relative flex items-center justify-between gap-4 text-xs font-semibold text-muted">
        <span className="truncate">{begrep.fag}</span>
        <span className="shrink-0">{begrep.trinn}</span>
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center gap-3 text-center">{children}</div>
      <p className="relative text-center text-xs text-faint">{merke}</p>
    </div>
  );
}
