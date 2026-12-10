import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "@/components/icons";
import { Ovknapp } from "@/components/pensum/Ovknapp";
import { Pensumramme } from "@/components/pensum/Pensumramme";
import { alleFag, appFag, beskrivelse, fagSti, finnFag, temaSti } from "@/lib/pensumsider";
import { NAVN, NETTSTED, sideMetadata } from "@/lib/seo";

// Åpen side for ett fag: alle temaene med en kort beskrivelse og lenke til
// sammendraget.

type Params = { fag: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return alleFag().map((f) => ({ fag: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const f = finnFag((await params).fag);
  if (!f) return {};
  const temaer = f.temaer.slice(0, 3).map((t) => t.navn.toLowerCase());
  return sideMetadata({
    tittel: f.fulltNavn,
    googleTittel: `${f.fulltNavn} – sammendrag av alle temaene | ${NAVN}`,
    beskrivelse: beskrivelse(
      `Sammendrag, begreper og øvinger for alle ${f.temaer.length} temaene i ${f.fulltNavn} etter LK20, blant annet ${temaer.join(", ")}.`,
      "Øv gratis med flashcards og quiz."
    ),
    sti: fagSti(f.id),
    indekser: true,
  });
}

export default async function Fagside({ params }: { params: Promise<Params> }) {
  const f = finnFag((await params).fag);
  if (!f) notFound();
  const sti = fagSti(f.id);

  return (
    <Pensumramme
      tilbake={{ navn: "Alle fag", sti: "/pensum" }}
      smuler={[
        { navn: "Pensum", sti: "/pensum" },
        { navn: f.fulltNavn, sti },
      ]}
      data={[
        {
          "@type": "ItemList",
          name: `Temaer i ${f.fulltNavn}`,
          itemListElement: f.temaer.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: t.navn,
            url: `${NETTSTED}${temaSti(f.id, t.id)}`,
          })),
        },
      ]}
    >
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold text-primary">{f.trinnNavn}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em] leading-[1.05] text-balance">
          {f.fulltNavn}
        </h1>
        <p className="text-lg sm:text-xl leading-relaxed text-ink-soft text-pretty">
          Sammendrag og viktige begreper for alle {f.temaer.length} temaene i faget, etter læreplanen{" "}
          <a
            href={f.lareplan.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-foreground transition-colors duration-200"
          >
            {f.lareplan.kode}
          </a>{" "}
          (LK20).
        </p>
        <div className="mt-3">
          <Ovknapp til={appFag(f)} tekst="Øv på faget gratis" />
        </div>
      </header>

      <section aria-labelledby="temaer" className="mt-14 sm:mt-16 flex flex-col gap-5">
        <h2 id="temaer" className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em]">
          Temaene
        </h2>
        <ol className="flex flex-col divide-y divide-border border-y border-border">
          {f.temaer.map((t, i) => (
            <li key={t.id}>
              <Link
                href={temaSti(f.id, t.id)}
                className="group -mx-3 px-3 py-4 rounded-xl flex items-start gap-4 hover:bg-surface transition-colors duration-200"
              >
                <span className="w-7 shrink-0 pt-0.5 text-sm font-semibold text-faint tabular-nums">{i + 1}</span>
                <span className="flex-1 min-w-0 flex flex-col gap-1">
                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
                    {t.navn}
                  </span>
                  <span className="text-[15px] leading-relaxed text-ink-soft">{t.intro}</span>
                </span>
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Pensumramme>
  );
}
