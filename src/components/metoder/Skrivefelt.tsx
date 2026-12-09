"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Det blanke arket i Blurting og Feynman: et stort skrivefelt med linjer, som
// husker teksten om fanen lastes inn på nytt (sessionStorage), og som kan ta
// imot diktering der nettleseren støtter det (Chrome, Edge, Safari). I
// Blurting er liming slått av – poenget er å hente stoffet fra hukommelsen.

type Gjenkjenning = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function konstruktor() {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Gjenkjenning; webkitSpeechRecognition?: new () => Gjenkjenning };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
function lagGjenkjenning(): Gjenkjenning | null {
  const K = konstruktor();
  return K ? new K() : null;
}
const ingen = () => () => {};

export function Skrivefelt({
  verdi,
  onEndre,
  lagring,
  plassholder,
  etikett,
  ingenLiming = false,
  maks,
  minHoyde = "min-h-[50svh]",
}: {
  verdi: string;
  onEndre: (v: string) => void;
  // Nøkkel i sessionStorage, så teksten ikke forsvinner ved en ny innlasting.
  lagring: string;
  plassholder: string;
  etikett: string;
  ingenLiming?: boolean;
  maks: number;
  minHoyde?: string;
}) {
  const felt = useRef<HTMLTextAreaElement>(null);
  const gjenkjenning = useRef<Gjenkjenning | null>(null);
  const [lytter, setLytter] = useState(false);
  const kanDiktere = useSyncExternalStore(ingen, () => !!konstruktor(), () => false);
  const [melding, setMelding] = useState("");
  const verdiRef = useRef(verdi);
  useEffect(() => {
    verdiRef.current = verdi;
  });

  // Hent lagret tekst én gang.
  useEffect(() => {
    try {
      const lagret = sessionStorage.getItem(lagring);
      if (lagret && !verdiRef.current) onEndre(lagret);
    } catch {
      // ignorer
    }
    felt.current?.focus({ preventScroll: true });
    return () => gjenkjenning.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bare ved første visning
  }, [lagring]);

  useEffect(() => {
    try {
      if (verdi) sessionStorage.setItem(lagring, verdi);
      else sessionStorage.removeItem(lagring);
    } catch {
      // ignorer
    }
  }, [verdi, lagring]);

  useEffect(() => {
    if (!melding) return;
    const t = window.setTimeout(() => setMelding(""), 3200);
    return () => window.clearTimeout(t);
  }, [melding]);

  function diktering() {
    if (lytter) {
      gjenkjenning.current?.stop();
      return;
    }
    const g = lagGjenkjenning();
    if (!g) return;
    g.lang = "nb-NO";
    g.continuous = true;
    g.interimResults = false;
    g.onresult = (e) => {
      let ny = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) ny += e.results[i][0].transcript;
      if (!ny.trim()) return;
      const for_ = verdiRef.current;
      const skille = for_ && !/\s$/.test(for_) ? " " : "";
      onEndre((for_ + skille + ny.trim()).slice(0, maks));
    };
    g.onend = () => setLytter(false);
    g.onerror = (e) => {
      setLytter(false);
      if (e.error === "not-allowed") setMelding("Gi nettleseren lov til å bruke mikrofonen for å diktere.");
    };
    gjenkjenning.current = g;
    try {
      g.start();
      setLytter(true);
    } catch {
      setLytter(false);
    }
  }

  const ord = verdi.trim() ? verdi.trim().split(/\s+/).length : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="ark relative rounded-2xl border border-border bg-surface shadow-card">
        <label className="sr-only" htmlFor={`felt-${lagring}`}>
          {etikett}
        </label>
        <textarea
          id={`felt-${lagring}`}
          ref={felt}
          value={verdi}
          maxLength={maks}
          onChange={(e) => onEndre(e.target.value)}
          onPaste={
            ingenLiming
              ? (e) => {
                  e.preventDefault();
                  setMelding("Liming er slått av her – skriv fra hukommelsen.");
                }
              : undefined
          }
          onDrop={ingenLiming ? (e) => e.preventDefault() : undefined}
          placeholder={plassholder}
          spellCheck
          lang="nb"
          className={`ark-linjer block w-full resize-y bg-transparent px-5 sm:px-7 py-5 text-[17px] leading-[2rem] text-foreground placeholder:text-faint outline-none ${minHoyde}`}
        />
      </div>
      <div className="flex items-center justify-between gap-3 min-h-9">
        <span className="text-sm text-muted tabular-nums" aria-live="polite">
          {melding || `${ord} ord`}
        </span>
        {kanDiktere && (
          <button
            type="button"
            onClick={diktering}
            aria-pressed={lytter}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              lytter ? "bg-danger-tint text-danger-ink" : "text-muted hover:text-foreground hover:bg-sunken"
            }`}
          >
            <span className={`size-2 rounded-full ${lytter ? "bg-danger pomodoro-prikk" : "bg-current opacity-60"}`} aria-hidden="true" />
            {lytter ? "Stopp diktering" : "Snakk i stedet"}
          </button>
        )}
      </div>
    </div>
  );
}
