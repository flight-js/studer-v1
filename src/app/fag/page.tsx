"use client";

import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppBar } from "@/components/AppBar";
import { Fagregister, type Oppslag } from "@/components/fag/Fagregister";
import { Fagside } from "@/components/fag/Fagside";
import { fly, maal, type Overgang } from "@/components/fag/flytt";
import { Bryter } from "@/components/forside/Bryter";
import { Logo } from "@/components/Logo";
import { Premiumkort } from "@/components/Las";
import { Feil, KreverInnlogging, Laster } from "@/components/Tilstand";
import { Tips } from "@/components/Tips";
import { useAuth, useTilgang } from "@/lib/auth";
import { status } from "@/lib/fagvalg";
import { hentKatalog, hentTrinnFremdrift, hentTrinnTemaer, prosentGjennomgatt } from "@/lib/pensum";
import { TIPS } from "@/lib/tips";
import { useHent } from "@/lib/useHent";

export default function FagvalgPage() {
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/" backLabel={<Logo className="text-xl text-foreground" />} />
      <Suspense fallback={<Laster />}>
        <Fagvalg />
      </Suspense>
    </div>
  );
}

const adresse = (trinnId: string, fagId?: string) =>
  `/fag?trinn=${encodeURIComponent(trinnId)}${fagId ? `&fag=${encodeURIComponent(fagId)}` : ""}`;

// Hvor langt ned i fagene eleven var, per trinn, så man kommer tilbake til samme sted.
const rullet = new Map<string, number>();
// Overskriften kommer ord for ord bare første gang siden åpnes, så den ikke
// forsinker dem som er innom hver dag.
let hilst = false;

// Hvordan visningen kommer inn: «inn» = rutene og radene etter hverandre, «fly» =
// navnet og prikkene flyr mellom faget og registeret, «ro» = står der med en gang
// (tilbake med sveip eller nettleserknappen, som har sin egen animasjon).
type Ankomst = "inn" | "fly" | "ro";

function Fagvalg() {
  const params = useSearchParams();
  const { bruker, laster, profil } = useAuth();
  const tilgang = useTilgang();
  // Antall temaer er bare synlig for innloggede, så katalogen hentes per bruker.
  const katalog = useHent(bruker ? `katalog:${bruker.id}` : null, hentKatalog);

  const alleTrinn = katalog.data ?? [];
  // Uten trinn i adressen er ingenting valgt – eleven velger selv.
  const trinn = alleTrinn.find((t) => t.id === params.get("trinn"));
  const fag = trinn?.fag.find((f) => f.id === params.get("fag"));

  const fagIder = trinn?.fag.map((f) => f.id) ?? [];
  const nokkel = bruker && trinn ? `${trinn.id}:${bruker.id}` : null;
  const temaer = useHent(nokkel && `trinntemaer:${nokkel}`, () => hentTrinnTemaer(fagIder));
  const fremdrift = useHent(nokkel && `trinnfremdrift:${nokkel}`, () => hentTrinnFremdrift(fagIder));

  const visning = useRef<HTMLDivElement>(null);
  const overgang = useRef<Overgang | null>(null);
  const forrige = useRef<string | null>(null);
  const [ankomst, setAnkomst] = useState<Ankomst>("inn");
  const [hils, setHils] = useState(() => !hilst);
  useEffect(() => {
    hilst = true;
    // Se apneFag: gjelder bare registeret, ikke sidene man går videre til herfra.
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (overgang.current) return;
      setAnkomst("ro");
      setHils(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const velgTrinn = (id: string) => {
    setAnkomst("inn");
    window.history.replaceState(null, "", adresse(id));
  };

  const apneFag = (fagId: string, el: HTMLElement) => {
    if (!trinn) return;
    overgang.current = maal(fagId, el);
    rullet.set(trinn.id, window.scrollY);
    setAnkomst("fly");
    setHils(false);
    // Vi ruller selv når man kommer tilbake. Ellers hopper nettleseren før fagene er tegnet.
    window.history.scrollRestoration = "manual";
    window.history.pushState({ fraRegisteret: true }, "", adresse(trinn.id, fagId));
    window.history.scrollRestoration = "auto";
  };

  const tilRegisteret = () => {
    if (!trinn || !fag) return;
    overgang.current = maal(fag.id, visning.current);
    setAnkomst("fly");
    // Samme vei tilbake som med sveip når man kom fra registeret. Ellers (fra
    // startsiden eller et tema) byttes faget ut, så «tilbake» ikke går i ring.
    if (window.history.state?.fraRegisteret) window.history.back();
    else window.history.replaceState(null, "", adresse(trinn.id));
  };

  // Etter et bytte mellom registeret og et fag: riktig plass på siden, fokus der
  // eleven er, og så flyr navnet og prikkene dit de skal.
  const sted = trinn ? `${trinn.id}/${fag?.id ?? ""}` : null;
  useLayoutEffect(() => {
    const fra = forrige.current;
    forrige.current = sted;
    const el = visning.current;
    const flyr = overgang.current;
    overgang.current = null;
    if (!el || !sted || !fra || !trinn) return;

    if (fag) {
      window.scrollTo({ top: 0, behavior: "instant" });
      el.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      if (flyr) fly(el, flyr);
      return;
    }
    const [fraTrinn, fraFag] = fra.split("/");
    if (!fraFag || fraTrinn !== trinn.id) return;
    const rute = el.querySelector<HTMLElement>(`[data-rute="${CSS.escape(fraFag)}"]`);
    const y = rullet.get(trinn.id);
    if (y != null) window.scrollTo({ top: y, behavior: "instant" });
    const b = rute?.getBoundingClientRect();
    if (b && (b.top < 64 || b.bottom > window.innerHeight)) rute?.scrollIntoView({ block: "center", behavior: "instant" });
    rute?.querySelector("a")?.focus({ preventScroll: true });
    if (rute && flyr) {
      const andre = Array.from(el.querySelectorAll("[data-topp], [data-rute]")).filter((x) => x !== rute);
      fly(rute, flyr, [...andre, ...rute.querySelectorAll("[data-tekst]")]);
    }
  }, [sted, trinn, fag]);

  if (!laster && !bruker) {
    return (
      <KreverInnlogging
        tittel="Logg inn for å se fagene"
        tekst="Du trenger en konto for å se fag, temaer og øvinger. Det er gratis å lage konto."
      />
    );
  }
  if (katalog.feil) return <Feil tekst="Fikk ikke hentet fagene. Sjekk nettet og prøv igjen." href="/" lenketekst="Til forsiden" />;
  if (!katalog.data) return <Laster tekst="Henter fag" />;

  const oppslag: Oppslag[] = trinn
    ? trinn.fag.map((f) => {
        const egne = temaer.data?.[f.id] ?? [];
        const { iGang } = status(egne, fremdrift.data);
        return {
          id: f.id,
          href: adresse(trinn.id, f.id),
          navn: f.navn,
          prikker: Array.from({ length: f.antallTemaer }, (_, i) =>
            egne[i] ? prosentGjennomgatt(fremdrift.data?.[egne[i].id]) : 0
          ),
          tekst: !f.antallTemaer ? "Kommer snart" : `${f.antallTemaer} temaer${iGang ? `, ${iGang} i gang` : ""}`,
        };
      })
    : alleTrinn.map((t) => ({
        id: t.id,
        href: adresse(t.id),
        navn: t.navn,
        prikker: [],
        tekst: `${t.fag.length} fag${t.id === profil?.trinn ? ", ditt trinn" : ""}`,
      }));

  return (
    <main
      id="innhold"
      className={`px-5 sm:px-8 pt-8 sm:pt-12 pb-24 flex flex-col gap-16 max-w-5xl w-full mx-auto ${ankomst === "ro" ? "fv-ro" : ""}`}
    >
      {bruker && <Tips tips={TIPS.fag} flytende />}

      <div ref={visning} key={fag?.id ?? "registeret"}>
        {trinn && fag ? (
          <Fagside
            fag={fag}
            trinnNavn={trinn.navn}
            tilbakeHref={adresse(trinn.id)}
            tilbake={tilRegisteret}
            temaer={temaer.data ? (temaer.data[fag.id] ?? []) : undefined}
            fremdrift={fremdrift.data}
            feil={!!temaer.feil}
            flyr={ankomst === "fly"}
            visPremium={!tilgang.laster && !tilgang.premium}
          />
        ) : (
          <div className="flex flex-col gap-9 sm:gap-12">
            <div data-topp className="flex flex-col gap-6 sm:gap-8">
              <Overskrift animert={hils} />
              {trinn ? (
                <Bryter
                  navn="Velg trinn"
                  flate="dag"
                  valg={alleTrinn}
                  valgt={alleTrinn.indexOf(trinn)}
                  velg={(i) => velgTrinn(alleTrinn[i].id)}
                  className="grid grid-cols-4 sm:inline-grid sm:grid-cols-7 sm:self-start"
                  knapp="min-h-11 px-2 sm:px-5"
                />
              ) : (
                <p className="text-lg text-ink-soft">Velg trinnet ditt, så får du opp fagene.</p>
              )}
            </div>
            <Fagregister
              key={trinn?.id ?? "trinn"}
              navn={trinn ? `Fag på ${trinn.navn}` : "Trinn"}
              oppslag={oppslag}
              stor={!trinn}
              stig={ankomst !== "fly"}
              velg={trinn ? apneFag : velgTrinn}
            />
          </div>
        )}
      </div>

      <Premiumkort neste={trinn ? adresse(trinn.id, fag?.id) : "/fag"} />
    </main>
  );
}

const TITTEL = ["Hva", "vil", "du", "øve", "på?"];

function Overskrift({ animert }: { animert: boolean }) {
  return (
    <h1 className="text-[clamp(46px,14.4vw,88px)] font-semibold leading-[0.95] tracking-[-0.04em] text-balance">
      {animert ? (
        <>
          <span className="sr-only">{TITTEL.join(" ")}</span>
          <span aria-hidden="true" className="fs-stig">
            {TITTEL.map((ord, i) => (
              <Fragment key={ord}>
                <span>
                  <span style={{ "--i": i } as React.CSSProperties}>{ord}</span>
                </span>{" "}
              </Fragment>
            ))}
          </span>
        </>
      ) : (
        TITTEL.join(" ")
      )}
    </h1>
  );
}
