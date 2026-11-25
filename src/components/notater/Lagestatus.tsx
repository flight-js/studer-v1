"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Notater, Soppel } from "@/components/icons";
import { hentEgetTema, slettEgetTema, type EgetTema } from "@/lib/egne";

// Henter et eget tema og spør på nytt hvert tredje sekund mens det lages.
export function useEgetTema(id: string | null) {
  const [tema, setTema] = useState<EgetTema | null>(null);
  const [feil, setFeil] = useState(false);
  useEffect(() => {
    if (!id) return;
    let aktiv = true;
    let tidtaker: number | undefined;
    const hent = async () => {
      try {
        const t = await hentEgetTema(id, true);
        if (!aktiv) return;
        setTema(t);
        if (t.status === "lager") tidtaker = window.setTimeout(hent, 3000);
      } catch {
        if (aktiv) setFeil(true);
      }
    };
    void hent();
    return () => {
      aktiv = false;
      window.clearTimeout(tidtaker);
    };
  }, [id]);
  return { tema, feil };
}

// Stegene vises etter hvor lenge jobben har holdt på – et anslag, ikke den
// faktiske statusen (serverfunksjonen sier bare «lager» eller «klar»).
const STEG = [
  { fra: 0, tekst: "Leser notatene" },
  { fra: 14, tekst: "Finner begrepene og lager sammendraget" },
  { fra: 40, tekst: "Lager quiz og miniprøve" },
  { fra: 75, tekst: "Legger siste hånd på det" },
];

function useSekunder(fra: string) {
  const [na, setNa] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNa(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return Math.max(0, (na - new Date(fra).getTime()) / 1000);
}

// Mens temaet lages: stegene og en linje som nærmer seg slutten (aldri helt).
export function Lager({ tema }: { tema: EgetTema }) {
  const sek = useSekunder(tema.opprettet);
  const aktivt = STEG.reduce((n, s, i) => (sek >= s.fra ? i : n), 0);
  // Myk kurve mot 95 % rundt to minutter.
  const andel = Math.min(0.95, 1 - Math.exp(-sek / 55));
  return (
    <main id="innhold" className="flex-1 px-5 sm:px-8 pt-14 pb-28 max-w-2xl w-full mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-4 rise">
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-primary-tint text-primary notat-puls" aria-hidden="true">
          <Notater size={26} />
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.04]">
          Lager temaet ditt
        </h1>
        <p className="text-lg text-ink-soft max-w-[48ch]">
          Studer leser notatene og lager flashcards, sammendrag, tankekart, quiz og miniprøve. Det tar vanligvis ett til to
          minutter.
        </p>
      </div>

      <div className="flex flex-col gap-6" role="status" aria-live="polite">
        <span aria-hidden="true" className="h-2 rounded-full bg-sunken overflow-hidden">
          <span
            className="block h-full rounded-full bg-primary origin-left transition-transform duration-1000 ease-out-soft"
            style={{ transform: `scaleX(${andel})` }}
          />
        </span>
        <ol className="flex flex-col gap-3.5">
          {STEG.map((s, i) => {
            const ferdig = i < aktivt;
            const na = i === aktivt;
            return (
              <li key={s.tekst} className={`flex items-center gap-3 text-base ${ferdig || na ? "text-foreground" : "text-faint"}`}>
                <span
                  aria-hidden="true"
                  className={`size-6 shrink-0 rounded-full inline-flex items-center justify-center transition-colors duration-500 ${
                    ferdig ? "bg-success text-white" : na ? "bg-primary-tint" : "bg-sunken"
                  }`}
                >
                  {ferdig ? <Check size={14} /> : na ? <span className="size-2 rounded-full bg-primary notat-puls" /> : null}
                </span>
                <span className={na ? "font-semibold" : ""}>{s.tekst}</span>
                {na && <span className="sr-only">(holder på)</span>}
              </li>
            );
          })}
        </ol>
      </div>

      <p className="text-sm text-muted border-t border-border pt-6">
        Du kan gå fra siden. Temaet ligger under{" "}
        <Link href="/notater" className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground">
          Egne notater
        </Link>{" "}
        når det er klart.
      </p>
    </main>
  );
}

// Noe gikk galt (uleselige bilder, ingenting å lære, teknisk feil).
export function Feilet({ tema }: { tema: EgetTema }) {
  const router = useRouter();
  const [sletter, setSletter] = useState(false);
  return (
    <main id="innhold" className="flex-1 px-5 sm:px-8 pt-14 pb-28 max-w-2xl w-full mx-auto flex flex-col gap-6 rise">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.04]">
        Fikk ikke laget temaet
      </h1>
      <p className="text-lg text-ink-soft max-w-[48ch]">{tema.feil ?? "Noe gikk galt. Prøv igjen om litt."}</p>
      <div className="flex flex-wrap gap-3 mt-2">
        <Link
          href="/notater/ny"
          className="trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-sm font-semibold hover:bg-primary-dark"
        >
          Prøv med andre notater
        </Link>
        <button
          type="button"
          disabled={sletter}
          onClick={async () => {
            setSletter(true);
            try {
              await slettEgetTema(tema.id);
              router.push("/notater");
            } catch {
              setSletter(false);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-border-strong px-5 py-3 text-sm font-semibold hover:border-foreground disabled:opacity-60"
        >
          <Soppel size={16} />
          {sletter ? "Sletter …" : "Fjern"}
        </button>
      </div>
    </main>
  );
}
