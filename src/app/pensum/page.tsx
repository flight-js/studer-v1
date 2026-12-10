import Link from "next/link";
import { Pensumramme } from "@/components/pensum/Pensumramme";
import { fagSti, pensum } from "@/lib/pensumsider";
import { NAVN, sideMetadata } from "@/lib/seo";

// Oversikten over de åpne pensumsidene: alle fagene, trinn for trinn.

export const metadata = sideMetadata({
  tittel: "Pensum",
  googleTittel: `Pensum for alle fag etter LK20 – sammendrag og begreper | ${NAVN}`,
  beskrivelse:
    "Sammendrag og viktige begreper for hvert tema i hvert fag etter LK20, fra 8. trinn til Vg3 og påbygg. Øv gratis med flashcards og quiz.",
  sti: "/pensum",
  indekser: true,
});

export default function Pensum() {
  const trinn = pensum();
  const antall = trinn.reduce((s, t) => s + t.fag.reduce((n, f) => n + f.temaer.length, 0), 0);
  return (
    <Pensumramme tilbake={{ navn: "Forsiden", sti: "/" }} smuler={[{ navn: "Pensum", sti: "/pensum" }]}>
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em] leading-[1.05] text-balance">
          Alt pensum, fag for fag
        </h1>
        <p className="text-lg sm:text-xl leading-relaxed text-ink-soft text-pretty">
          Sammendrag og viktige begreper for {antall} temaer etter LK20, fra 8. trinn til Vg3 og påbygg. Velg et fag
          for å se temaene.
        </p>
      </header>

      <div className="mt-12 sm:mt-14 flex flex-col gap-12">
        {trinn.map((t) => (
          <section key={t.id} id={t.id} aria-labelledby={`trinn-${t.id}`} className="scroll-mt-24 flex flex-col gap-4">
            <h2
              id={`trinn-${t.id}`}
              className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em] pb-3 border-b border-border-strong"
            >
              {t.navn}
            </h2>
            <ul className="grid sm:grid-cols-2 gap-x-8">
              {t.fag.map((f) => (
                <li key={f.id}>
                  <Link
                    href={fagSti(f.id)}
                    className="group flex items-baseline justify-between gap-4 py-2.5 border-b border-border"
                  >
                    <span className="font-medium text-foreground group-hover:text-primary transition-colors duration-200">
                      {f.navn}
                    </span>
                    <span className="shrink-0 text-sm text-muted tabular-nums">{f.temaer.length} temaer</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Pensumramme>
  );
}
