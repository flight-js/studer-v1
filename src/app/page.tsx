import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Bunnlenker } from "@/components/Bunnlenker";
import { Logo } from "@/components/Logo";
import { ForsideMeny, Startside } from "@/components/Forside";
import { Bevegelse } from "@/components/forside/Bevegelse";
import { Fagfinner } from "@/components/forside/Fagfinner";
import { Fokusfelt } from "@/components/forside/Fokusfelt";
import { Forskning } from "@/components/forside/Forskning";
import { Ordtittel } from "@/components/forside/Ordtittel";
import { Ovingsformer } from "@/components/forside/Ovingsformer";
import { Priser } from "@/components/forside/Priser";
import { Sporsmalliste } from "@/components/Sporsmal";
import { ArrowRight } from "@/components/icons";
import { TELLING } from "@/lib/forsidedata";
import { DRIVER, SKOLE } from "@/lib/juridisk";
import { BESKRIVELSE, DELING, NAVN, NETTSTED, SOSIALE_MEDIER, TITTEL } from "@/lib/seo";
import { FORSIDE_SPORSMAL } from "@/lib/sporsmal";

// Forsiden for utloggede. Leselampa viser én ting om gangen: hver seksjon har
// én idé man kan ta på. Den går fra natt (lampa og fagene som prikker) til dag
// (øvingene, forskningen, prisen og spørsmål) og tilbake til natt.

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...DELING, title: TITTEL, description: BESKRIVELSE, url: "/" },
};

export const viewport: Viewport = {
  themeColor: "#0f1014",
};

// Strukturerte data, så Google vet hva Studer er og viser riktig navn og logo.
const strukturerteData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${NETTSTED}/#organisasjon`,
      name: NAVN,
      url: NETTSTED,
      logo: `${NETTSTED}/apple-touch-icon.png`,
      email: "kontakt@studer.no",
      sameAs: SOSIALE_MEDIER.flatMap((p) => (p.url ? [p.url] : [])),
    },
    {
      "@type": "WebSite",
      "@id": `${NETTSTED}/#nettsted`,
      name: NAVN,
      // Google bruker dette som navnet på nettstedet i søkeresultatene.
      alternateName: "studer.no",
      url: NETTSTED,
      inLanguage: "nb-NO",
      publisher: { "@id": `${NETTSTED}/#organisasjon` },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // Faste data fra koden, ingen brukerinnhold – trygt å sette inn som de er.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(strukturerteData) }}
      />
      <Startside>
        <Markedsside />
      </Startside>
    </>
  );
}

const ctaGul =
  "group trykk trykk-gul inline-flex items-center justify-center gap-2 rounded-xl px-6.5 py-4 text-base font-semibold bg-merke text-pa-merke hover:bg-merke-dark";
const lenkeNatt =
  "font-semibold underline decoration-background/30 decoration-2 underline-offset-[6px] hover:decoration-merke transition-colors duration-200";
const menyLenke =
  "fs-menylenke px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200";
const menyKnapp =
  "fs-menyknapp inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-[background-color,translate,scale] duration-200 active:scale-[0.98]";
const tittel = "font-semibold tracking-[-0.03em] leading-[0.98] text-5xl sm:text-6xl lg:text-7xl";

function Markedsside() {
  return (
    <div data-forside className="kun-utlogget flex flex-col flex-1 bg-natt text-background">
      <Bevegelse />

      <header className="fs-meny fs-natt fixed inset-x-0 top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-5 sm:px-8 h-16">
          <Link href="/" aria-label="Studer – forsiden" className="rounded-md">
            <Logo className="text-[26px]" />
          </Link>
          <nav aria-label="Hovedmeny" className="flex items-center gap-1 sm:gap-2">
            <a href="#fag" className={`${menyLenke} hidden md:inline-flex`}>
              Fag
            </a>
            <a href="#slik" className={`${menyLenke} hidden md:inline-flex`}>
              Prøv en øving
            </a>
            <a href="#priser" className={`${menyLenke} hidden md:inline-flex`}>
              Priser
            </a>
            <ForsideMeny lenke={`${menyLenke} inline-flex`} knapp={menyKnapp} />
          </nav>
        </div>
      </header>

      <main id="innhold">
        {/* Hero: leselampa */}
        <section aria-labelledby="hero-tittel" className="fs-natt relative isolate overflow-hidden bg-natt">
          <Fokusfelt />
          {/* På mobil og nettbrett står ordene over teksten: pt holder av plass
              til lampa, så teksten aldri går lenger opp enn 36 % av skjermen. */}
          <div data-dybde="ut" className="relative z-10 max-w-7xl mx-auto min-h-[max(100svh,640px)] px-5 sm:px-8 pt-[max(36svh,210px)] lg:pt-0 flex flex-col justify-end pb-10 sm:pb-16 lg:pb-20">
            <div data-fokus-unnta className="w-fit flex flex-col gap-5 sm:gap-7">
              <h1
                id="hero-tittel"
                className="fs-stig font-semibold text-[clamp(46px,14.2vw,84px)] lg:text-[clamp(92px,8.4vw,128px)] leading-[0.94] tracking-[-0.04em]"
              >
                {["Alt", "pensum."].map((o, i) => (
                  <Stig key={o} i={i}>
                    {o}
                  </Stig>
                ))}
                <br />
                {["Ett", "tema", "om", "gangen."].map((o, i) => (
                  <Stig key={o} i={i + 2}>
                    {o}
                  </Stig>
                ))}
              </h1>
              <p className="fs-folg text-[17px] sm:text-xl leading-relaxed text-background/75 max-w-[44ch]">
                Flashcards, quiz og miniprøver til alle temaene i {TELLING.fag} fag, fra 8.&nbsp;trinn til Vg3 og påbygg.
                Ferdig laget etter læreplanen.
              </p>
              <div className="fs-folg flex flex-wrap items-center gap-x-7 gap-y-4 mt-1" style={{ "--i": 1 } as React.CSSProperties}>
                <Link href="/registrer" className={ctaGul}>
                  Kom i gang gratis
                  <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <a href="#slik" className={`${lenkeNatt} text-base`}>
                  Prøv en øving først
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Finn faget ditt: hele pensum som prikker, og fagene i trinnet man velger */}
        <section id="fag" aria-labelledby="fag-tittel" className="fs-natt relative overflow-hidden bg-natt border-t border-natt-linje">
          <div data-dybde="ut" className="max-w-7xl mx-auto px-5 sm:px-8 pt-20 lg:pt-32 pb-24 lg:pb-32">
            <div className="flex flex-col gap-5 pb-8 lg:pb-10">
              <Ordtittel id="fag-tittel" className={tittel}>
                Finn faget ditt.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-background/70 max-w-[44ch]">
                Hver prikk er ett tema i Studer, {TELLING.temaer} til sammen. Velg trinnet ditt.
              </p>
            </div>
            <Fagfinner />
          </div>
        </section>

        {/* Dag: øvingene, forskningen, prisen og spørsmål og svar */}
        <div data-flate="dag" className="relative bg-background text-foreground overflow-x-clip rounded-[1.75rem] lg:rounded-[3rem]">
          <section id="slik" aria-labelledby="ov-tittel" className="max-w-7xl mx-auto px-5 sm:px-8 pt-20 lg:pt-32 pb-20 lg:pb-32">
            <div className="flex flex-col gap-5 mb-8 lg:mb-14">
              <Ordtittel id="ov-tittel" className={tittel}>
                Prøv en øving.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-ink-soft max-w-[44ch]">
                Samme tema, fem vinkler. Bytt når det begynner å gå på autopilot.
              </p>
            </div>
            <Ovingsformer />
            <p className="mt-12 lg:mt-16 text-lg leading-relaxed text-ink-soft max-w-[62ch]">
              Alle temaene har også et sammendrag. Studer husker det du bommer på og tar det fram igjen, og poengene du
              samler, kan du bytte i merker, fargetemaer og en ekstra uke med Premium.
            </p>
          </section>

          <section id="forskning" aria-labelledby="forskning-tittel" className="bg-sunken/70 border-y border-border">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-32">
              <div className="flex flex-col gap-5 mb-10 lg:mb-14">
                <Ordtittel id="forskning-tittel" className={tittel}>
                  Øving som faktisk virker.
                </Ordtittel>
                <p className="text-lg leading-relaxed text-ink-soft max-w-[50ch]">
                  Noen studenter leste en tekst om igjen. Andre testet seg selv, slik du gjør med flashcards, quiz og
                  miniprøver. Se hva som var igjen en uke senere.
                </p>
              </div>
              <Forskning />
            </div>
          </section>

          <section id="priser" aria-labelledby="pris-tittel" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-32 w-full">
            <div className="flex flex-col gap-5 mb-10 lg:mb-14">
              <Ordtittel id="pris-tittel" className={tittel}>
                Gratis å øve.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-ink-soft max-w-[46ch]">
                Med Premium retter KI skriveoppgavene dine og hjelper deg når du står fast.
              </p>
            </div>
            <Priser />
          </section>

          <section id="sporsmal" aria-labelledby="sporsmal-tittel" className="border-t border-border">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-28 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-8 items-start">
              <div className="flex flex-col gap-5">
                <Ordtittel id="sporsmal-tittel" className={tittel}>
                  Lurer du på noe?
                </Ordtittel>
                <p className="text-lg">
                  <Link
                    href="/hjelp"
                    className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground transition-colors duration-200"
                  >
                    Se alle spørsmålene
                  </Link>
                </p>
              </div>
              <Sporsmalliste liste={FORSIDE_SPORSMAL} vis />
            </div>
          </section>
        </div>

        {/* Natt igjen: avslutning */}
        <section data-lampelys aria-labelledby="slutt-tittel" className="fs-natt relative isolate overflow-hidden bg-natt">
          <div data-lys aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[min(960px,130vw)] -translate-x-1/2 -translate-y-1/2">
            <div
              data-glod
              className="size-full rounded-full bg-[radial-gradient(circle_closest-side,rgba(255,217,140,0.2),rgba(255,217,140,0.06)_55%,transparent)]"
            />
          </div>
          <div data-dybde="inn" className="max-w-7xl mx-auto px-5 sm:px-8 py-28 lg:py-44 flex flex-col items-start gap-8">
            <h2
              id="slutt-tittel"
              className="fs-stig font-semibold text-[clamp(50px,14.2vw,84px)] lg:text-[clamp(92px,8.4vw,128px)] leading-[0.94] tracking-[-0.04em] max-w-[11ch]"
            >
              {["Neste", "prøve", "kommer.", "Vær", "klar."].map((o, i) => (
                <Stig key={o} i={i}>
                  {o}
                </Stig>
              ))}
            </h2>
            <p className="fs-folg text-lg sm:text-xl leading-relaxed text-background/70 max-w-[40ch]">
              Lag en gratis konto, finn faget og start med ett tema.
            </p>
            <div className="fs-folg flex flex-wrap items-center gap-x-7 gap-y-4 mt-2" style={{ "--i": 1 } as React.CSSProperties}>
              <Link href="/registrer" className={ctaGul}>
                Kom i gang gratis
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link href="/logg-inn" className={`${lenkeNatt} text-base`}>
                Har du konto? Logg inn
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="fs-natt bg-natt border-t border-natt-linje">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 flex flex-col gap-10">
          <div className="flex flex-col gap-4">
            <Logo className="text-3xl self-start" />
            <p className="text-sm text-background/60 max-w-[46ch]">
              {DRIVER} er en ungdomsbedrift{SKOLE ? ` ved ${SKOLE}` : ""}.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between border-t border-natt-linje pt-6">
            <Bunnlenker mork className="flex-1" />
            <span className="text-sm text-background/45">© 2026 studer</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Ett ord i overskriften i heroen og avslutningen: en maske, og ordet som glir
// opp i den (.fs-stig). --i gir rekkefølgen.
function Stig({ i, children }: { i: number; children: string }) {
  return (
    <>
      <span>
        <span style={{ "--i": i } as React.CSSProperties}>{children}</span>
      </span>{" "}
    </>
  );
}
