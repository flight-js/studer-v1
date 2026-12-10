import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { Sammendragtekst } from "@/components/ovinger/Sammendragtekst";
import { Ovknapp } from "@/components/pensum/Ovknapp";
import { Pensumramme } from "@/components/pensum/Pensumramme";
import { alleFag, appTema, beskrivelse, fagSti, finnFag, temaSti } from "@/lib/pensumsider";
import { NAVN, NETTSTED, sideMetadata } from "@/lib/seo";

// Åpen side for ett tema: hele sammendraget, formlene, begrepene og
// kompetansemålene, så eleven finner temaet i Google. Øvingene krever konto.

type Params = { fag: string; tema: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return alleFag().flatMap((f) => f.temaer.map((t) => ({ fag: f.id, tema: t.id })));
}

function finn({ fag, tema }: Params) {
  const f = finnFag(fag);
  const i = f?.temaer.findIndex((t) => t.id === tema) ?? -1;
  return f && i >= 0 ? { f, t: f.temaer[i], i } : null;
}

// Antall begreper som vises her. Resten er i flashcardene.
const VIS_KORT = 8;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const funnet = finn(await params);
  if (!funnet) return {};
  const { f, t } = funnet;
  return sideMetadata({
    tittel: `${t.navn} – ${f.fulltNavn}`,
    googleTittel: `${t.navn} (${f.fulltNavn}) – sammendrag | ${NAVN}`,
    beskrivelse: beskrivelse(t.intro, "Les sammendraget og øv gratis med flashcards og quiz."),
    sti: temaSti(f.id, t.id),
    indekser: true,
  });
}

export default async function Temaside({ params }: { params: Promise<Params> }) {
  const funnet = finn(await params);
  if (!funnet) notFound();
  const { f, t, i } = funnet;
  const forrige = f.temaer[i - 1];
  const neste = f.temaer[i + 1];
  const sti = temaSti(f.id, t.id);
  const ovelser = [
    `${t.antallKort} flashcards`,
    `${t.antallQuiz} quizspørsmål`,
    ...(t.formler.length >= 3 ? ["formelmatch"] : []),
  ];

  return (
    <Pensumramme
      tilbake={{ navn: f.fulltNavn, sti: fagSti(f.id) }}
      smuler={[
        { navn: "Pensum", sti: "/pensum" },
        { navn: f.fulltNavn, sti: fagSti(f.id) },
        { navn: t.navn, sti },
      ]}
      data={[
        {
          "@type": "LearningResource",
          name: t.navn,
          description: t.intro,
          url: `${NETTSTED}${sti}`,
          inLanguage: "nb",
          learningResourceType: "Sammendrag",
          educationalLevel: f.trinnNavn,
          isAccessibleForFree: true,
          ...(t.kompetansemaal.length && { teaches: t.kompetansemaal }),
          isPartOf: { "@type": "Course", name: f.fulltNavn, url: `${NETTSTED}${fagSti(f.id)}` },
          provider: { "@type": "Organization", name: NAVN, url: NETTSTED },
        },
      ]}
    >
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold text-primary">{f.fulltNavn}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em] leading-[1.05] text-balance">
          {t.navn}
        </h1>
        <p className="text-lg sm:text-xl leading-relaxed text-ink-soft text-pretty">{t.intro}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Ovknapp til={appTema(f.id, t.id)} tekst="Øv på temaet gratis" />
          <p className="text-sm text-muted">{ovelser.join(" · ")}</p>
        </div>
      </header>

      <article aria-labelledby="sammendrag" className="mt-14 sm:mt-16 flex flex-col gap-6">
        <p id="sammendrag" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          Sammendrag
        </p>
        <Sammendragtekst kilde={t.sammendrag} />
      </article>

      {t.formler.length > 0 && (
        <section aria-labelledby="formler" className="mt-14 flex flex-col gap-5">
          <h2 id="formler" className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em]">
            Formler
          </h2>
          <ul className="grid sm:grid-cols-2 gap-3">
            {t.formler.map((formel) => (
              <li
                key={`${formel.navn}${formel.venstre}`}
                className="rounded-xl bg-surface border border-border px-4 py-3.5 flex flex-col gap-1"
              >
                <span className="text-sm text-muted">{formel.navn}</span>
                <span className="text-[17px] font-medium text-foreground tabular-nums">
                  {formel.venstre} = {formel.hoyre}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {t.kort.length > 0 && (
        <section aria-labelledby="begreper" className="mt-14 flex flex-col gap-5">
          <h2 id="begreper" className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em]">
            Viktige begreper
          </h2>
          <dl className="flex flex-col divide-y divide-border border-y border-border">
            {t.kort.slice(0, VIS_KORT).map((k) => (
              <div key={k.term} className="py-4 grid sm:grid-cols-[minmax(0,13rem)_1fr] gap-x-6 gap-y-1">
                <dt className="font-semibold text-foreground">{k.term}</dt>
                <dd className="text-ink-soft leading-relaxed">{k.def}</dd>
              </div>
            ))}
          </dl>
          {t.antallKort > VIS_KORT && (
            <p className="text-sm text-muted">Flashcardene i Studer har alle {t.antallKort} begrepene i temaet.</p>
          )}
        </section>
      )}

      {t.kompetansemaal.length > 0 && (
        <section aria-labelledby="kompetansemaal" className="mt-14 flex flex-col gap-4">
          <h2 id="kompetansemaal" className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em]">
            Kompetansemål
          </h2>
          <p className="text-ink-soft leading-relaxed">
            Temaet hører til disse målene i læreplanen ({f.lareplan.kode}). Eleven skal kunne
          </p>
          <ul className="flex flex-col gap-2.5">
            {t.kompetansemaal.map((m) => (
              <li key={m} className="flex gap-3 text-ink-soft leading-relaxed">
                <span className="mt-[0.68em] w-1.5 h-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
          <a
            href={f.lareplan.url}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start text-sm font-medium text-primary hover:text-primary-dark transition-colors duration-200"
          >
            Hele læreplanen hos Udir
          </a>
        </section>
      )}

      <section
        aria-labelledby="ov"
        className="mt-16 rounded-2xl bg-surface border border-border p-6 sm:p-8 flex flex-col items-start gap-4"
      >
        <h2 id="ov" className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.015em] text-balance">
          Øv på temaet
        </h2>
        <p className="text-ink-soft leading-relaxed text-pretty">
          I Studer har temaet {ovelser.join(", ").replace(/, ([^,]*)$/, " og $1")}. Du ser hva du kan og hva du bør
          øve mer på. Det er gratis – du trenger bare en konto.
        </p>
        <Ovknapp til={appTema(f.id, t.id)} tekst="Kom i gang gratis" className="mt-1" />
      </section>

      <nav aria-label="Andre temaer i faget" className="mt-14 grid sm:grid-cols-2 gap-3">
        {forrige ? (
          <Link
            href={temaSti(f.id, forrige.id)}
            className="rounded-xl border border-border px-4 py-3.5 flex flex-col gap-1 hover:border-border-strong hover:bg-surface transition-colors duration-200"
          >
            <span className="flex items-center gap-1 text-sm text-muted">
              <ChevronLeft size={15} aria-hidden="true" /> Forrige tema
            </span>
            <span className="font-semibold text-foreground">{forrige.navn}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        <Link
          href={neste ? temaSti(f.id, neste.id) : fagSti(f.id)}
          className="rounded-xl border border-border px-4 py-3.5 flex flex-col items-end gap-1 text-right hover:border-border-strong hover:bg-surface transition-colors duration-200"
        >
          <span className="flex items-center gap-1 text-sm text-muted">
            {neste ? "Neste tema" : "Alle temaene"} <ChevronRight size={15} aria-hidden="true" />
          </span>
          <span className="font-semibold text-foreground">{neste ? neste.navn : f.fulltNavn}</span>
        </Link>
      </nav>
    </Pensumramme>
  );
}
