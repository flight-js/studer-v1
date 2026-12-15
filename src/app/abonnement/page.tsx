"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  loadStripe,
  type Appearance,
  type StripeCheckoutLoadActionsSuccess,
  type StripeExpressCheckoutElement,
} from "@stripe/stripe-js";
import { AppBar } from "@/components/AppBar";
import { ArrowRight, Chat, Check, Gave, Kamera, Lock, Lyn, Mindmap, Pyramide, Repeat, Stjerne, Timer } from "@/components/icons";
import { Laster } from "@/components/Tilstand";
import { useAuth } from "@/lib/auth";
import { hentMinVennegave, losInnVennegave } from "@/lib/konkurranse";
import { useHent } from "@/lib/useHent";
import {
  betalingsfeiltekst,
  endreFornyelse,
  startBetaling,
  tryggNeste,
  type Betalingsokt,
} from "@/lib/betaling";
import { ARLIG_SPARING, ENHET, FORDELER, PLANNAVN, PRIS, PROVEDAGER, type Plan } from "@/lib/priser";
import { datoTekst, harAbonnement, harGave, kanProve, type Profil } from "@/lib/profil";
import { erMork } from "@/lib/tema";

// Kjøp og administrasjon av abonnement. Betalingsskjemaet bygges av Stripes
// Checkout Elements inne på siden: Apple Pay / Google Pay-knapper og kortfelt.
// Nye kunder får 14 dager gratis – det avgjør serveren. Abonnementet i profilen
// settes av Stripe-webhooken, så etter betaling venter siden til profilen er oppdatert.
// En gave fra en venn løses inn her, uten kort: eleven får tilgang med en gang,
// og en prøveperiode som startes mens gaven varer, begynner først etterpå.

export default function AbonnementPage() {
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/" backLabel="Hjem" />
      <Suspense fallback={<Laster />}>
        <Abonnement />
      </Suspense>
    </div>
  );
}

type Steg = "velg" | "betal" | "ferdig";

function Abonnement() {
  const params = useSearchParams();
  const { bruker, laster, profil, oppfriskProfil } = useAuth();
  const [plan, setPlan] = useState<Plan>(params.get("plan") === "maned" ? "maned" : "ar");
  // På mobil havner knappen under planene og fordelene, så etter et planvalg
  // rulles den inn i bildet hvis den ikke alt er synlig. Bare på mobil (under
  // sm, der planene står under hverandre) – på PC skal siden stå i ro.
  const handling = useRef<HTMLDivElement>(null);
  const velgPlan = (p: Plan) => {
    setPlan(p);
    const el = handling.current;
    if (!el || !window.matchMedia("(max-width: 639px)").matches) return;
    if (el.getBoundingClientRect().bottom <= (window.visualViewport?.height ?? window.innerHeight)) return;
    el.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "end",
    });
  };
  const [steg, setSteg] = useState<Steg>(params.get("betaling") === "fullfort" ? "ferdig" : "velg");
  const [okt, setOkt] = useState<Betalingsokt | null>(null);
  // Når prøveperioden i økten slutter, og om kjøpet som nettopp ble gjort, var en prøveperiode.
  const [provetidSlutt, setProvetidSlutt] = useState<string | null>(null);
  const [provetidKjop, setProvetidKjop] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);
  const [jobber, setJobber] = useState(false);
  const [venter, setVenter] = useState(false);
  const [tokLang, setTokLang] = useState(false);
  const vent = useVentPaProfil();
  const neste = tryggNeste(params.get("neste"));
  // Uten konto vet vi ikke ennå – de aller fleste nye kan prøve gratis.
  const visProve = bruker ? kanProve(profil) : true;
  // Gave fra en venn til e-postadressen til eleven (Belønninger → «Gi en venn
  // en gratis uke»). Løses inn med knappen – ingen kort.
  const gave = useHent(bruker && visProve ? `vennegave:${bruker.id}` : null, hentMinVennegave);
  const [loserInn, setLoserInn] = useState(false);
  const [gavefeil, setGavefeil] = useState<string | null>(null);
  const gaveAktiv = !!profil && harGave(profil) && !harAbonnement(profil);

  const losInnGave = async () => {
    setGavefeil(null);
    setLoserInn(true);
    try {
      await losInnVennegave();
      await oppfriskProfil();
    } catch (e) {
      setGavefeil((e as Error).message);
    } finally {
      setLoserInn(false);
    }
  };

  const tilBetaling = async () => {
    setFeil(null);
    setJobber(true);
    try {
      const ny = await startBetaling(plan);
      setProvetidSlutt(ny.provetidSlutt ?? new Date(Date.now() + PROVEDAGER * 86_400_000).toISOString());
      setOkt(ny);
      setSteg("betal");
    } catch (e) {
      setFeil(betalingsfeiltekst(e));
      oppfriskProfil();
    } finally {
      setJobber(false);
    }
  };

  const betalingFullfort = useCallback(() => {
    setProvetidKjop(okt?.provetid ?? false);
    setSteg("ferdig");
    setOkt(null);
  }, [okt]);

  // Etter betaling: vent til webhooken har aktivert abonnementet – eller avvist
  // prøveperioden fordi kortet, e-posten eller kontoen har hatt en før.
  useEffect(() => {
    if (steg !== "ferdig" || !bruker) return;
    let aktiv = true;
    vent((p) => harAbonnement(p) || (provetidKjop && p.provetid_brukt)).then((ok) => aktiv && setTokLang(!ok));
    return () => {
      aktiv = false;
    };
  }, [steg, bruker, vent, provetidKjop]);

  const endre = async (handling: "avslutt" | "fortsett") => {
    setFeil(null);
    setJobber(true);
    try {
      await endreFornyelse(handling);
      setVenter(true);
      await vent((p) => p.abonnement_avsluttes === (handling === "avslutt"));
    } catch (e) {
      setFeil(betalingsfeiltekst(e));
    } finally {
      setVenter(false);
      setJobber(false);
    }
  };

  if (laster || (bruker && profil === undefined)) return <Laster />;

  const fortsett = (
    <Link
      href={neste ?? "/"}
      className="group inline-flex items-center gap-2 bg-primary text-white px-5 py-3.5 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98]"
    >
      {neste ? "Fortsett" : "Til startsiden"}
      <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );

  // Etter betaling
  if (steg === "ferdig" && bruker) {
    const aktivt = harAbonnement(profil);
    const avvist = !aktivt && provetidKjop && !!profil?.provetid_brukt;
    const p = profil?.abonnement === "maned" || profil?.abonnement === "ar" ? profil.abonnement : plan;
    return (
      <Ramme>
        <div className="flex flex-col items-center text-center gap-5 bg-surface border border-border rounded-3xl px-6 py-12 sm:py-16 rise">
          {aktivt ? (
            <span className="w-14 h-14 rounded-2xl bg-success-tint text-success-ink flex items-center justify-center" aria-hidden="true">
              <Check size={28} />
            </span>
          ) : avvist ? (
            <span className="w-14 h-14 rounded-2xl bg-sunken text-muted flex items-center justify-center" aria-hidden="true">
              <Lock size={24} />
            </span>
          ) : (
            <Prikker />
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em]" aria-live="polite">
            {aktivt
              ? profil?.provetid_til
                ? "Prøveperioden har startet"
                : "Premium er aktivt"
              : avvist
                ? "Prøveperioden ble ikke startet"
                : provetidKjop
                  ? "Kortet er registrert"
                  : "Betalingen er gjennomført"}
          </h1>
          <p className="text-ink-soft max-w-[44ch]">
            {aktivt && profil?.provetid_til
              ? `Du har Premium fram til ${datoTekst(profil.provetid_til)}. Da trekkes ${PRIS[p]} kr ${ENHET[p]} automatisk – avslutter du før, betaler du ingenting.`
              : aktivt && profil
                ? `Takk! Du har ${PLANNAVN[profil.abonnement].toLowerCase()} abonnement${profil.abonnement_til ? ` til ${datoTekst(profil.abonnement_til)}` : ""}. Kvitteringen kommer på e-post.`
                : avvist
                  ? "Kortet, e-posten eller kontoen har allerede vært brukt til en prøveperiode, så du fikk ikke en ny. Du er ikke belastet. Du kan fortsatt kjøpe Premium – da starter det i dag."
                  : tokLang
                    ? "Det tar litt lengre tid enn vanlig. Abonnementet dukker opp på kontoen din så snart Stripe har bekreftet det – du kan trygt lukke siden."
                    : "Vi aktiverer abonnementet ditt. Det tar bare noen sekunder."}
          </p>
          {avvist ? (
            <button
              onClick={() => {
                setProvetidKjop(false);
                setSteg("velg");
              }}
              className="group mt-2 inline-flex items-center gap-2 bg-primary text-white px-5 py-3.5 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98]"
            >
              Velg plan
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          ) : (
            <div className="mt-2">{fortsett}</div>
          )}
        </div>
      </Ramme>
    );
  }

  // Har allerede abonnement (eller prøveperiode)
  if (bruker && profil && harAbonnement(profil)) {
    const avsluttes = profil.abonnement_avsluttes;
    const dato = profil.abonnement_til ? datoTekst(profil.abonnement_til) : null;
    const prove = profil.provetid_til ? datoTekst(profil.provetid_til) : null;
    const p = profil.abonnement === "maned" || profil.abonnement === "ar" ? profil.abonnement : null;
    return (
      <Ramme>
        <Overskrift over="Premium" tittel="Ditt Premium" />
        <div className="flex flex-col gap-6 bg-surface border border-border rounded-3xl p-6 sm:p-8 rise">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <span className="flex items-center gap-3">
              <span className="font-display text-3xl font-semibold">{PLANNAVN[profil.abonnement]}</span>
              {prove && (
                <span className="text-xs font-semibold bg-primary-tint text-primary-dark px-2.5 py-1 rounded-md">
                  Prøveperiode
                </span>
              )}
            </span>
            {p && (
              <span className="text-ink-soft tabular-nums">
                {PRIS[p]} kr {ENHET[p]}
              </span>
            )}
          </div>
          <p className={`text-sm font-medium ${avsluttes ? "text-danger-ink" : "text-success-ink"}`}>
            {prove
              ? avsluttes
                ? `Prøveperioden avsluttes ${prove}. Du blir ikke belastet, og har tilgang fram til da.`
                : `Gratis til ${prove}. Da trekkes ${p ? `${PRIS[p]} kr` : "abonnementet"} for første gang.`
              : avsluttes
                ? `Avsluttes${dato ? ` ${dato}` : ""}. Du har tilgang fram til da.`
                : `Aktivt${dato ? ` – fornyes automatisk ${dato}` : ""}.`}
          </p>
          <ul className="flex flex-col gap-2.5 text-sm text-ink-soft">
            {FORDELER.map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <Check size={16} className="text-primary" />
                {f}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
            {neste && <div className="mt-4">{fortsett}</div>}
            {avsluttes ? (
              <button
                onClick={() => endre("fortsett")}
                disabled={jobber}
                className="mt-4 inline-flex items-center bg-primary text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98] disabled:opacity-60"
              >
                {venter ? "Oppdaterer …" : "Fortsett abonnementet"}
              </button>
            ) : (
              <AvsluttKnapp
                onBekreft={() => endre("avslutt")}
                jobber={jobber}
                venter={venter}
                dato={prove ?? dato}
                prove={!!prove}
              />
            )}
          </div>
          {feil && <Feilmelding tekst={feil} />}
        </div>
      </Ramme>
    );
  }

  // Velg plan og betal
  const tilbakeHit = `/abonnement?plan=${plan}${neste ? `&neste=${encodeURIComponent(neste)}` : ""}`;
  return (
    <Ramme bred={steg === "betal"}>
      <Overskrift
        over="Premium"
        tittel={
          steg === "betal"
            ? okt?.provetid
              ? "Start prøveperioden"
              : "Betaling"
            : gaveAktiv && visProve
              ? "Fortsett etter gaveuka"
              : visProve
                ? `Prøv Premium gratis i ${PROVEDAGER} dager`
                : "Få Premium"
        }
        tekst={
          steg === "betal"
            ? undefined
            : gaveAktiv && visProve
              ? `Starter du prøveperioden nå, begynner de ${PROVEDAGER} gratis dagene først når gaveuka er over. Avslutt når som helst.`
              : visProve
                ? "Du får alt i Premium med en gang og betaler ingenting før prøveperioden er over. Avslutter du, har du fortsatt gratisplanen."
                : "Premium gir deg KI-funksjonene i alle fag og alle trinn. Avslutter du, har du fortsatt gratisplanen."
        }
      />

      {steg === "betal" && okt ? (
        <div className="flex flex-col gap-4 rise">
          <div className="flex items-center justify-between gap-4 bg-surface border border-border rounded-2xl px-5 py-4">
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold">Premium {PLANNAVN[plan].toLowerCase()}</span>
              <span className="text-sm text-muted tabular-nums">
                {okt.provetid && provetidSlutt
                  ? `0 kr i dag – deretter ${PRIS[plan]} kr ${ENHET[plan]} fra ${datoTekst(provetidSlutt)}`
                  : `${PRIS[plan]} kr ${ENHET[plan]}`}
              </span>
              {visProve && !okt.provetid && (
                <span className="text-sm text-ink-soft">
                  Du har hatt prøveperiode før, så abonnementet starter i dag.
                </span>
              )}
            </span>
            <button
              onClick={() => {
                setSteg("velg");
                setOkt(null);
              }}
              className="px-3 py-2 rounded-lg text-sm font-medium text-ink-soft hover:text-foreground hover:bg-sunken transition-colors"
            >
              Endre
            </button>
          </div>
          <Betalingsskjema
            clientSecret={okt.clientSecret}
            publishableKey={okt.publishableKey}
            knapp={okt.provetid ? "Start prøveperioden" : `Betal ${PRIS[plan]} kr`}
            onFullfort={betalingFullfort}
          />
          {okt.provetid && provetidSlutt && (
            <p className="text-xs leading-relaxed text-muted max-w-[60ch]">
              Du betaler ingenting nå. {datoTekst(provetidSlutt)} trekkes {PRIS[plan]} kr {ENHET[plan]}, og abonnementet
              fortsetter til du avslutter det. Avslutter du før prøveperioden er over, blir du ikke belastet.
            </p>
          )}
        </div>
      ) : (
        <>
          {gaveAktiv && profil?.gave_til && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-success-tint text-success-ink px-5 py-4 rise">
              <p className="flex items-start gap-2.5 text-sm font-medium max-w-[46ch]">
                <Gave size={18} className="shrink-0 mt-0.5" />
                <span>Du har Premium fram til {datoTekst(profil.gave_til)} med gaven fra en venn.</span>
              </p>
              <Link
                href={neste ?? "/"}
                className="group trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-4 py-2.5 text-sm font-semibold hover:bg-primary-dark"
              >
                Begynn å øve
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          )}

          {gave.data && !gaveAktiv && (
            <div className="flex flex-col gap-4 rounded-2xl bg-success-tint text-success-ink px-5 py-5 rise">
              <p className="flex items-start gap-2.5 font-medium">
                <Gave size={20} className="shrink-0 mt-0.5" />
                <span>
                  {gave.data.fra ?? "En venn"} har gitt deg{" "}
                  {gave.data.dager === 7 ? "en gratis uke" : `${gave.data.dager} gratis dager`}. Du får Premium med
                  en gang – uten å legge inn kort.
                </span>
              </p>
              <button
                type="button"
                onClick={losInnGave}
                disabled={loserInn}
                className="self-start trykk trykk-blaa inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-sm font-semibold hover:bg-primary-dark disabled:opacity-60"
              >
                {loserInn ? "Løser inn …" : "Løs inn gaven"}
              </button>
              {gavefeil && <p className="text-sm text-danger-ink">{gavefeil}</p>}
            </div>
          )}

          <div role="radiogroup" aria-label="Abonnement" className="grid sm:grid-cols-2 gap-3 rise">
            {(["maned", "ar"] as const).map((p) => (
              <Planvalg key={p} plan={p} valgt={plan === p} prove={visProve} onVelg={() => velgPlan(p)} />
            ))}
          </div>

          {feil && <Feilmelding tekst={feil} />}

          <div ref={handling} className="scroll-mb-6">
            {bruker ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <button
                  onClick={tilBetaling}
                  disabled={jobber}
                  className="group inline-flex items-center gap-2 bg-primary text-white px-6 py-4 rounded-xl text-base font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98] disabled:opacity-60"
                >
                  {jobber ? "Åpner betaling …" : visProve ? "Start gratis prøveperiode" : "Til betaling"}
                  {!jobber && <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />}
                </button>
                {!gaveAktiv && (
                  <Link
                    href={neste ?? "/"}
                    className="text-sm font-semibold text-ink-soft underline decoration-border-strong decoration-2 underline-offset-4 hover:text-foreground hover:decoration-foreground"
                  >
                    Fortsett med gratisplanen
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/registrer?neste=${encodeURIComponent(tilbakeHit)}`}
                  className="group inline-flex items-center gap-2 bg-primary text-white px-6 py-4 rounded-xl text-base font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98]"
                >
                  Lag konto og prøv Premium
                  <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href={`/logg-inn?neste=${encodeURIComponent(tilbakeHit)}`}
                  className="inline-flex items-center border-[1.5px] border-border-strong px-5 py-3.5 rounded-xl text-sm font-semibold hover:border-foreground transition-[color,background-color,border-color,scale] active:scale-[0.98]"
                >
                  Jeg har konto
                </Link>
                <Link
                  href="/registrer"
                  className="basis-full text-sm font-semibold text-ink-soft underline decoration-border-strong decoration-2 underline-offset-4 hover:text-foreground hover:decoration-foreground"
                >
                  Vil du bare øve? Lag en gratis konto uten kort
                </Link>
              </div>
            )}
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted max-w-[60ch]">
            <Lock size={14} className="shrink-0 mt-0.5" />
            <span>
              {visProve &&
                `Du legger inn kort nå, men betaler ingenting de første ${PROVEDAGER} dagene. Avslutter du før prøveperioden er over, blir du ikke belastet – ellers fortsetter Premium automatisk. Prøveperioden gjelder én gang per person og per kort. `}
              {!visProve &&
                "Abonnementet fornyes automatisk til du avslutter det. Du kan avslutte når som helst og beholder tilgangen ut perioden du har betalt for. "}
              Betalingen håndteres av Stripe – vi ser aldri kortnummeret ditt.
            </span>
          </p>

          <Premiumfunksjoner />
          <Sammenligning />

          {!gaveAktiv && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl fs-natt bg-natt text-background px-5 py-5 sm:px-6">
              <span className="flex flex-col gap-1">
                <span className="font-display text-xl font-semibold tracking-[-0.01em]">
                  {visProve ? `${PROVEDAGER} dager gratis, så ${PRIS[plan]} kr ${ENHET[plan]}` : `${PRIS[plan]} kr ${ENHET[plan]}`}
                </span>
                <span className="text-sm text-background/65">Avslutt når som helst.</span>
              </span>
              {bruker ? (
                <button
                  onClick={tilBetaling}
                  disabled={jobber}
                  className="glans group trykk trykk-gul inline-flex items-center justify-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-3.5 text-base font-semibold hover:bg-merke-dark disabled:opacity-60"
                >
                  {jobber ? "Åpner betaling …" : visProve ? "Start gratis prøveperiode" : "Til betaling"}
                  {!jobber && <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />}
                </button>
              ) : (
                <Link
                  href={`/registrer?neste=${encodeURIComponent(tilbakeHit)}`}
                  className="glans group trykk trykk-gul inline-flex items-center justify-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-3.5 text-base font-semibold hover:bg-merke-dark"
                >
                  Lag konto og prøv Premium
                  <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </Ramme>
  );
}

// Venter på at webhooken har oppdatert profilen: henter den på nytt hvert
// andre sekund i opptil 30 sekunder.
function useVentPaProfil() {
  const { oppfriskProfil } = useAuth();
  const aktiv = useRef(true);

  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
    };
  }, []);

  return useCallback(
    async (betingelse: (p: Profil) => boolean) => {
      for (let i = 0; i < 15 && aktiv.current; i++) {
        const p = await oppfriskProfil();
        if (p && betingelse(p)) return true;
        await new Promise((r) => setTimeout(r, 2000));
      }
      return false;
    },
    [oppfriskProfil]
  );
}

// Stripe-feltene skal se ut som resten av Studer, i lys og mørk modus.
// Fargene hentes fra CSS-variablene i globals.css når skjemaet lages.
function utseende(): Appearance {
  const css = getComputedStyle(document.documentElement);
  const farge = (navn: string) => css.getPropertyValue(navn).trim();
  const mork = erMork();
  return {
    theme: mork ? "night" : "stripe",
    variables: {
      colorPrimary: farge("--primary"),
      colorBackground: farge("--surface"),
      colorText: farge("--foreground"),
      colorTextSecondary: farge("--muted"),
      colorDanger: farge("--danger"),
      fontFamily: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif',
      fontSizeBase: "15px",
      borderRadius: "12px",
      spacingUnit: "4px",
    },
    rules: {
      ".Input": { borderColor: farge("--border-strong"), boxShadow: "none" },
      ".Input:focus": {
        borderColor: farge("--primary"),
        boxShadow: `0 0 0 3px ${mork ? "rgba(85, 113, 243, 0.3)" : "rgba(44, 75, 212, 0.15)"}`,
      },
      ".Tab": { borderColor: farge("--border-strong"), boxShadow: "none" },
    },
  };
}

// «ready» melder { applePay: true, … }, «availablepaymentmethodschange» { applePay: { available: true }, … }.
type Lommeboker = Record<string, boolean | { available: boolean } | undefined>;
const noenTilgjengelige = (metoder: Lommeboker | undefined) =>
  !!metoder && Object.values(metoder).some((m) => (typeof m === "boolean" ? m : !!m?.available));

function Betalingsskjema({
  clientSecret,
  publishableKey,
  knapp,
  onFullfort,
}: {
  clientSecret: string;
  publishableKey: string;
  knapp: string;
  onFullfort: () => void;
}) {
  const ekspressBeholder = useRef<HTMLDivElement>(null);
  const kortBeholder = useRef<HTMLDivElement>(null);
  const handlinger = useRef<StripeCheckoutLoadActionsSuccess | null>(null);
  const fullfort = useRef(onFullfort);
  const [status, setStatus] = useState<"laster" | "klar" | "feil">("laster");
  const [harEkspress, setHarEkspress] = useState(false);
  const [kanBetale, setKanBetale] = useState(false);
  const [betaler, setBetaler] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  useEffect(() => {
    fullfort.current = onFullfort;
  }, [onFullfort]);

  useEffect(() => {
    let avbrutt = false;
    const rydd: Array<() => void> = [];
    (async () => {
      const stripe = await loadStripe(publishableKey);
      if (!stripe || avbrutt) throw new Error("Stripe lastet ikke");
      const checkout = stripe.initCheckoutElementsSdk({
        clientSecret,
        elementsOptions: {
          appearance: utseende(),
          fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap" }],
        },
      });
      checkout.on("change", (okt) => !avbrutt && setKanBetale(okt.canConfirm));
      const lastet = await checkout.loadActions();
      if (lastet.type === "error") throw new Error(lastet.error.message);
      if (avbrutt) return;
      handlinger.current = lastet.actions;
      setKanBetale(lastet.actions.getSession().canConfirm);

      // Apple Pay og Google Pay som egne knapper. «always» gjør at Apple Pay også
      // vises i Chrome, Edge og Firefox – da betaler eleven ved å skanne en QR-kode
      // med iPhonen.
      const ekspress = checkout.createExpressCheckoutElement({
        buttonHeight: 48,
        buttonTheme: undefined,
        buttonType: { applePay: "subscribe", googlePay: "subscribe" },
        // maxRows 0 = ingen grense. Stripe godtar bare overflow «never» sammen med det.
        layout: { maxColumns: 2, maxRows: 0, overflow: "never" },
        paymentMethodOrder: undefined,
        paymentMethods: { applePay: "always", googlePay: "always", link: "never", paypal: "never", klarna: "never", amazonPay: "never" },
      });
      const visKnapper = (metoder: Lommeboker | undefined) => !avbrutt && setHarEkspress(noenTilgjengelige(metoder));
      ekspress.on("ready", ({ availablePaymentMethods }) => visKnapper(availablePaymentMethods));
      // Stripe kan finne lommebøkene først etter «ready». Hendelsen finnes, men
      // mangler i typene til Checkout-versjonen av elementet.
      (ekspress as unknown as StripeExpressCheckoutElement).on("availablepaymentmethodschange", ({ paymentMethods }) =>
        visKnapper(paymentMethods),
      );
      ekspress.on("loaderror", ({ error }) => console.warn("Apple Pay / Google Pay lastet ikke:", error.message));
      ekspress.on("confirm", async (hendelse) => {
        setFeil(null);
        const svar = await lastet.actions.confirm({ expressCheckoutConfirmEvent: hendelse, redirect: "if_required" });
        if (svar.type === "error") setFeil(svar.error.message ?? "Betalingen ble ikke gjennomført.");
        else fullfort.current();
      });
      if (ekspressBeholder.current) ekspress.mount(ekspressBeholder.current);
      rydd.push(() => ekspress.destroy());

      const kort = checkout.createPaymentElement({
        layout: "tabs",
        // Apple Pay og Google Pay ligger i knapperaden over. Link («Lagre informasjonen
        // min») ber om mobilnummer og navn og er tatt bort.
        wallets: { applePay: "never", googlePay: "never", link: "never" },
      });
      if (kortBeholder.current) kort.mount(kortBeholder.current);
      rydd.push(() => kort.destroy());
      setStatus("klar");
    })().catch(() => !avbrutt && setStatus("feil"));
    return () => {
      avbrutt = true;
      rydd.forEach((f) => f());
    };
  }, [clientSecret, publishableKey]);

  const betal = async () => {
    if (!handlinger.current) return;
    setFeil(null);
    setBetaler(true);
    const svar = await handlinger.current.confirm({ redirect: "if_required" });
    setBetaler(false);
    if (svar.type === "error") setFeil(svar.error.message ?? "Betalingen ble ikke gjennomført.");
    else fullfort.current();
  };

  return (
    <div className="relative flex flex-col gap-5 bg-surface border border-border rounded-3xl p-5 sm:p-7 min-h-[22rem]">
      {status === "laster" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Laster tekst="Åpner betalingen" />
        </div>
      )}
      {status === "feil" ? (
        <Feilmelding tekst="Fikk ikke åpnet betalingen. Sjekk nettet, slå av eventuelle blokkere for annonser og prøv igjen." />
      ) : (
        <div className={`flex flex-col gap-5 transition-opacity duration-300 ${status === "klar" ? "opacity-100" : "opacity-0"}`}>
          {/* Ikke display:none – Stripe måler bredden for å vite hvor mange knapper som får plass. */}
          <div ref={ekspressBeholder} className={harEkspress ? "" : "invisible h-0 overflow-hidden"} />
          {harEkspress && (
            <div className="flex items-center gap-3 text-xs font-medium text-muted" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              eller betal med kort
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          <div ref={kortBeholder} />
          {feil && <Feilmelding tekst={feil} />}
          <button
            onClick={betal}
            disabled={!kanBetale || betaler}
            className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-4 rounded-xl text-base font-semibold hover:bg-primary-dark transition-[color,background-color,border-color,scale] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Lock size={16} />
            {betaler ? "Behandler …" : knapp}
          </button>
          <p className="text-xs text-muted leading-relaxed text-center">
            Abonnementet fornyes automatisk til du avslutter det, og du kan avslutte når som helst under Min konto. Ved å
            betale godtar du{" "}
            <Link href="/vilkar" className="font-semibold text-foreground underline underline-offset-2">
              bruksvilkårene
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}

// Det Premium gir, som fliser med ikon og én linje hver. Samme innhold som
// FORDELER i lib/priser, bare forklart.
const FUNKSJONER: { ikon: React.ReactNode; tittel: string; tekst: string; ny?: boolean; farge: string }[] = [
  {
    ikon: <Lyn size={20} />,
    tittel: "Studiemetoder",
    tekst: "Pomodoro, Blurting og Feynman – KI retter det du skriver og viser hva du glemte.",
    ny: true,
    farge: "bg-merke text-pa-merke",
  },
  {
    ikon: <Kamera size={20} />,
    tittel: "Øv med egne notater",
    tekst: "Ta bilde, last opp et dokument eller spill inn lyd, så lager Studer flashcards, quiz og sammendrag.",
    ny: true,
    farge: "bg-primary text-white",
  },
  {
    ikon: <Pyramide size={20} />,
    tittel: "Escape room",
    tekst: "Velg ett av fire huskepalasser, legg begrepene på plass og husk hva som lå hvor for å komme deg ut.",
    ny: true,
    farge: "bg-natt text-lampe",
  },
  {
    ikon: <Timer size={20} />,
    tittel: "Miniprøver på tid",
    tekst: "Prøv deg som på en ekte prøve. Skriveoppgavene rettes av KI med tilbakemelding.",
    farge: "bg-success text-white",
  },
  {
    ikon: <Chat size={20} />,
    tittel: "Spør KI",
    tekst: "Still spørsmål i alle temaer, og få forklart hvorfor svaret ditt var feil.",
    farge: "bg-foreground text-background",
  },
  {
    ikon: <Repeat size={20} />,
    tittel: "Repetisjon av hele faget",
    tekst: "Hele pensum samlet før prøver og eksamen.",
    farge: "bg-danger text-white",
  },
  {
    ikon: <Mindmap size={20} />,
    tittel: "Tankekart",
    tekst: "Se hele temaet på ett blikk – begrepene og hvordan de henger sammen.",
    farge: "bg-primary-tint text-primary-dark",
  },
  {
    ikon: <Stjerne size={20} fylt />,
    tittel: "50 % ekstra poeng",
    tekst: "Mer til belønningene i konkurransen for alt du øver på.",
    farge: "bg-merke-dark text-pa-merke",
  },
];

function Premiumfunksjoner() {
  return (
    <section aria-labelledby="funksjoner" className="flex flex-col gap-4">
      <h2 id="funksjoner" className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
        Dette får du med Premium
      </h2>
      <ul className="grid sm:grid-cols-2 gap-3">
        {FUNKSJONER.map((f, i) => (
          <li
            key={f.tittel}
            className="rise funksjonsflis group relative flex gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
            style={{ animationDelay: `${120 + i * 60}ms` }}
          >
            <span className={`funksjonsikon grid place-items-center size-11 shrink-0 rounded-xl ${f.farge}`}>{f.ikon}</span>
            <span className="flex flex-col gap-1 min-w-0">
              <span className="flex items-center gap-2 font-semibold leading-snug">
                {f.tittel}
                {f.ny && (
                  <span className="rounded-md bg-merke text-pa-merke px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em]">
                    Nytt
                  </span>
                )}
              </span>
              <span className="text-sm text-muted leading-snug">{f.tekst}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Gratis mot Premium, rad for rad.
const SAMMENLIGNING: [string, boolean][] = [
  ["Flashcards, quiz og sammendrag i alle fag", true],
  ["Formelmatch, begrepmatch, poeng og konkurranser", true],
  ["Studiemetodene Pomodoro, Blurting og Feynman", false],
  ["Øv med egne notater, bilder og lydopptak", false],
  ["Escape room med fire huskepalasser", false],
  ["Miniprøver med KI-retting", false],
  ["Spør KI og «Forklar med AI»", false],
  ["Repetisjon av hele faget og tankekart", false],
  ["50 % ekstra poeng", false],
];

function Sammenligning() {
  return (
    <section aria-labelledby="sammenligning" className="flex flex-col gap-3">
      <h2 id="sammenligning" className="text-sm font-semibold">
        Gratis eller Premium
      </h2>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="px-4 py-3 font-medium text-muted">
                <span className="sr-only">Funksjon</span>
              </th>
              <th scope="col" className="px-3 py-3 font-semibold text-muted text-center w-20">
                Gratis
              </th>
              <th scope="col" className="px-3 py-3 font-semibold text-primary text-center w-24 bg-primary-tint/60">
                Premium
              </th>
            </tr>
          </thead>
          <tbody>
            {SAMMENLIGNING.map(([navn, gratis]) => (
              <tr key={navn} className="border-b border-border last:border-b-0">
                <th scope="row" className="px-4 py-3 text-left font-normal text-ink-soft">
                  {navn}
                </th>
                <td className="px-3 py-3 text-center">
                  {gratis ? (
                    <>
                      <Check size={16} className="inline text-success" />
                      <span className="sr-only">Med</span>
                    </>
                  ) : (
                    <>
                      <span className="text-faint" aria-hidden="true">
                        –
                      </span>
                      <span className="sr-only">Ikke med</span>
                    </>
                  )}
                </td>
                <td className="px-3 py-3 text-center bg-primary-tint/60">
                  <Check size={16} className="inline text-primary" />
                  <span className="sr-only">Med</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Planvalg({
  plan,
  valgt,
  prove,
  onVelg,
}: {
  plan: Plan;
  valgt: boolean;
  prove: boolean;
  onVelg: () => void;
}) {
  return (
    <button
      role="radio"
      aria-checked={valgt}
      onClick={onVelg}
      className={`flex flex-col gap-4 text-left rounded-2xl p-5 sm:p-6 border-[1.5px] transition-[border-color,background-color,translate,scale] duration-200 active:scale-[0.99] ${
        valgt
          ? "bg-primary-tint border-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_14%,transparent)]"
          : "bg-surface border-border hover:border-border-strong"
      }`}
    >
      <span className="flex items-center justify-between gap-3 h-6">
        <span className={`text-sm font-semibold ${valgt ? "text-primary-dark" : "text-muted"}`}>{PLANNAVN[plan]}</span>
        {plan === "ar" && (
          <span
            key={valgt ? "valgt" : "ikke"}
            className={`text-xs font-semibold bg-primary text-white px-2.5 py-1 rounded-md ${valgt ? "stempel-pop" : ""}`}
          >
            Spar {ARLIG_SPARING} kr
          </span>
        )}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-semibold tabular-nums tracking-[-0.02em]">{PRIS[plan]} kr</span>
        <span className="text-sm text-muted">{ENHET[plan]}</span>
      </span>
      {prove && (
        <span className={`text-sm font-semibold -mt-2 ${valgt ? "text-primary-dark" : "text-foreground"}`}>
          Første {PROVEDAGER} dager gratis
        </span>
      )}
      <span className="text-xs text-muted tabular-nums">
        {plan === "ar"
          ? `Under ${Math.ceil(PRIS.ar / 52)} kr i uka – ${(PRIS.ar / 12).toFixed(2).replace(".", ",")} kr i måneden`
          : "Avslutt når som helst"}
      </span>
    </button>
  );
}

function AvsluttKnapp({
  onBekreft,
  jobber,
  venter,
  dato,
  prove,
}: {
  onBekreft: () => void;
  jobber: boolean;
  venter: boolean;
  dato: string | null;
  prove: boolean;
}) {
  const [sikker, setSikker] = useState(false);
  if (!sikker) {
    return (
      <button
        onClick={() => setSikker(true)}
        className="mt-4 inline-flex items-center px-5 py-3 rounded-xl text-sm font-semibold text-muted hover:text-danger-ink hover:bg-danger-tint transition-colors"
      >
        Avslutt abonnementet
      </button>
    );
  }
  return (
    <div className="mt-4 flex flex-col gap-3 w-full">
      <p className="text-sm text-ink-soft">
        {prove
          ? `Vil du avslutte? Du blir ikke belastet, og beholder tilgangen${dato ? ` til ${dato}` : " ut prøveperioden"}.`
          : `Vil du avslutte? Abonnementet fornyes ikke, og du beholder tilgangen${dato ? ` til ${dato}` : " ut perioden"}.`}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={onBekreft}
          disabled={jobber}
          className="inline-flex items-center px-5 py-3 rounded-xl text-sm font-semibold bg-danger text-white hover:brightness-110 transition-[filter] disabled:opacity-60"
        >
          {venter ? "Avslutter …" : "Ja, avslutt"}
        </button>
        <button
          onClick={() => setSikker(false)}
          disabled={jobber}
          className="inline-flex items-center border-[1.5px] border-border-strong px-5 py-3 rounded-xl text-sm font-semibold hover:border-foreground transition-colors disabled:opacity-60"
        >
          Behold abonnementet
        </button>
      </div>
    </div>
  );
}

function Ramme({ children, bred }: { children: React.ReactNode; bred?: boolean }) {
  return (
    <main
      id="innhold"
      className={`px-5 sm:px-8 pt-10 sm:pt-14 pb-20 flex flex-col gap-8 w-full mx-auto ${bred ? "max-w-3xl" : "max-w-2xl"}`}
    >
      {children}
    </main>
  );
}

function Overskrift({ over, tittel, tekst }: { over: string; tittel: string; tekst?: string }) {
  return (
    <div className="flex flex-col gap-3 rise">
      <p className="text-sm font-medium text-muted">{over}</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.05]">{tittel}</h1>
      {tekst && <p className="text-lg text-ink-soft max-w-[44ch]">{tekst}</p>}
    </div>
  );
}

function Feilmelding({ tekst }: { tekst: string }) {
  return (
    <p role="alert" className="text-sm font-medium text-danger-ink bg-danger-tint rounded-xl px-4 py-3">
      {tekst}
    </p>
  );
}

function Prikker() {
  return (
    <span className="flex gap-1.5 h-14 items-center" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2.5 h-2.5 rounded-full bg-primary/60 animate-pulse"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}
