"use client";

import { useId, useState } from "react";
import { Bilde, Close, Kamera } from "@/components/icons";
import { MAKS_BILDER_SVAR } from "@/lib/miniprove";
import { Filfeil, krympBilde } from "@/lib/notatfiler";

// Bilder som svar på en skriveoppgave i miniprøven, for eksempel en utregning
// for hånd. «Ta bilde» åpner kameraet på mobil og nettbrett (på PC vises bare
// «Legg ved bilde»). Bildene krympes til 1600 px JPEG her i nettleseren og
// sendes til rettingen sammen med teksten; de lagres ikke.
export function Bildesvar({
  bilder,
  onEndre,
  uleselig = false,
  nr,
}: {
  bilder: string[];
  onEndre: (bilder: string[]) => void;
  uleselig?: boolean;
  nr: number;
}) {
  const id = useId();
  const [klargjor, setKlargjor] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);
  const ledig = MAKS_BILDER_SVAR - bilder.length;

  async function legg(filer: FileList | null) {
    if (!filer?.length) return;
    setFeil(null);
    const valgte = [...filer].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
    if (valgte.length > ledig) setFeil(`Du kan legge ved høyst ${MAKS_BILDER_SVAR} bilder per oppgave.`);
    if (!valgte.length || ledig <= 0) return;
    setKlargjor(true);
    try {
      const nye: string[] = [];
      for (const fil of valgte.slice(0, ledig)) nye.push(await krympBilde(fil));
      onEndre([...bilder, ...nye]);
    } catch (e) {
      setFeil(e instanceof Filfeil ? e.message : "Kunne ikke lese bildet. Prøv et annet.");
    } finally {
      setKlargjor(false);
    }
  }

  const knapp =
    "inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold border-[1.5px] border-border bg-background cursor-pointer transition-colors duration-200 hover:border-border-strong has-[:focus-visible]:border-primary has-[:disabled]:opacity-50 has-[:disabled]:cursor-default";

  return (
    <div className="flex flex-col gap-3">
      {bilder.length > 0 && (
        <ul className="flex flex-wrap gap-2.5" aria-label={`Bilder i svaret på oppgave ${nr}`}>
          {bilder.map((url, i) => (
            <li key={i} className="relative rise">
              {/* eslint-disable-next-line @next/next/no-img-element -- data-URL fra elevens kamera */}
              <img
                src={url}
                alt={`Bilde ${i + 1} av svaret`}
                className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-xl border border-border bg-sunken"
              />
              <button
                type="button"
                onClick={() => onEndre(bilder.filter((_, j) => j !== i))}
                aria-label={`Fjern bilde ${i + 1}`}
                className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center shadow-sm active:scale-95 transition-transform"
              >
                <Close size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {ledig > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${id}-kamera`} className={`${knapp} hidden pointer-coarse:inline-flex`}>
            <Kamera size={18} />
            Ta bilde
            <input
              id={`${id}-kamera`}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              disabled={klargjor}
              onChange={(e) => {
                void legg(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <label htmlFor={`${id}-bilde`} className={knapp}>
            <Bilde size={18} />
            {bilder.length ? "Legg ved flere" : "Legg ved bilde"}
            <input
              id={`${id}-bilde`}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={klargjor}
              onChange={(e) => {
                void legg(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <span className="text-xs text-faint" aria-live="polite">
            {klargjor ? "Gjør klar bildet …" : !bilder.length ? "Regnet for hånd? Ta bilde av svaret." : ""}
          </span>
        </div>
      )}

      {(feil || uleselig) && (
        <p role="alert" className="text-sm font-medium text-danger-ink">
          {feil ?? "Vi fikk ikke lest bildet godt nok. Ta et nytt, skarpt bilde i godt lys, med hele utregningen med."}
        </p>
      )}
    </div>
  );
}
