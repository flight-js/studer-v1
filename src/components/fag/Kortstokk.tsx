import Link from "next/link";
import type { TrinnMedFag } from "@/lib/pensum";

// Fargen på kortet: papiret blir lysere jo lenger fram i bunken kortet ligger, og
// elevens eget trinn er gult. Det åpne kortet (Trinnkort) har samme farge.
export const kortfarge = (nr: number, ditt: boolean) =>
  ({
    "--i": nr,
    "--farge": ditt ? "var(--merke)" : `color-mix(in oklab, var(--papir) ${62 + nr * 6}%, var(--papir-bak))`,
  }) as React.CSSProperties;

// Trinnene som en bunke kort. Man ser toppen av hvert kort, og trykker på det man vil ha.
// Bevegelsene mellom bunken og det åpne kortet ligger i flytt.ts.
export function Kortstokk({
  alleTrinn,
  ditt,
  adresse,
  stig,
  velg,
}: {
  alleTrinn: TrinnMedFag[];
  // Trinnet eleven har valgt på kontoen sin.
  ditt: string | null | undefined;
  adresse: (id: string) => string;
  // Kortene spres utover når siden åpnes.
  stig: boolean;
  velg: (id: string) => void;
}) {
  return (
    <ul aria-label="Trinn" className="ks-bunke">
      {alleTrinn.map((t, i) => {
        const mitt = t.id === ditt;
        const tekst = `${mitt ? "Ditt trinn, " : ""}${t.fag.length} fag`;
        return (
          <li key={t.id} data-ditt={mitt || undefined} className={stig ? "ks-spre" : ""} style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={adresse(t.id)}
              prefetch={false}
              data-innad
              data-kort={t.id}
              data-ditt={mitt || undefined}
              data-sist={i === alleTrinn.length - 1 || undefined}
              scroll={false}
              aria-label={`${t.navn}, ${tekst}`}
              onClick={(e) => {
                // Nytt vindu og lignende styrer nettleseren selv.
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                velg(t.id);
              }}
              className="ks-papir ks-kort"
              style={kortfarge(i, mitt)}
            >
              <span data-navn className={`font-display font-semibold leading-none tracking-[-0.025em] ${mitt ? "text-[34px] sm:text-[40px]" : "text-[27px] sm:text-[31px]"}`}>
                {t.navn}
              </span>
              <span data-tekst className={`text-sm tabular-nums ${mitt ? "font-semibold" : "text-ink-soft"}`}>
                {tekst}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
