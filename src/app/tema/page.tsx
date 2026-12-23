"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { SporAi } from "@/components/AiHjelp";
import { Dot } from "@/components/Dot";
import { AppBar } from "@/components/AppBar";
import {
  Book,
  Cards,
  Formel,
  ChevronRight,
  Koble,
  Pen,
  Pyramide,
  Quiz,
  Soppel,
  Stjerne,
  Timer,
} from "@/components/icons";
import { PremiumMerke, Premiumkort } from "@/components/Las";
import { Feilet, Lager, useEgetTema } from "@/components/notater/Lagestatus";
import { Feil, KreverInnlogging, Laster } from "@/components/Tilstand";
import { Tips } from "@/components/Tips";
import { useAuth, useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { endreNavn, erEgetTema, slettEgetTema } from "@/lib/egne";
import { MINST } from "@/lib/formelmatch";
import { antallOppgaver, poengTekst } from "@/lib/miniprove";
import {
  hentFremdrift,
  hentOmfang,
  hentTema,
  prosentGjennomgatt,
  kreverPremium,
  REPETISJON,
  sistOvd,
  temaHref,
  type Resultat,
} from "@/lib/pensum";
import { useHent } from "@/lib/useHent";
import { useTemaId } from "@/lib/useTemaId";
import { TIPS } from "@/lib/tips";

export default function TemaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col flex-1">
          <AppBar back="/fag" backLabel="Fag" />
          <Laster />
        </div>
      }
    >
      <Tema />
    </Suspense>
  );
}

function Tema() {
  const id = useTemaId();
  const { bruker, laster: authLaster } = useAuth();
  const { laster: tilgangLaster, premium } = useTilgang();
  // Temaene kan bare leses av innloggede, så vent på innloggingen før de hentes.
  // Egne temaer (laget av notatene) lages i bakgrunnen: statusen hentes til
  // temaet er klart, og alt annet hentes på nytt når den endrer seg.
  const eget = erEgetTema(id);
  const egen = useEgetTema(eget && bruker ? id : null);
  const versjon = eget ? `:${egen.tema?.status ?? "–"}:${egen.tema?.navn ?? ""}` : "";
  const tema = useHent(id && bruker ? `${id}:${bruker.id}${versjon}` : null, () => hentTema(id!));
  const brukerNokkel = id && bruker ? `${id}:${bruker.id}${versjon}` : null;
  // Repetisjonen av hele faget og egne temaer er Premium. Uten Premium er
  // innholdet der låst, så antall kort og spørsmål hentes ikke.
  const premiumTema = kreverPremium(id);
  const omfang = useHent(!premiumTema || premium ? brukerNokkel : null, () => hentOmfang(id!));
  const fremdrift = useHent(brukerNokkel, () => hentFremdrift([id!]));

  const t = tema.data;
  const tilbake = eget ? "/notater" : t ? `/fag?trinn=${t.trinnId}&fag=${t.fagId}` : "/fag";

  if (!authLaster && !bruker) {
    return (
      <div className="flex flex-col flex-1">
        <AppBar back="/" backLabel="Forsiden" />
        <KreverInnlogging
          tittel="Logg inn for å se temaet"
          tekst="Med en gratis konto kan du øve med flashcards, quiz og sammendrag i alle fag, og med formelmatch der det er formler."
        />
      </div>
    );
  }

  if (eget && (egen.feil || !egen.tema || egen.tema.status !== "klar")) {
    return (
      <div className="flex flex-col flex-1">
        <AppBar back="/notater" backLabel="Egne notater" />
        {egen.feil ? (
          <Feil tegn="sporsmal" tittel="Fant ikke temaet" tekst="Temaet kan være slettet." href="/notater" lenketekst="Til egne notater" />
        ) : !egen.tema ? (
          <Laster />
        ) : egen.tema.status === "lager" ? (
          <Lager tema={egen.tema} />
        ) : (
          <Feilet tema={egen.tema} />
        )}
      </div>
    );
  }

  if (!id || tema.feil) {
    return (
      <div className="flex flex-col flex-1">
        <AppBar back="/fag" backLabel="Fag" />
        <Feil tegn="sporsmal" tittel="Fant ikke temaet" tekst="Lenken kan være feil, eller temaet er flyttet. Velg fag og tema på nytt." />
      </div>
    );
  }

  const f = fremdrift.data?.[id];
  const pst = prosentGjennomgatt(f);
  const o = omfang.data;
  const innlogget = !!bruker;
  const laast = !tilgangLaster && premiumTema && !premium;
  // Gratisplanen: alt er åpent, men miniprøven og tankekartet er Premium.
  const gratis = !tilgangLaster && !premium;
  // Begrepmatch vises bare når temaet har begreper nok (de lages fag for fag),
  // formelmatch bare når temaet har formler nok – ikke i språk, samfunnsfag og
  // andre fag uten formler. Repetisjonstemaet har formlene fra hele faget.
  const medBegreper = !eget && t ? t.antallBegreper >= MINST : false;
  const medFormler = t ? t.antallFormler >= MINST : false;
  const gratisOvinger = [medFormler && "Formelmatch", medBegreper && "begrepmatch"].filter(Boolean).join(" og ");
  // Escape room bygger et huskepalass av minst åtte begreper (start_escape).
  // Ikke i egne notater og ikke i repetisjonen av hele faget.
  const medEscape = !eget && !!t && t.slug !== REPETISJON && (o?.flashcards ?? 0) >= 8;

  return (
    <div className="flex flex-col flex-1">
      <AppBar back={tilbake} backLabel={eget ? "Egne notater" : t ? `${t.trinnNavn} / ${t.fagNavn}` : "Fag"} />

      {!t ? (
        <Laster />
      ) : (
        <main
          id="innhold"
          className="px-5 sm:px-8 pt-10 sm:pt-14 pb-32 flex flex-col gap-12 max-w-5xl w-full mx-auto"
        >
          <div className="grid sm:grid-cols-[1fr_auto] gap-8 items-end rise">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-medium text-muted">
                {t.fagNavn}
                <Dot />
                {eget
                  ? "Fra notatene dine"
                  : t.slug === REPETISJON
                    ? `Alle ${t.antallTemaer - 1} temaene samlet`
                    : `Tema ${t.nummer} av ${t.antallTemaer}`}
              </p>
              <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-[-0.025em] leading-[1.02] hyphens-auto" lang="nb">
                {t.navn}
              </h1>
              <p className="text-lg text-ink-soft leading-relaxed max-w-[52ch]">{t.intro}</p>
            </div>
            {innlogget && fremdrift.data && (
              <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                <ProgressRing value={pst} />
                <div className="flex flex-col sm:items-end">
                  <span className="text-sm font-semibold tabular-nums">{pst} % gjennomgått</span>
                  <span className="text-xs text-muted">{sistOvd(f) ?? "Ikke øvd ennå"}</span>
                </div>
              </div>
            )}
          </div>

          <section aria-labelledby="ov-label" className="flex flex-col gap-4">
            <h2 id="ov-label" className="font-body text-sm font-medium text-muted">
              {laast
                ? eget
                  ? "Egne notater er med i Premium"
                  : `Repetisjonen av hele faget er med i Premium.${
                      gratisOvinger ? ` ${gratisOvinger.charAt(0).toUpperCase()}${gratisOvinger.slice(1)} er gratis.` : ""
                    }`
                : "Velg hvordan du vil øve"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ModeCard
                nr={0}
                href={temaHref("/flashcards", id)}
                laast={laast}
                title="Flashcards"
                text={o ? <>{o.flashcards} kort<Dot />begreper og definisjoner</> : "Begreper og definisjoner"}
                resultat={f?.flashcards}
                icon={<Cards size={22} />}
                featured
              />
              <ModeCard
                nr={1}
                href={temaHref("/quiz", id)}
                laast={laast}
                title="Quiz"
                text={o ? <>{o.quiz} spørsmål<Dot />flervalg med forklaring</> : "Flervalg med forklaring"}
                resultat={f?.quiz}
                icon={<Quiz size={22} />}
              />
              <ModeCard
                nr={2}
                href={temaHref("/sammendrag", id)}
                laast={laast}
                title="Sammendrag"
                text={
                  gratis ? (
                    <>Hele temaet kort forklart<Dot />tankekart med Premium</>
                  ) : (
                    <>Hele temaet kort forklart<Dot />med tankekart</>
                  )
                }
                icon={<Book size={22} />}
              />
              <ModeCard
                nr={3}
                href={temaHref("/miniprove", id)}
                laast={laast || gratis}
                title="Miniprøve"
                text={
                  gratis ? (
                    <>
                      Prøve på tid<Dot />
                      skriveoppgaver rettet av KI
                    </>
                  ) : o?.skriv ? (
                    <>
                      {antallOppgaver(id).raske + antallOppgaver(id).skriv} oppgaver rettet av KI<Dot />
                      {o.minutter} minutter
                    </>
                  ) : o ? (
                    <>
                      {Math.min(o.miniprove, antallOppgaver(id).raske + antallOppgaver(id).skriv)} spørsmål<Dot />
                      {o.minutter} minutter
                    </>
                  ) : (
                    "Skriv svarene selv, på tid"
                  )
                }
                resultat={f?.miniprove}
                icon={<Timer size={22} />}
              />
              {/* Formelmatch og begrepmatch bare når temaet har formler og
                  begreper. Står bare én av dem, tar den hele raden. */}
              {(() => {
                const formel = medFormler && (
                  <ModeCard
                    key="formel"
                    nr={4}
                    href={temaHref("/formler", id)}
                    laast={laast && eget}
                    title="Formelmatch"
                    text={
                      <>
                        {t.antallFormler} formler<Dot />koble sidene på tid
                      </>
                    }
                    icon={<Formel size={22} />}
                    bred={!medBegreper}
                  />
                );
                const begrep = medBegreper && (
                  <ModeCard
                    key="begrep"
                    nr={medFormler ? 5 : 4}
                    href={temaHref("/begreper", id)}
                    laast={false}
                    title="Begrepmatch"
                    text={
                      <>
                        {t.antallBegreper} begreper<Dot />koble begrep og forklaring på tid
                      </>
                    }
                    icon={<Koble size={22} />}
                    bred={!medFormler}
                  />
                );
                return [formel, begrep];
              })()}
              {medEscape && (
                <ModeCard
                  nr={6}
                  href={temaHref("/escape", id)}
                  laast={gratis}
                  title="Escape room"
                  text={
                    <>
                      Velg mellom fire huskepalasser<Dot />husk hva som lå hvor for å komme deg ut
                    </>
                  }
                  icon={<Pyramide size={22} />}
                  bred
                />
              )}

            </div>
            <Premiumkort neste={temaHref("/tema", id)} />
            {eget ? (
              <p className="text-sm text-muted">Laget av KI fra notatene dine. Sjekk mot notatene hvis noe ser feil ut.</p>
            ) : (
              t.status !== "godkjent" && (
                <p className="text-sm text-muted">
                  Innholdet i dette temaet er nytt og blir kvalitetssikret av lærere.
                </p>
              )
            )}
            {eget && <EgneValg id={id} navn={t.navn} />}
          </section>

          {!eget && innlogget && <Studiemetoder id={id} gratis={gratis} />}
        </main>
      )}

      {/* AI-hjelp, og tips om den når eleven har tilgang til den */}
      {t && <SporAi temaId={id} temaNavn={t.navn} fagNavn={t.fagNavn} />}
      {t && !laast && !tilgangLaster && <Tips tips={TIPS.tema} flytende />}
    </div>
  );
}

// Eget tema: gi nytt navn eller slett det (med bekreftelse).
function EgneValg({ id, navn }: { id: string; navn: string }) {
  const router = useRouter();
  const [modus, setModus] = useState<"ingen" | "navn" | "slett">("ingen");
  const [nyttNavn, setNyttNavn] = useState(navn);
  const [jobber, setJobber] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);

  async function lagreNavn(e: React.FormEvent) {
    e.preventDefault();
    setJobber(true);
    setFeil(null);
    try {
      await endreNavn(id, nyttNavn);
      // Hent temaet på nytt, så det nye navnet vises overalt.
      window.location.reload();
    } catch (err) {
      setFeil((err as Error).message);
      setJobber(false);
    }
  }

  async function slett() {
    setJobber(true);
    setFeil(null);
    try {
      await slettEgetTema(id);
      router.push("/notater");
    } catch (err) {
      setFeil((err as Error).message);
      setJobber(false);
    }
  }

  return (
    <div className="border-t border-border pt-6 flex flex-col gap-3">
      {modus === "navn" ? (
        <form onSubmit={lagreNavn} className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <label htmlFor="eget-navn" className="sr-only">
            Nytt navn
          </label>
          <input
            id="eget-navn"
            value={nyttNavn}
            onChange={(e) => setNyttNavn(e.target.value)}
            maxLength={120}
            autoFocus
            className="flex-1 rounded-xl border-[1.5px] border-border-strong bg-background px-4 py-2.5 text-[15px] outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={jobber} className="rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-semibold disabled:opacity-60">
              {jobber ? "Lagrer …" : "Lagre"}
            </button>
            <button type="button" onClick={() => setModus("ingen")} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft hover:bg-sunken">
              Avbryt
            </button>
          </div>
        </form>
      ) : modus === "slett" ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-sm text-ink-soft">Slette temaet og fremdriften? Det kan ikke angres.</span>
          <div className="flex gap-2">
            <button type="button" onClick={slett} disabled={jobber} className="rounded-xl bg-danger text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60">
              {jobber ? "Sletter …" : "Slett"}
            </button>
            <button type="button" onClick={() => setModus("ingen")} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft hover:bg-sunken">
              Avbryt
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModus("navn")}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 -ml-3 text-sm font-semibold text-ink-soft hover:text-foreground hover:bg-sunken"
          >
            <Pen size={16} />
            Gi nytt navn
          </button>
          <button
            type="button"
            onClick={() => setModus("slett")}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink-soft hover:text-danger-ink hover:bg-sunken"
          >
            <Soppel size={16} />
            Slett temaet
          </button>
        </div>
      )}
      {feil && (
        <p role="alert" className="text-sm text-danger-ink">
          {feil}
        </p>
      )}
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 15.5;
  const c = 2 * Math.PI * r;
  return (
    <svg width="64" height="64" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r={r} fill="none" stroke="var(--sunken)" strokeWidth="3" />
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke={value >= 100 ? "var(--success)" : "var(--primary)"}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
        transform="rotate(-90 18 18)"
        className="ring-tegn transition-[stroke-dasharray] duration-700 ease-out-soft"
      />
    </svg>
  );
}

// Studiemetodene med dette temaet ferdig valgt (Premium).
function Studiemetoder({ id, gratis }: { id: string; gratis: boolean }) {
  const [fag, slug] = id.split(":");
  const lenke = (m: string) => {
    const til = `/metoder/${m}?fag=${encodeURIComponent(fag)}&temaer=${encodeURIComponent(slug)}`;
    return gratis ? abonnementHref(til) : til;
  };
  const metoder = [
    { id: "blurting", navn: "Blurting", tekst: "Skriv alt du husker, KI viser hva du glemte" },
    { id: "feynman", navn: "Feynman", tekst: "Forklar et begrep så en 12-åring skjønner det" },
    { id: "pomodoro", navn: "Pomodoro", tekst: "Fokusøkt med pauser, med dette temaet" },
  ];
  return (
    <section aria-labelledby="metoder-label" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="metoder-label" className="flex items-center gap-2.5 font-body text-sm font-medium text-muted">
          Studiemetoder
          {gratis && <PremiumMerke />}
        </h2>
        <Link href="/metoder" className="text-sm font-semibold text-primary hover:text-primary-dark">
          Om metodene
        </Link>
      </div>
      <ul className="grid sm:grid-cols-3 gap-3">
        {metoder.map((m) => (
          <li key={m.id}>
            <Link
              href={lenke(m.id)}
              className="group h-full flex flex-col gap-1 rounded-2xl border border-border bg-surface px-4 py-3.5 hover:border-primary/50 transition-colors"
            >
              <span className="flex items-center justify-between gap-2 font-semibold">
                {m.navn}
                <ChevronRight size={16} className="text-faint transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="text-sm text-muted leading-snug">{m.tekst}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ModeCard({
  nr,
  href,
  laast,
  title,
  text,
  resultat,
  icon,
  featured,
  bred,
}: {
  nr: number;
  href: string;
  laast: boolean;
  title: string;
  text: React.ReactNode;
  resultat?: Resultat;
  icon: React.ReactNode;
  featured?: boolean;
  bred?: boolean;
}) {
  // Låst (Premium): til abonnementet, og derfra rett til øvingen etter kjøpet.
  const lenke = laast ? abonnementHref(href) : href;
  return (
    <Link
      href={lenke}
      style={{ animationDelay: `${80 + nr * 60}ms` }}
      className={`modus trykk rise group flex items-center gap-4 rounded-2xl p-5 sm:p-6 border bg-surface border-border hover:border-primary/50 ${bred ? "sm:col-span-2" : ""}`}
    >
      <span
        className={`modus-ikon w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
          featured && !laast ? "bg-primary text-white" : "bg-primary-tint text-primary"
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="text-lg font-semibold">{title}</span>
        <span className="text-sm text-muted">{text}</span>
        {resultat && (
          <span className="flex items-center gap-2 mt-1.5">
            <Stjerner andel={resultat.beste / resultat.av} forsinkelse={420 + nr * 60} />
            <span className="text-xs font-semibold text-success-ink tabular-nums">
              Beste: {poengTekst(resultat.beste)} av {resultat.av}
            </span>
          </span>
        )}
      </span>
      {laast ? (
        <PremiumMerke className="shrink-0" />
      ) : (
        <ChevronRight
          size={20}
          className="shrink-0 text-faint transition-[translate,scale,color] duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
        />
      )}
    </Link>
  );
}

// Stjerner for beste resultat, som på et brett i et spill: én fra halvparten
// riktig, to fra 80 %, tre for alt riktig. De snurrer inn én og én.
function Stjerner({ andel, forsinkelse }: { andel: number; forsinkelse: number }) {
  const antall = andel >= 1 ? 3 : andel >= 0.8 ? 2 : andel >= 0.5 ? 1 : 0;
  return (
    <span role="img" aria-label={`${antall} av 3 stjerner`} className="flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={i < antall ? "stjerne-inn stjerne-gull" : "text-border-strong"}
          style={i < antall ? { animationDelay: `${forsinkelse + i * 110}ms` } : undefined}
        >
          <Stjerne size={15} fylt={i < antall} />
        </span>
      ))}
    </span>
  );
}
