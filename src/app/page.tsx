import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Bunnlenker } from "@/components/Bunnlenker";
import { Logo } from "@/components/Logo";
import { ForsideMeny, Startside } from "@/components/Forside";
import { Bevegelse } from "@/components/forside/Bevegelse";
import { Fagkatalog } from "@/components/forside/Fagkatalog";
import { Fokusfelt } from "@/components/forside/Fokusfelt";
import { Forskning } from "@/components/forside/Forskning";
import { Ordtittel } from "@/components/forside/Ordtittel";
import { Ovingsformer } from "@/components/forside/Ovingsformer";
import { Pensumkart } from "@/components/forside/Pensumkart";
import { Premier } from "@/components/forside/Premier";
import { Sporsmalliste } from "@/components/Sporsmal";
import { ArrowRight, Check } from "@/components/icons";
import { EKSEMPEL, TELLING } from "@/lib/forsidedata";
import { DRIVER, SKOLE } from "@/lib/juridisk";
import { ARLIG_SPARING, FORDELER, GRATIS_FORDELER, PRIS, PROVEDAGER, type Plan as Abonnement } from "@/lib/priser";
import { BESKRIVELSE, DELING, NAVN, NETTSTED, SOSIALE_MEDIER, TITTEL } from "@/lib/seo";
import { FORSIDE_SPORSMAL } from "@/lib/sporsmal";

// Forsiden for utloggede. Den går fra natt (leselampa, hele pensum som prikker,
// forskningen bak og premiene) til dag (øvingsformene, fagene, prisen og spørsmål og
// svar) og tilbake til natt.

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
  "group inline-flex items-center justify-center gap-2 rounded-xl bg-merke text-pa-merke font-semibold transition-[background-color,translate,scale,box-shadow] duration-200 hover:bg-merke-dark hover:shadow-[0_14px_36px_-14px_rgba(246,224,94,0.6)] active:scale-[0.98]";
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
            <a href="#slik" className={`${menyLenke} hidden md:inline-flex`}>
              Slik funker det
            </a>
            <a href="#fag" className={`${menyLenke} hidden md:inline-flex`}>
              Fag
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
              til lampa, så teksten aldri går lenger opp enn 46 % av skjermen. */}
          <div className="relative z-10 max-w-7xl mx-auto min-h-[max(100svh,640px)] px-5 sm:px-8 pt-[max(46svh,300px)] lg:pt-0 flex flex-col justify-end pb-12 sm:pb-16 lg:pb-20">
            <div data-fokus-unnta className="max-w-[48rem] flex flex-col gap-5 sm:gap-6">
              <p className="text-sm font-medium text-background/65">For 8.&nbsp;trinn til Vg3 og påbygg · etter LK20</p>
              <h1
                id="hero-tittel"
                className="font-semibold text-[46px] leading-[0.96] sm:text-7xl lg:text-[96px] tracking-[-0.035em]"
              >
                Alt pensum.
                <br />
                Ett tema om gangen.
              </h1>
              <p className="text-[17px] sm:text-xl leading-relaxed text-background/75 max-w-[40ch]">
                Flashcards, quiz og miniprøver til hvert tema i hvert fag. Ferdig laget etter
                læreplanen, så du kan bruke tiden på å øve.
              </p>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-4 mt-2">
                <Link href="/registrer" className={`${ctaGul} px-6.5 py-4 text-base`}>
                  Kom i gang gratis
                  <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <a
                  href="#slik"
                  className="text-base font-semibold underline decoration-background/30 decoration-2 underline-offset-[6px] hover:decoration-merke transition-colors duration-200"
                >
                  Se hvordan det funker
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Slik funker det: hele pensum som prikker */}
        <section id="slik" aria-labelledby="slik-tittel" className="fs-natt relative bg-natt border-t border-natt-linje">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 lg:pt-36 pb-16 lg:pb-24">
            <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-x-16 gap-y-6 items-end pb-8 lg:pb-10">
              <Ordtittel id="slik-tittel" className={tittel}>
                Hele pensum, prikk for prikk.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-background/70 max-w-[38ch]">
                Hver prikk er ett tema i Studer – {TELLING.temaer} til sammen. Slik finner du fram til
                det du skal øve på.
              </p>
            </div>
            <Pensumkart />
          </div>
        </section>

        {/* Hvorfor det virker: forskningen bak, og hvor mye det er å øve på */}
        <section id="forskning" aria-labelledby="forskning-tittel" className="fs-natt relative bg-natt border-t border-natt-linje">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 lg:pt-36 pb-24 lg:pb-36">
            <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-x-16 gap-y-6 items-end pb-12 lg:pb-16">
              <Ordtittel id="forskning-tittel" className={tittel}>
                Øving som faktisk virker.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-background/70 max-w-[40ch]">
                Studer er bygd på de to metodene forskningen gir best karakter. Flashcards, quiz og miniprøver tester
                deg, og repetisjonen sprer øvingen utover.
              </p>
            </div>
            <Forskning />
          </div>
        </section>

        {/* Premiene: poeng for øving, byttes i ting i appen og gratis tid */}
        <section id="premier" aria-labelledby="premie-tittel" className="fs-natt relative bg-natt border-t border-natt-linje">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 lg:pt-36 pb-24 lg:pb-36">
            <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-x-16 gap-y-6 items-end pb-10 lg:pb-14">
              <Ordtittel id="premie-tittel" className={tittel}>
                Øv deg til premier.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-background/70 max-w-[40ch]">
                Quiz, miniprøver og formelmatch gir poeng – mer jo bedre det går. Øver du hver dag, blir det rundt
                50–150 poeng om dagen. Bytt dem i ting som gjør Studer til ditt eget, eller i gratis tid.
              </p>
            </div>
            <Premier />
          </div>
        </section>

        {/* Dag: øvingsformene, fagene, prisen og spørsmål og svar */}
        <div data-flate="dag" className="bg-background text-foreground">
          <section aria-labelledby="ov-tittel" className="max-w-7xl mx-auto px-5 sm:px-8 pt-24 lg:pt-36 pb-16">
            <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-6 items-end mb-12 lg:mb-16">
              <Ordtittel id="ov-tittel" className={tittel}>
                Fem måter å øve på.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-ink-soft max-w-[42ch]">
                Samme tema, fem vinkler. Bytt når det begynner å gå på autopilot. Eksemplene er fra{" "}
                {EKSEMPEL.tema} i {EKSEMPEL.fag}.
              </p>
            </div>
            <Ovingsformer />
            <p className="border-t border-border pt-8 text-lg text-ink-soft">
              Hvert tema har også et sammendrag, så du kan lese deg opp før du øver, og med Premium et tankekart. Og repetisjonen husker hvert kort og spørsmål, og tar dem fram igjen når det er på tide.
            </p>
          </section>

          <section id="fag" aria-labelledby="fag-tittel" className="bg-sunken/70 border-y border-border">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-32">
              <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-6 items-end">
                <Ordtittel id="fag-tittel" className={tittel}>
                  {`${TELLING.fag} fag, fra 8. trinn til Vg3 og påbygg.`}
                </Ordtittel>
                <p className="text-lg leading-relaxed text-ink-soft max-w-[42ch]">
                  Fellesfag og studieforberedende programfag, og fellesfagene på påbygg. Mangler faget ditt?{" "}
                  <Link
                    href="/forslag"
                    className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground"
                  >
                    Send oss et forslag
                  </Link>
                  .
                </p>
              </div>
              <Fagkatalog />
            </div>
          </section>

          <section id="priser" aria-labelledby="pris-tittel" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-36 w-full">
            <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-6 items-end mb-12 lg:mb-16">
              <Ordtittel id="pris-tittel" className={tittel}>
                Gratis å øve.
              </Ordtittel>
              <p className="text-lg leading-relaxed text-ink-soft max-w-[44ch]">
                Flashcards, quiz og sammendrag er gratis i alle fag og alle trinn, og formelmatch der det er formler. Med Premium får du
                miniprøver der KI retter skriveoppgavene dine, og hjelp når du står fast. De første {PROVEDAGER} dagene
                med Premium er gratis.
              </p>
            </div>
            <div data-vis-gruppe className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Plan
                name="Gratis"
                price={0}
                sub="For alltid, uten kort"
                fordeler={GRATIS_FORDELER}
                cta="Lag gratis konto"
                href="/registrer"
                className="sm:col-span-2 lg:col-span-1"
              />
              <Plan
                name="Premium månedlig"
                price={PRIS.maned}
                unit="/ mnd"
                sub="Betal måned for måned"
                topp={`Første ${PROVEDAGER} dager gratis`}
                fordeler={FORDELER}
                cta="Prøv Premium månedlig"
                href={`/abonnement?plan=${"maned" satisfies Abonnement}`}
              />
              <Plan
                name="Premium årlig"
                price={PRIS.ar}
                unit="/ år"
                sub={`Rundt ${Math.round(PRIS.ar / 12)} kr i måneden`}
                note={`Spar ${ARLIG_SPARING} kr`}
                topp={`Første ${PROVEDAGER} dager gratis`}
                fordeler={FORDELER}
                cta="Prøv Premium årlig"
                href={`/abonnement?plan=${"ar" satisfies Abonnement}`}
                featured
              />
            </div>
          </section>

          <section id="sporsmal" aria-labelledby="sporsmal-tittel" className="border-t border-border">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-36 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-16 gap-y-10 items-start">
              <div className="flex flex-col gap-5 lg:sticky lg:top-28">
                <Ordtittel id="sporsmal-tittel" className={tittel}>
                  Spørsmål og svar.
                </Ordtittel>
                <p className="text-lg leading-relaxed text-ink-soft max-w-[36ch]">
                  Det folk lurer på før de prøver.{" "}
                  <Link
                    href="/hjelp"
                    className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground"
                  >
                    Se alle spørsmålene
                  </Link>
                  .
                </p>
              </div>
              <Sporsmalliste liste={FORSIDE_SPORSMAL} vis />
            </div>
          </section>
        </div>

        {/* Natt igjen: avslutning */}
        <section data-lampelys aria-labelledby="slutt-tittel" className="fs-natt relative isolate overflow-hidden bg-natt">
          <div
            data-glod
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[min(960px,130vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_closest-side,rgba(255,217,140,0.15),rgba(255,217,140,0.045)_55%,transparent)]"
          />
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-28 lg:py-44 flex flex-col items-start gap-8">
            <Ordtittel
              id="slutt-tittel"
              className="font-semibold text-[52px] leading-[0.94] sm:text-7xl lg:text-[112px] tracking-[-0.04em] max-w-[11ch]"
            >
              Neste prøve kommer. Vær klar.
            </Ordtittel>
            <p className="text-lg sm:text-xl leading-relaxed text-background/70 max-w-[40ch]">
              Lag en gratis konto og øv i alle fag. Vil du ha KI-retting og AI-hjelp, kan du prøve Premium gratis i{" "}
              {PROVEDAGER} dager.
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 mt-2">
              <Link href="/registrer" className={`${ctaGul} px-6.5 py-4 text-base`}>
                Kom i gang gratis
                <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/logg-inn"
                className="text-base font-semibold underline decoration-background/30 decoration-2 underline-offset-[6px] hover:decoration-merke transition-colors duration-200"
              >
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

// Ett plankort i prisseksjonen. Premium-kortene har «topp» (prøveperioden) og
// sier at alt i Gratis er med.
function Plan({
  name,
  price,
  unit,
  sub,
  note,
  topp,
  fordeler,
  cta,
  href,
  featured,
  className = "",
}: {
  name: string;
  price: number;
  unit?: string;
  sub: string;
  note?: string;
  topp?: string;
  fordeler: string[];
  cta: string;
  href: string;
  featured?: boolean;
  className?: string;
}) {
  return (
    <div
      data-vis
      className={`rounded-3xl p-7 sm:p-8 flex flex-col gap-6 ${className} ${
        featured ? "fs-natt bg-natt text-background shadow-lift" : "bg-surface border border-border"
      }`}
    >
      <div className="flex items-center justify-between h-7">
        <span className={`text-sm font-semibold ${featured ? "text-background/70" : "text-muted"}`}>{name}</span>
        {note && (
          <span className="text-xs font-semibold bg-merke text-pa-merke px-2.5 py-1 rounded-md">{note}</span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-5xl font-semibold tabular-nums tracking-[-0.02em]">{price} kr</span>
          {unit && <span className={`text-sm ${featured ? "text-background/60" : "text-muted"}`}>{unit}</span>}
        </div>
        <span className={`text-sm ${featured ? "text-background/60" : "text-muted"}`}>{sub}</span>
      </div>
      <ul className={`flex flex-col gap-3 text-sm ${featured ? "text-background/80" : "text-ink-soft"}`}>
        {topp && (
          <li className={`flex items-start gap-2.5 font-semibold ${featured ? "text-merke" : "text-foreground"}`}>
            <Check size={16} className="shrink-0 mt-0.5" />
            {topp}
          </li>
        )}
        {topp && (
          <li className={`pt-1 text-xs font-semibold ${featured ? "text-background/55" : "text-muted"}`}>
            Alt i Gratis, og:
          </li>
        )}
        {fordeler.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <Check size={16} className={`shrink-0 mt-0.5 ${featured ? "text-background/50" : "text-faint"}`} />
            {f}
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className={`mt-auto text-center px-4 py-3.5 rounded-xl text-sm font-semibold transition-[background-color,translate,scale,border-color] duration-200 active:scale-[0.98] ${
          featured
            ? "bg-merke text-pa-merke hover:bg-merke-dark"
            : "bg-foreground text-background hover:bg-black"
        }`}
      >
        {cta}
      </Link>
    </div>
  );
}
