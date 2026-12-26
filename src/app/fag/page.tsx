"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppBar } from "@/components/AppBar";
import { Fagside } from "@/components/fag/Fagside";
import { apneFaget, leggTilbake, lukkFaget, taOpp, type Overgang } from "@/components/fag/flytt";
import { Kortstokk } from "@/components/fag/Kortstokk";
import { Trinnkort } from "@/components/fag/Trinnkort";
import { Logo } from "@/components/Logo";
import { Premiumkort } from "@/components/Las";
import { Stigtittel } from "@/components/Stigtittel";
import { Feil, KreverInnlogging, Laster } from "@/components/Tilstand";
import { Tips } from "@/components/Tips";
import { useAuth, useTilgang } from "@/lib/auth";
import { begyntForst, status } from "@/lib/fagvalg";
import { hentKatalog, hentTrinnFremdrift, hentTrinnTemaer } from "@/lib/pensum";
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

// Navnet på visningen: et trinn (eller hele bunken), og faget når det er åpent.
const stedet = (trinnId: string, fagId = "") => `${trinnId}/${fagId}`;

// Hele bunken med trinn. /fag alene åpner trinnet eleven har på kontoen.
const BUNKEN = "alle";

// Hvor langt ned i fagene eleven var, per trinn, så man kommer tilbake til samme sted.
const rullet = new Map<string, number>();
// Overskriften kommer ord for ord bare første gang siden åpnes, så den ikke
// forsinker dem som er innom hver dag.
let hilst = false;

// Vi ruller selv når man kommer tilbake til steget man går fra. Ellers hopper
// nettleseren før innholdet er tegnet.
function nyttSteg(tilstand: { fraKortet: true } | { fraTrinn: string }, url: string) {
  window.history.scrollRestoration = "manual";
  window.history.pushState(tilstand, "", url);
  window.history.scrollRestoration = "auto";
}

// Hvordan visningen kommer inn: «inn» = siden åpnes, «kort» = kortet tas opp av
// bunken eller legges tilbake, «fly» = navnet og streken flyr mellom kortet og
// faget, «ro» = står der med en gang (tilbake med sveip eller nettleserknappen,
// som har sin egen animasjon).
type Ankomst = "inn" | "kort" | "fly" | "ro";

function Fagvalg() {
  const params = useSearchParams();
  const { bruker, laster, profil } = useAuth();
  const tilgang = useTilgang();
  // Antall temaer er bare synlig for innloggede, så katalogen hentes per bruker.
  const katalog = useHent(bruker ? `katalog:${bruker.id}` : null, hentKatalog);

  const alleTrinn = katalog.data ?? [];
  const onsket = params.get("trinn");
  const trinn = alleTrinn.find((t) => t.id === (onsket ?? profil?.trinn));
  const fag = trinn?.fag.find((f) => f.id === params.get("fag"));

  const fagIder = trinn?.fag.map((f) => f.id) ?? [];
  const nokkel = bruker && trinn ? `${trinn.id}:${bruker.id}` : null;
  const temaer = useHent(nokkel && `trinntemaer:${nokkel}`, () => hentTrinnTemaer(fagIder));
  const fremdrift = useHent(nokkel && `trinnfremdrift:${nokkel}`, () => hentTrinnFremdrift(fagIder));

  const visning = useRef<HTMLDivElement>(null);
  const overgang = useRef<{ kjor: Overgang | null } | null>(null);
  const forrige = useRef<string | null>(null);
  // Hvordan neste visning kommer inn, og hvilken det gjelder. Kommer det en annen,
  // har eleven gått med sveip eller nettleserknappen, og da står den der med en gang.
  const [neste, setNeste] = useState<{ til: string | null; ankomst: Ankomst }>({ til: null, ankomst: "inn" });
  useEffect(() => {
    // Se nyttSteg: gjelder bare kortet, ikke sidene man går videre til herfra.
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (!overgang.current) setNeste({ til: "", ankomst: "ro" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Måler det som står der nå. Selve bevegelsen starter når den nye visningen er tegnet.
  const bytt = (ankomst: Ankomst, til: string, kjor: Overgang | null) => {
    overgang.current = { kjor };
    setNeste({ til, ankomst });
  };

  const velgTrinn = (id: string) => {
    if (!visning.current) return;
    bytt("kort", stedet(id), taOpp(visning.current, id));
    // Samme kort som man la fra seg: da er det bare å gå tilbake.
    if (window.history.state?.fraTrinn === id) window.history.back();
    else window.history.replaceState(null, "", adresse(id));
  };

  const tilBunken = () => {
    if (!trinn || !visning.current) return;
    bytt("kort", stedet(BUNKEN), leggTilbake(visning.current, trinn.id));
    nyttSteg({ fraTrinn: trinn.id }, adresse(BUNKEN));
  };

  const apneFag = (fagId: string, rad: HTMLElement) => {
    if (!trinn || !visning.current) return;
    rullet.set(trinn.id, window.scrollY);
    bytt("fly", stedet(trinn.id, fagId), apneFaget(visning.current, rad));
    nyttSteg({ fraKortet: true }, adresse(trinn.id, fagId));
  };

  const tilKortet = () => {
    if (!trinn || !fag || !visning.current) return;
    bytt("fly", stedet(trinn.id), lukkFaget(visning.current, fag.id));
    // Samme vei tilbake som med sveip når man kom fra kortet. Ellers (fra
    // startsiden eller et tema) byttes faget ut, så «tilbake» ikke går i ring.
    if (window.history.state?.fraKortet) window.history.back();
    else window.history.replaceState(null, "", adresse(trinn.id));
  };

  // Uten trinn i adressen må vi vite hvilket trinn eleven har, før noe vises.
  const klar = !!katalog.data && (onsket !== null || !tilgang.laster);
  const sted = klar ? stedet(trinn?.id ?? BUNKEN, fag?.id) : null;
  const ankomst = neste.til === null || neste.til === sted ? neste.ankomst : "ro";

  // Etter et bytte: riktig plass på siden, fokus der eleven er, og så bevegelsen.
  useLayoutEffect(() => {
    const fra = forrige.current;
    forrige.current = sted;
    const el = visning.current;
    const kjor = overgang.current?.kjor;
    overgang.current = null;
    if (!el || !sted || !fra || fra === sted) return;
    const [fraTrinn, fraFag] = fra.split("/");
    const [tilTrinn, tilFag] = sted.split("/");

    if (!tilFag && fraFag && fraTrinn === tilTrinn) {
      // Tilbake til kortet: til raden man trykket på.
      const rad = el.querySelector<HTMLElement>(`[data-rute="${CSS.escape(fraFag)}"]`);
      const y = rullet.get(tilTrinn);
      if (y != null) window.scrollTo({ top: y, behavior: "instant" });
      const b = rad?.getBoundingClientRect();
      if (b && (b.top < 64 || b.bottom > window.innerHeight)) rad?.scrollIntoView({ block: "center", behavior: "instant" });
      rad?.querySelector("a")?.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      const mal = tilTrinn === BUNKEN ? `[data-kort="${CSS.escape(fraTrinn)}"]` : "h1";
      el.querySelector<HTMLElement>(mal)?.focus({ preventScroll: true });
    }
    kjor?.(el);
  }, [sted]);

  if (!laster && !bruker) {
    return (
      <KreverInnlogging
        tittel="Logg inn for å se fagene"
        tekst="Det er gratis å lage konto. Da husker Studer hva du har øvd på, og hva du bør ta neste gang."
        kort="fag"
      />
    );
  }
  if (katalog.feil) return <Feil tekst="Fikk ikke hentet fagene. Sjekk nettet og prøv igjen." href="/" lenketekst="Til forsiden" />;
  if (!klar) return <Laster tekst="Henter fag" />;

  // Går noe galt med fremdriften, viser vi fagene likevel, bare uten streker.
  const hentet = (temaer.data || temaer.feil) && (fremdrift.data || fremdrift.feil);
  const rader =
    trinn && hentet
      ? begyntForst(trinn.fag, temaer.data, fremdrift.data).map((f) => {
          const { iGang, prosent } = status(temaer.data?.[f.id] ?? [], fremdrift.data);
          return {
            id: f.id,
            href: adresse(trinn.id, f.id),
            navn: f.navn,
            prosent: iGang ? Math.max(1, prosent) : 0,
            tekst: !f.antallTemaer
              ? "kommer snart"
              : `${f.antallTemaer} temaer${iGang ? `, ${iGang} i gang, ${Math.max(1, prosent)} % gjennomgått` : ""}`,
            kommer: !f.antallTemaer,
          };
        })
      : undefined;

  return (
    <main id="innhold" className="px-5 sm:px-8 pt-8 sm:pt-12 pb-24 flex flex-col gap-16 max-w-5xl w-full mx-auto">
      {bruker && <Tips tips={TIPS.fag} flytende />}

      <Visning key={sted} ref={visning} ankomst={ankomst}>
        {(kom) =>
          trinn && fag ? (
            <Fagside
              fag={fag}
              trinnNavn={trinn.navn}
              tilbakeHref={adresse(trinn.id)}
              tilbake={tilKortet}
              temaer={temaer.data ? (temaer.data[fag.id] ?? []) : undefined}
              fremdrift={fremdrift.data}
              feil={!!temaer.feil}
              flyr={kom === "fly"}
              visPremium={!tilgang.laster && !tilgang.premium}
            />
          ) : trinn ? (
            <Trinnkort
              navn={trinn.navn}
              nr={alleTrinn.indexOf(trinn)}
              ditt={trinn.id === profil?.trinn}
              rader={rader}
              antall={trinn.fag.length}
              ankomst={kom}
              bunkeHref={adresse(BUNKEN)}
              tilBunken={tilBunken}
              velg={apneFag}
            />
          ) : (
            <Bunken>
              <Kortstokk alleTrinn={alleTrinn} ditt={profil?.trinn} adresse={adresse} stig={kom === "inn"} velg={velgTrinn} />
            </Bunken>
          )
        }
      </Visning>

      <Premiumkort neste={trinn ? adresse(trinn.id, fag?.id) : "/fag"} />
    </main>
  );
}

// Holder på måten visningen kom inn på. Ellers ville radene ha tonet inn på nytt
// når ankomsten endres rett før neste bytte.
function Visning({
  ref,
  ankomst,
  children,
}: {
  ref: React.Ref<HTMLDivElement>;
  ankomst: Ankomst;
  children: (ankomst: Ankomst) => React.ReactNode;
}) {
  const [kom] = useState(ankomst);
  return (
    <div ref={ref} className={`ks-visning ${kom === "ro" ? "fv-ro" : ""}`}>
      {children(kom)}
    </div>
  );
}

function Bunken({ children }: { children: React.ReactNode }) {
  const [hils] = useState(() => !hilst);
  useEffect(() => {
    hilst = true;
  }, []);
  return (
    <div className="flex flex-col gap-8 sm:gap-12">
      <h1 data-topp className="text-[clamp(46px,14.4vw,88px)] font-semibold leading-[0.95] tracking-[-0.04em] text-balance">
        <Stigtittel animert={hils}>Hva vil du øve på?</Stigtittel>
      </h1>
      {children}
    </div>
  );
}
