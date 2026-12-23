import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, Repeat } from "@/components/icons";
import { Strek } from "@/components/fag/Strek";
import { PremiumMerke } from "@/components/Las";
import { delbart, nesteTema, status, type Neste } from "@/lib/fagvalg";
import { prosentGjennomgatt, REPETISJON, temaHref, type FagKort, type Fremdrift, type TemaIFag } from "@/lib/pensum";

const HVORFOR: Record<Neste<unknown>["hvorfor"], string> = {
  start: "Start her",
  fortsett: "Fortsett der du slapp",
  neste: "Neste tema",
};

const rekkefolge = (i: number) => ({ "--i": i }) as React.CSSProperties;

// Ett fag: navnet stort, forslaget til hva man bør ta nå, og temaene i nummerert
// rekkefølge. flyr: man kom hit ved å trykke på faget, så navnet og streken
// flyttes av fly() i flytt.ts og skal ikke tone inn selv.
export function Fagside({
  fag,
  trinnNavn,
  tilbakeHref,
  tilbake,
  temaer,
  fremdrift,
  feil,
  flyr,
  visPremium,
}: {
  fag: FagKort;
  trinnNavn: string;
  tilbakeHref: string;
  tilbake: () => void;
  // undefined mens de hentes.
  temaer: TemaIFag[] | undefined;
  fremdrift: Record<string, Fremdrift> | undefined;
  feil: boolean;
  flyr: boolean;
  visPremium: boolean;
}) {
  const inn = flyr ? "" : "fv-inn";
  // Navnet flyr forbi teksten og knappen under, så de venter til det er framme.
  const vent = flyr ? 12 : 0;
  const { iGang, prosent } = status(temaer ?? [], fremdrift);
  const neste = temaer && fremdrift ? nesteTema(temaer, fremdrift) : null;

  return (
    <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col items-start lg:sticky lg:top-28">
        <Link
          href={tilbakeHref}
          prefetch={false}
          data-innad
          scroll={false}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            tilbake();
          }}
          className="fv-inn group -ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg pl-1 pr-3 text-sm font-medium text-muted transition-colors duration-200 hover:text-foreground"
        >
          <ChevronLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
          Alle fag på {trinnNavn}
        </Link>
        <h1
          data-navn
          tabIndex={-1}
          lang="nb"
          className={`relative z-10 mt-3 max-w-full break-words font-semibold tracking-[-0.035em] outline-none ${inn} ${
            fag.navn.length > 22
              ? "text-[clamp(34px,10.4vw,56px)] leading-[1.02]"
              : "text-[clamp(46px,14vw,80px)] leading-[0.96]"
          }`}
        >
          {delbart(fag.navn)}
        </h1>
        {fag.antallTemaer > 0 && (
          <p className="fv-inn mt-4 min-h-6 text-muted tabular-nums" style={rekkefolge(2 + vent)}>
            {iGang ? `${iGang} av ${fag.antallTemaer} temaer i gang, ${prosent} % gjennomgått` : `${fag.antallTemaer} temaer`}
          </p>
        )}
        {fag.antallTemaer > 0 && (
          <span className={`mt-3 block w-full ${inn}`} style={rekkefolge(3)}>
            <Strek prosent={iGang ? Math.max(1, prosent) : 0} />
          </span>
        )}
        {/* Plassen holdes av til vi vet hva som er neste, så lista ikke hopper. */}
        {fag.antallTemaer > 0 && !feil && (
          <div className="mt-5 min-h-[5.25rem] w-full empty:hidden">
            {neste && (
              <Link
                href={temaHref("/tema", neste.tema.id)}
                className="fv-inn trykk trykk-gul group flex min-h-[4.75rem] w-full items-center justify-between gap-5 rounded-2xl bg-merke px-5 py-3.5 text-pa-merke hover:bg-merke-dark"
                style={rekkefolge(4 + vent)}
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-pa-merke/75">{HVORFOR[neste.hvorfor]}</span>
                  <span className="text-[17px] font-semibold leading-snug">{neste.tema.navn}</span>
                </span>
                <ArrowRight size={20} className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="tema-label" className="lg:pt-14">
        <h2 id="tema-label" className="sr-only">
          Temaer i {fag.navn}
        </h2>
        {feil ? (
          <p className="text-danger-ink">Fikk ikke hentet temaene. Last inn siden på nytt.</p>
        ) : !fag.antallTemaer ? (
          <div className="fv-inn flex flex-col gap-1.5 border-t border-border-strong pt-6">
            <span className="font-display text-2xl font-semibold tracking-[-0.015em]">Temaene er under arbeid</span>
            <span className="text-muted">De kommer hit så snart de er klare.</span>
          </div>
        ) : (
          <ol className="flex flex-col">
            {temaer
              ? temaer.map((t, i) => <Temarad key={t.id} tema={t} i={i} fremdrift={fremdrift} visPremium={visPremium} />)
              : Array.from({ length: fag.antallTemaer }, (_, i) => (
                  <li key={i} aria-hidden="true" className="grid min-h-[4.25rem] grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-2 border-t border-border first:border-border-strong">
                    <Nummer>{i + 1}</Nummer>
                    <span className="h-5 w-2/3 animate-pulse rounded bg-sunken" />
                  </li>
                ))}
          </ol>
        )}
      </section>
    </div>
  );
}

// Plassen foran temanavnet: nummeret i rekka, eller et ikon.
const Nummer = ({ children }: { children: React.ReactNode }) => (
  <span aria-hidden="true" className="flex text-[15px] font-medium text-muted tabular-nums">
    {children}
  </span>
);

function Temarad({
  tema: t,
  i,
  fremdrift,
  visPremium,
}: {
  tema: TemaIFag;
  i: number;
  fremdrift: Record<string, Fremdrift> | undefined;
  visPremium: boolean;
}) {
  const pst = prosentGjennomgatt(fremdrift?.[t.id]);
  const repetisjon = t.slug === REPETISJON;
  return (
    // Repetisjonen har egen flate som går litt utenfor, så innholdet flukter med radene over.
    <li className={repetisjon ? "-mx-3 mt-5 rounded-2xl bg-sunken px-3" : "border-t border-border first:border-border-strong"}>
      <Link
        href={temaHref("/tema", t.id)}
        className="fv-rute group grid min-h-[4.25rem] grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg py-4"
      >
        <span className="fv-inn" style={rekkefolge(3 + i)}>
          <Nummer>
            {repetisjon ? <Repeat size={18} /> : pst >= 100 ? <Check size={18} className="text-primary" /> : i + 1}
          </Nummer>
        </span>
        <span className="fv-inn flex min-w-0 flex-col gap-1.5" style={rekkefolge(4 + i)}>
          <span lang="nb" className="break-words font-display text-[20px] sm:text-[22px] font-semibold leading-[1.2] tracking-[-0.01em]">
            <span className="fs-merk">{t.navn}</span>
          </span>
          {repetisjon && (
            <span className="text-sm leading-snug text-muted">
              Det viktigste fra alle temaene, før tentamen og eksamen
              {visPremium && <PremiumMerke className="ml-2 align-[0.1em]" />}
            </span>
          )}
        </span>
        <span className="fv-inn flex items-center gap-2.5 pl-2 text-sm text-muted tabular-nums" style={rekkefolge(4 + i)}>
          {pst > 0 && (
            <span className="font-semibold text-foreground">
              {pst} %<span className="sr-only"> gjennomgått</span>
            </span>
          )}
          <ArrowRight size={16} className="text-faint transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
        </span>
      </Link>
    </li>
  );
}
