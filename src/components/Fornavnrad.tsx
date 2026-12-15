"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { lagreNavn } from "@/lib/profil";

export const radKnapp =
  "-mr-3 shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-primary-dark hover:bg-primary-tint transition-colors duration-200";

// Fornavnet på kontosiden, med «Endre» som bytter teksten med et felt i samme
// rad. Navnet kan ikke være tomt: rangeringene og hilsenen bruker det.
export function Fornavnrad({ brukerId, navn }: { brukerId: string; navn: string }) {
  const { oppfriskProfil } = useAuth();
  const [nytt, setNytt] = useState<string | null>(null); // null: viser navnet
  const [lagrer, setLagrer] = useState(false);
  const [feil, setFeil] = useState(false);
  const [lagret, setLagret] = useState(false);
  const knapp = useRef<HTMLButtonElement>(null);

  function lukk() {
    setNytt(null);
    setFeil(false);
    // Tilbake til knappen, så tastatur og skjermleser ikke mister plassen.
    window.setTimeout(() => knapp.current?.focus(), 0);
  }

  async function lagre(e: React.FormEvent) {
    e.preventDefault();
    const rent = (nytt ?? "").trim().replace(/\s+/g, " ");
    if (!rent || lagrer) return;
    if (rent === navn) return lukk();
    setLagrer(true);
    setFeil(false);
    try {
      await lagreNavn(brukerId, rent);
      await oppfriskProfil();
      setLagret(true);
      lukk();
    } catch {
      setFeil(true);
    } finally {
      setLagrer(false);
    }
  }

  if (nytt === null) {
    return (
      <>
        <span className="min-w-0 break-words font-semibold">{navn || "Ikke valgt"}</span>
        <span className="flex items-center gap-4">
          <span role="status" className="text-sm text-muted">
            {lagret && "Lagret"}
          </span>
          <button
            ref={knapp}
            type="button"
            onClick={() => {
              setLagret(false);
              setNytt(navn);
            }}
            aria-label="Endre fornavn"
            className={radKnapp}
          >
            Endre
          </button>
        </span>
      </>
    );
  }

  return (
    <form
      onSubmit={lagre}
      onKeyDown={(e) => e.key === "Escape" && !lagrer && lukk()}
      className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <input
        value={nytt}
        onChange={(e) => setNytt(e.target.value)}
        aria-label="Fornavn"
        aria-invalid={feil || undefined}
        autoComplete="given-name"
        maxLength={30}
        required
        autoFocus
        onFocus={(e) => e.target.select()}
        className="min-w-0 flex-1 rounded-xl border-[1.5px] border-border-strong bg-background px-4 py-2.5 text-base font-semibold outline-none transition-colors focus:border-primary"
      />
      <span className="flex gap-2">
        <button
          type="submit"
          disabled={lagrer || !nytt.trim()}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-[background-color,scale,opacity] hover:bg-primary-dark active:scale-[0.98] disabled:opacity-50"
        >
          {lagrer ? "Lagrer …" : "Lagre"}
        </button>
        <button
          type="button"
          onClick={lukk}
          disabled={lagrer}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-foreground"
        >
          Avbryt
        </button>
      </span>
      {feil && (
        <span role="alert" className="text-sm font-medium text-danger-ink sm:basis-full">
          Fikk ikke lagret navnet. Prøv igjen.
        </span>
      )}
    </form>
  );
}
