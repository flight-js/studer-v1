"use client";

import { gsap } from "gsap";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Close, Lock, Pokal, Timer } from "@/components/icons";
import { Merkeikon, Navnemerker } from "@/components/konkurranse/Navnemerke";
import { formaterTid, type Toppplass } from "@/lib/konkurranse";
import { GRAV, KART, finnSted, storForbokstav, type Kart } from "@/lib/escape/kart";
import { nokkel, type EscapeApi, type Palassinfo, type Resultat, type Start, type Ting } from "@/lib/escape/palass";
import { stokk } from "@/lib/stokk";
import { forsteBesok, Omvisning } from "./Omvisning";
import { Huskebilde, useHuskekoblinger, type Huskekoblinger } from "./Huskebilde";
import { Plan, SCENE, type Stedstatus } from "./Plan";

// Escape room: et huskepalass for temaet.
//
// Rom for rom legger eleven hvert begrep på et sted på kartet: trykk på stedet
// som lyser (eller på knappen), så flyr kortet dit. Eleven ser over rommet og
// må huske hva som lå hvor for å låse opp døra videre. Etter fjerde rom
// slukner fakkelen, og eleven går ruten baklengs ut og svarer på hva tingene
// betyr.
//
// «Flukt på tid» (etter første flukt): bare dørene og finalen, på tid. Hver
// feil gir 5 sekunder ekstra. Tiden måles av serveren.
//
// Bevegelsene: kameraet, fakkelen og dørene ligger i Plan.tsx; kortet som flyr
// til stedet bruker Web Animations her. Med redusert bevegelse hopper kortet rett
// på plass.

type Fase =
  | { t: "intro" }
  | { t: "tur" }
  | { t: "starter" }
  | { t: "lar"; rom: number; i: number }
  | { t: "sett"; rom: number }
  | { t: "dor"; rom: number }
  | { t: "apen"; rom: number }
  | { t: "morket" }
  | { t: "finale" }
  | { t: "avslutter" }
  | { t: "ferdig"; r: Resultat; forsteGang: boolean };

type Feilmelding = { tekst: string; igjen?: () => void };

const STRAFF_MS = 5000;
const PRIMAR =
  "group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark disabled:opacity-60";
const roligBevegelse = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const nr = (i: number) => ({ "--i": i }) as React.CSSProperties;

// Kortet løfter seg fra panelet og flyr i en bue ned på stedet i planen, der
// det krymper til størrelsen på markøren. Løses når kortet har landet.
function flyTil(fra: HTMLElement | null, til: Element | null, tekst: string, fly: HTMLElement | null): Promise<void> {
  if (!fra || !til || !fly || til.closest('[data-lett="true"]') || roligBevegelse()) return Promise.resolve();
  const a = fra.getBoundingClientRect();
  const b = til.getBoundingClientRect();
  const sx = a.left + a.width / 2;
  const sy = a.top + a.height / 2;
  const ex = b.left + b.width / 2;
  const ey = b.top + b.height / 2;
  // Kontrollpunktet ligger over begge, så kortet løftes før det faller på plass.
  const kx = (sx + ex) / 2;
  const ky = Math.min(sy, ey) - Math.max(70, Math.abs(sx - ex) * 0.3);
  const slutt = Math.max(0.08, 40 / a.width);
  fly.textContent = tekst;
  // Én ferdig kurve på kompositoren, uten ny beregning på hovedtråden per bilde.
  if (!fly.animate) return Promise.resolve();
  Object.assign(fly.style, { display: "flex", width: a.width + "px", height: a.height + "px" });
  const bane = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const u = 1 - t;
    const x = u*u*sx + 2*u*t*kx + t*t*ex;
    const y = u*u*sy + 2*u*t*ky + t*t*ey;
    return {
      transform: `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${1-(1-slutt)*t}) rotate(${-6*Math.sin(Math.PI*t)}deg)`,
      opacity: Math.min(1, 8*u),
    };
  });
  const tur = fly.animate(bane, { duration: 430, easing: "cubic-bezier(.34,.05,.22,1)" });
  return tur.finished.then(() => undefined, () => undefined).finally(() => { fly.style.display = "none"; });
}

export function Escape({
  api,
  temaId,
  temaNavn,
  tilbake,
  kart = GRAV,
}: {
  api: EscapeApi;
  temaId: string;
  temaNavn: string;
  tilbake: string;
  kart?: Kart;
}) {
  const koblinger = useHuskekoblinger(temaId);
  const [fase, setFase] = useState<Fase>({ t: "intro" });
  const [info, setInfo] = useState<Palassinfo | null | undefined>(undefined);
  const [spill, setSpill] = useState<Start | null>(null);
  const [medTid, setMedTid] = useState(false);
  const [feil, setFeil] = useState<Feilmelding | null>(null);
  // Feil per sted i hver dør (1–4) og i finalen (5), til oppsummeringen.
  const [dorfeil, setDorfeil] = useState<Record<number, number[]>>({});
  const [straffer, setStraffer] = useState(0);
  const [startet, setStartet] = useState(0);
  const [sluttid, setSluttid] = useState<number | null>(null);
  const starter = useRef(false);
  const avslutter = useRef(false);
  const legger = useRef(false);
  // Stedet fakkelen står ved under dørene og finalen.
  const [fokus, setFokus] = useState<{ rom: number; plass: number } | null>(null);
  const [svarstatus, setSvarstatus] = useState<Record<string, Stedstatus>>({});
  // Kortet er i lufta, og stedet det sist landet på.
  const [flyr, setFlyr] = useState(false);
  const [landet, setLandet] = useState<string | null>(null);
  const kortRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let aktiv = true;
    api
      .hentPalass(temaId, kart.id)
      .then((p) => aktiv && setInfo(p))
      .catch(() => aktiv && setInfo(null));
    return () => {
      aktiv = false;
    };
  }, [api, temaId, kart.id]);

  const rom = useMemo(() => {
    const alle = spill?.plassering ?? [];
    return [1, 2, 3, 4].map((r) => alle.filter((t) => t.rom === r).sort((a, b) => a.plass - b.plass));
  }, [spill]);
  const steder = useMemo(() => rom.flat().map((t) => ({ rom: t.rom, plass: t.plass })), [rom]);
  // Finalen går ruten baklengs: fra skattkammeret og ut.
  const utTing = useMemo(() => [...rom.flat()].reverse(), [rom]);

  const settStatus = useCallback((k: string, st: Stedstatus) => setSvarstatus((m) => ({ ...m, [k]: st })), []);
  const straff = useCallback(() => setStraffer((n) => n + 1), []);

  function avbrutt(e: unknown) {
    if (!(e instanceof Error)) return false;
    const tilgang = e.message === "Krever Premium";
    if (!tilgang && !["Start en ny runde", "Runden er for gammel", "Fant ikke runden"].includes(e.message)) return false;
    setSpill(null);
    setFase({ t: "intro" });
    setFeil({ tekst: tilgang ? "Du trenger Premium for å spille." : "Runden er utløpt. Start en ny runde." });
    return true;
  }

  async function start(tid: boolean) {
    if (starter.current) return;
    starter.current = true;
    const sendt = performance.now();
    setFeil(null);
    setFase({ t: "starter" });
    try {
      const s = await api.start(temaId, kart.id, tid);
      setSpill(s);
      setFokus(null);
      setDorfeil({});
      setStraffer(0);
      setSvarstatus({});
      setLandet(null);
      setFlyr(false);
      setMedTid(tid);
      // Anslå nettveien ved start. Hvert svar synkroniserer med serverklokka.
      setStartet((sendt + performance.now()) / 2);
      setSluttid(null);
      setFase(tid ? { t: "dor", rom: 1 } : { t: "lar", rom: 1, i: 0 });
    } catch (e) {
      setFase({ t: "intro" });
      if (avbrutt(e)) return;
      const melding = e instanceof Error ? e.message : "";
      setFeil({
        tekst: melding.includes("for lite innhold")
          ? "Temaet har for få begreper til et huskepalass. Det trengs minst åtte."
          : melding.includes("For mange")
            ? "Du har startet mange runder den siste timen. Vent litt og prøv igjen."
            : "Fikk ikke åpnet kartet. Sjekk nettet og prøv igjen.",
      });
    } finally {
      starter.current = false;
    }
  }

  async function legg() {
    if (fase.t !== "lar" || legger.current) return;
    const iRom = rom[fase.rom - 1];
    const t = iRom[fase.i];
    if (!t) return;
    const k = nokkel(t.rom, t.plass);
    legger.current = true;
    setFlyr(true);
    await flyTil(kortRef.current, planRef.current?.querySelector(`[data-sted="${k}"]`) ?? null, t.begrep, flyRef.current);
    legger.current = false;
    setFlyr(false);
    setLandet(k);
    setFase(fase.i + 1 < iRom.length ? { t: "lar", rom: fase.rom, i: fase.i + 1 } : { t: "sett", rom: fase.rom });
  }

  async function lagreSvar(nr: number, forsok: number, valg: string) {
    if (!spill || (fase.t !== "dor" && fase.t !== "finale")) throw new Error("Ingen aktiv dør");
    const dor = fase.t === "finale" ? 5 : fase.rom;
    let kvittering;
    try {
      kvittering = await api.svarDor(spill.runde, dor, nr, forsok, valg);
    } catch (e) {
      avbrutt(e);
      throw e;
    }
    if (medTid && kvittering) {
      if (dor === 5 && nr === utTing.length && kvittering.riktig) setSluttid(kvittering.tidMs);
      else setStartet(performance.now() - kvittering.tidMs);
    }
    return kvittering?.riktig;
  }

  function ferdigDor(r: number, f: number[]) {
    setDorfeil((d) => ({ ...d, [r]: f }));
    setFokus(null);
    if (r === 5) return void avslutt();
    if (medTid) {
      if (r === 4) setSvarstatus({});
      setFase(r < 4 ? { t: "dor", rom: r + 1 } : { t: "finale" });
    } else setFase({ t: "apen", rom: r });
  }

  async function avslutt() {
    if (!spill || avslutter.current) return;
    avslutter.current = true;
    setFeil(null);
    setFase({ t: "avslutter" });
    try {
      const r = await api.avslutt(spill.runde);
      const forsteGang = !spill.fullfort;
      setInfo((i) => (i ? { ...i, fullfort: true } : { id: spill.palass, fullfort: true, antall: spill.plassering.length }));
      setFase({ t: "ferdig", r, forsteGang });
    } catch (e) {
      if (avbrutt(e)) return;
      // Siste dør er allerede lagret. Prøv bare å hente sluttkvitteringen igjen.
      setFeil({ tekst: "Fikk ikke bekreftet resultatet. Sjekk nettet.", igjen: () => void avslutt() });
    } finally {
      avslutter.current = false;
    }
  }

  // ---------------------------------------------------------------- Visningen

  let planRom: number | null = null;
  let lampe: React.ComponentProps<typeof Plan>["lampe"] = null;
  let etikett: string | null = null;
  let status: Record<string, Stedstatus> = {};
  let morke = false;
  let lyst = false;
  let klikkbar: string | null = null;
  const stedNavn = (r: number, p: number) => finnSted(kart, r, p)?.navn ?? "";

  if (fase.t === "lar") {
    const iRom = rom[fase.rom - 1];
    const t = iRom[fase.i];
    planRom = fase.rom;
    lampe = t ? { rom: t.rom, plass: t.plass } : null;
    etikett = t ? stedNavn(t.rom, t.plass) : null;
    klikkbar = t && !flyr ? nokkel(t.rom, t.plass) : null;
    status = Object.fromEntries(
      iRom.map((u, j) => [nokkel(u.rom, u.plass), j < fase.i ? "klar" : j === fase.i ? "aktiv" : "venter"])
    );
  } else if (fase.t === "sett") {
    // Fakkelen går bort til døra videre (i skattkammeret: siste sted).
    const siste = rom[fase.rom - 1].at(-1);
    planRom = fase.rom;
    lampe = fase.rom < 4 ? { dor: fase.rom + 1 } : siste ? { rom: siste.rom, plass: siste.plass } : null;
    lyst = true;
    status = Object.fromEntries(rom[fase.rom - 1].map((u) => [nokkel(u.rom, u.plass), "klar"]));
  } else if (fase.t === "dor" || fase.t === "finale") {
    planRom = fokus?.rom ?? (fase.t === "dor" ? fase.rom : 4);
    lampe = fokus;
    etikett = fokus ? stedNavn(fokus.rom, fokus.plass) : null;
    status = svarstatus;
    morke = fase.t === "finale";
  } else if (fase.t === "apen") {
    planRom = fase.rom;
    lampe = fase.rom < 4 ? { dor: fase.rom + 1 } : "ut";
  } else if (fase.t === "morket" || fase.t === "avslutter") {
    planRom = fase.t === "morket" ? 4 : null;
    lampe = fase.t === "morket" ? { dor: 4 } : "ut";
    morke = true;
  } else if (fase.t === "ferdig") {
    lampe = "ut";
  }

  // Dørene som er låst opp: én per rom eleven er ferdig med.
  const apne =
    fase.t === "lar" || fase.t === "sett" || fase.t === "dor"
      ? fase.rom - 1
      : fase.t === "apen"
        ? fase.rom
        : fase.t === "intro" || fase.t === "starter"
          ? 0
          : 4;

  const iSpillet = fase.t !== "tur" && fase.t !== "intro" && fase.t !== "starter" && fase.t !== "ferdig";
  const romNavn = planRom ? kart.rom[planRom - 1].navn : kart.navn;
  const beskrivelse = planRom
    ? `Plan over ${romNavn.toLowerCase()} i ${kart.navn}${etikett ? `. Fakkelen står ved ${etikett}.` : "."}`
    : `Plan over ${kart.navn} med fire rom. ${apne} av 4 dører er åpne.`;

  return (
    <div className="fs-natt flex-1 flex flex-col bg-natt text-background">
      <header className="sticky top-0 z-40 bg-natt lg:bg-natt/90 lg:backdrop-blur-md border-b border-natt-linje">
        <div className={`${SCENE.bredde} mx-auto flex items-center gap-4 px-5 sm:px-8 h-16`}>
          <Link
            href={tilbake}
            aria-label="Avslutt escape room"
            className="p-2 -ml-2 rounded-lg text-background/60 hover:text-background hover:bg-natt-hevet transition-colors"
          >
            <Close size={20} />
          </Link>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-xs text-background/55 truncate">{temaNavn}</span>
            <span className="font-display italic text-[15px] text-lampe truncate">
              {iSpillet && planRom ? `${kart.navn} · ${romNavn}` : kart.navn}
            </span>
          </div>
          {iSpillet && (
            <div className="flex items-center gap-4">
              {medTid && <Klokke startet={startet} straffer={straffer} sluttid={sluttid} />}
              <Dorer apne={apne} />
            </div>
          )}
        </div>
      </header>

      {/* Kortet som flyr fra panelet til stedet i planen (styres av flyTil) */}
      <div
        ref={flyRef}
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 hidden items-center justify-center rounded-2xl border border-lampe/60 bg-[#1f1b12] px-5 text-center font-display text-[28px] font-semibold text-lampe shadow-[0_0_40px_rgba(255,217,140,0.3)] pointer-events-none will-change-transform"
      />

      {fase.t === "tur" ? (
        <Omvisning kart={kart} onStart={() => void start(false)} />
      ) : fase.t === "intro" || fase.t === "starter" ? (
        <Intro kart={kart} info={info} starter={fase.t === "starter"} feil={feil} onStart={(tid) => {
          if (!tid && forsteBesok(kart)) setFase({ t: "tur" });
          else void start(tid);
        }} onTur={() => setFase({ t: "tur" })} api={api} temaId={temaId} />
      ) : (
        <main
          id="innhold"
          className={SCENE.main}
        >
          {/* På mobil står planen fast øverst, så eleven ser den mens panelet skifter. */}
          <div
            ref={planRef}
            className={`${SCENE.plan} ${fase.t === "ferdig" ? "" : SCENE.fast}`}
          >
            <Plan
              kart={kart}
              rom={planRom}
              steder={steder}
              status={status}
              lampe={lampe}
              etikett={etikett}
              morke={morke}
              lyst={lyst}
              beskrivelse={beskrivelse}
              modus={fase.t === "ferdig" ? "fri" : "spill"}
              apne={apne}
              inngang
              klikkbar={klikkbar}
              onSted={() => void legg()}
              landet={landet}
            />
          </div>

          <div className={SCENE.panel}>
            {feil && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-[#d65252]/50 bg-[#2d1818] px-4 py-3 text-sm text-[#f2a7a3] flex items-center justify-between gap-3"
              >
                <span>{feil.tekst}</span>
                {feil.igjen && (
                  <button type="button" onClick={feil.igjen} className="shrink-0 font-semibold underline underline-offset-4">
                    Prøv igjen
                  </button>
                )}
              </div>
            )}

            {fase.t === "lar" && rom[fase.rom - 1][fase.i] && (
              <Lar
                key={`${fase.rom}-${fase.i}`}
                kart={kart}
                ting={rom[fase.rom - 1][fase.i]}
                nr={fase.i + 1}
                av={rom[fase.rom - 1].length}
                forste={fase.rom === 1 && fase.i === 0}
                koblinger={koblinger}
                flyr={flyr}
                kortRef={kortRef}
                onLegg={() => void legg()}
              />
            )}

            {fase.t === "sett" && (
              <Sett
                kart={kart}
                ting={rom[fase.rom - 1]}
                onDor={() => setFase({ t: "dor", rom: fase.rom })}
                onPaNytt={() => setFase({ t: "lar", rom: fase.rom, i: 0 })}
              />
            )}

            {fase.t === "dor" && (
              <Sporsmalsrekke
                key={`dor-${fase.rom}`}
                tittel={fase.rom < 4 ? `Døra til ${kart.rom[fase.rom].navn.toLowerCase()}` : "Utgangen"}
                sporsmal={dorsporsmal(kart, rom[fase.rom - 1])}
                rask={medTid}
                onFokus={setFokus}
                onStatus={settStatus}
                onFeil={straff}
                onSvar={lagreSvar}
                onFerdig={(f) => ferdigDor(fase.rom, f)}
              />
            )}

            {fase.t === "apen" && (
              <Apen
                kart={kart}
                rom={fase.rom}
                feil={(dorfeil[fase.rom] ?? []).reduce((a, b) => a + b, 0)}
                onVidere={() => {
                  setFokus(null);
                  setFase(fase.rom < 4 ? { t: "lar", rom: fase.rom + 1, i: 0 } : { t: "morket" });
                }}
              />
            )}

            {fase.t === "morket" && (
              <Morket
                onGa={() => {
                  setSvarstatus({});
                  setFokus(null);
                  setFase({ t: "finale" });
                }}
              />
            )}

            {fase.t === "finale" && (
              <Sporsmalsrekke
                key="finale"
                tittel="Ut i mørket"
                sporsmal={finalesporsmal(kart, utTing)}
                rask={medTid}
                onFokus={setFokus}
                onStatus={settStatus}
                onFeil={straff}
                onSvar={lagreSvar}
                onFerdig={(f) => ferdigDor(5, f)}
              />
            )}

            {fase.t === "avslutter" && !feil && <p className="text-background/60 py-10">Lagrer …</p>}

            {fase.t === "ferdig" && (
              <Ferdig
                kart={kart}
                r={fase.r}
                forsteGang={fase.forsteGang}
                bommet={rom.flat().filter((t) => {
                  const iRom = rom[t.rom - 1].indexOf(t);
                  return (dorfeil[t.rom]?.[iRom] ?? 0) > 0 || (dorfeil[5]?.[utTing.indexOf(t)] ?? 0) > 0;
                })}
                tilbake={tilbake}
                onTid={() => start(true)}
                api={api}
                temaId={temaId}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Småbiter

// Overskrift som kommer ord for ord (samme bevegelse som pulten ved
// innloggingen). Skjermlesere får hele teksten fra sr-only-kopien.
function Ord({ tekst }: { tekst: string }) {
  const ord = tekst.split(" ");
  return (
    <>
      <span className="sr-only">{tekst}</span>
      <span aria-hidden="true">
        {ord.map((o, i) => (
          <span key={i}>
            <span className="ord-maske">
              <span className="pult-ord" style={nr(i)}>
                {o}
              </span>
            </span>
            {i < ord.length - 1 && " "}
          </span>
        ))}
      </span>
    </>
  );
}

// Tallet teller opp fra null når det vises. Uten JavaScript og med redusert
// bevegelse står sluttallet der fra start.
function Telling({ til, foran = "" }: { til: number; foran?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || roligBevegelse()) return;
    const p = { n: 0 };
    el.textContent = `${foran}0`;
    const tw = gsap.to(p, {
      n: til,
      duration: 1.1,
      delay: 0.45,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = `${foran}${Math.round(p.n)}`;
      },
    });
    return () => {
      tw.kill();
      el.textContent = `${foran}${til}`;
    };
  }, [til, foran]);
  return (
    <span ref={ref}>
      {foran}
      {til}
    </span>
  );
}

// Overlinja over panelet: rommet eller døra, og én strek per sted (fylt for
// det som er gjort, halvfylt for det eleven står ved).
function Overlinje({ tekst, n, av, las = false, id }: { tekst: string; n: number; av: number; las?: boolean; id?: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 id={id} className="inline-flex min-w-0 items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-lampe/85">
        {las && <Lock size={14} className="shrink-0" />}
        <span className="leading-snug">{tekst}</span>
      </h2>
      <span className="flex shrink-0 items-center gap-1">
        <span className="sr-only">
          {Math.min(n + 1, av)} av {av}
        </span>
        {Array.from({ length: av }, (_, j) => (
          <span
            key={j}
            aria-hidden="true"
            className={`h-1 rounded-full transition-colors duration-300 ${av > 6 ? "w-1 sm:w-2" : "w-3.5 sm:w-5"} ${
              j < n ? "bg-lampe" : j === n ? "bg-lampe/45" : "bg-background/12"
            }`}
          />
        ))}
      </span>
    </div>
  );
}

// Dørene i headeren: små døråpninger, fylt når døra er låst opp.
function Dorer({ apne }: { apne: number }) {
  return (
    <span role="img" aria-label={`${apne} av 4 dører åpne`} className="flex items-center gap-1.5">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`h-3 w-2.5 rounded-t-full border transition-[background-color,border-color,box-shadow] duration-500 ${
            n <= apne ? "bg-lampe border-lampe shadow-[0_0_8px_rgba(255,217,140,0.7)]" : "border-lampe/45"
          }`}
        />
      ))}
    </span>
  );
}

function Klokke({ startet, straffer, sluttid }: { startet: number; straffer: number; sluttid: number | null }) {
  const [na, setNa] = useState(() => performance.now());
  useEffect(() => {
    if (sluttid !== null) return;
    const id = setInterval(() => setNa(performance.now()), 100);
    return () => clearInterval(id);
  }, [sluttid]);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-lampe tabular-nums whitespace-nowrap">
      <Timer size={16} />
      {formaterTid((sluttid ?? Math.max(0, na - startet)) + straffer * STRAFF_MS)}
    </span>
  );
}

// ---------------------------------------------------------------- Introen

const KARTVALG = [
  [KART.grav, "Graven", "merke-grav"],
  [KART.salen, "Museet", "merke-tyven"],
  [KART.huset, "Huset", "merke-1986"],
  [KART.kaffebar, "Kaffebaren", "merke-gjest"],
] as const;

function Kartvalg({ kart, starter }: { kart: Kart; starter: boolean }) {
  const velg = (id: string) => {
    if (kart.id === id) return;
    const url = new URL(window.location.href);
    url.searchParams.set("kart", id);
    window.history.replaceState(null, "", url);
  };
  return (
    <div role="group" aria-label="Velg huskepalass" className="grid grid-cols-4 gap-1 rounded-2xl border border-natt-linje p-1">
      {KARTVALG.map(([valg, navn, merke]) => (
        <button key={valg.id} type="button" aria-pressed={kart.id === valg.id} aria-label={valg.navn}
          disabled={starter} onClick={() => velg(valg.id)}
          className="flex min-h-15 flex-col items-center justify-center gap-1.5 rounded-xl text-[11px] min-[380px]:text-xs sm:text-sm font-semibold text-background/75 hover:text-lampe aria-pressed:bg-lampe/15 aria-pressed:text-lampe focus-visible:outline-2 focus-visible:outline-lampe">
          <Merkeikon merke={merke} size={21} />
          {navn}
        </button>
      ))}
    </div>
  );
}

function Intro({
  kart,
  info,
  starter,
  feil,
  onStart,
  onTur,
  api,
  temaId,
}: {
  kart: Kart;
  info: Palassinfo | null | undefined;
  starter: boolean;
  feil: Feilmelding | null;
  onTur: () => void;
  onStart: (medTid: boolean) => void;
  api: EscapeApi;
  temaId: string;
}) {
  const laster = info === undefined;
  return (
    <main
      id="innhold"
      className={`flex-1 w-full ${SCENE.bredde} mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-24 lg:pb-12 grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-8 lg:gap-16 items-center lg:min-h-[calc(100dvh-4rem)]`}
    >
      <div className="order-2 lg:order-1 flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <p className="pult-inn text-sm font-medium text-lampe" style={nr(0)}>
            Escape room
          </p>
          <h1 className="font-display text-5xl sm:text-7xl font-semibold tracking-[-0.03em] leading-[0.98]">
            <Ord tekst={kart.navn} />
          </h1>
          <p className="pult-inn text-lg text-background/75 leading-relaxed max-w-[40ch]" style={nr(2)}>
            {kart.ingress}
          </p>
        </div>

        {feil && (
          <p role="alert" className="rounded-xl border border-[#d65252]/50 bg-[#2d1818] px-4 py-3 text-sm text-[#f2a7a3]">
            {feil.tekst}
          </p>
        )}

        <p className="pult-inn flex items-center gap-2.5 text-sm text-background/55 tabular-nums" style={nr(3)}>
          <span>4 rom</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-lampe/50" />
          <span>{info ? `${info.antall} begreper` : "Opptil 20 begreper"}</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-lampe/50" />
          <span>Én vei ut</span>
        </p>

        <div className="pult-inn flex flex-wrap items-center gap-3" style={nr(4)}>
          <button
            type="button"
            disabled={laster || starter}
            onClick={() => onStart(false)}
            className={`${PRIMAR} px-6 py-3.5 text-[15px]`}
          >
            {starter ? `Åpner ${kart.bestemt} …` : info ? `Gå inn i ${kart.bestemt} igjen` : `Gå inn i ${kart.bestemt}`}
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
          {info?.fullfort && (
            <button
              type="button"
              disabled={starter}
              onClick={() => onStart(true)}
              className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-natt-linje px-5 py-3.5 text-[15px] font-semibold text-background hover:border-lampe/60 transition-[border-color,scale] active:scale-[0.98] disabled:opacity-60"
            >
              <Timer size={16} className="text-lampe" />
              Flukt på tid
            </button>
          )}
        </div>
        {kart.historie && (
          <button type="button" className="self-start py-2 text-sm font-semibold text-lampe underline-offset-4 hover:underline"
            onClick={onTur} disabled={starter || laster}>{info ? "Se omvisningen igjen" : "Se omvisningen"}</button>
        )}
        {info?.fullfort && <Toppliste api={api} temaId={temaId} kart={kart} />}
      </div>

      <div className="order-1 lg:order-2 flex flex-col gap-3">
        <Kartvalg kart={kart} starter={starter} />
        <div className="rounded-2xl overflow-hidden border border-natt-linje shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)]">
          <Plan
            kart={kart}
            rom={null}
            modus="oversikt"
            apne={0}
            steder={kart.rom.flatMap((r) => r.steder.map((s) => ({ rom: r.nr, plass: s.plass })))}
            beskrivelse={`Plan over ${kart.navn} med fire rom.`}
          />
        </div>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- Legg kortet på plass

function Lar({
  kart,
  ting,
  nr: plassNr,
  av,
  forste,
  flyr,
  koblinger,
  kortRef,
  onLegg,
}: {
  kart: Kart;
  ting: Ting;
  koblinger: Huskekoblinger;
  nr: number;
  av: number;
  forste: boolean;
  flyr: boolean;
  kortRef: React.RefObject<HTMLDivElement | null>;
  onLegg: () => void;
}) {
  const sted = finnSted(kart, ting.rom, ting.plass)!;
  return (
    <section aria-labelledby="lar-begrep" className="flex flex-col gap-5">
      <Overlinje tekst={kart.rom[ting.rom - 1].navn} n={plassNr - 1} av={av} />
      <div
        ref={kortRef}
        className={`rise-rask flex items-start gap-4 rounded-2xl border border-lampe/35 bg-[#1f1b12] p-5 shadow-[0_0_40px_rgba(255,217,140,0.08)] transition-opacity duration-100 ${
          flyr ? "opacity-0" : ""
        }`}
      >
        <span
          aria-hidden="true"
          className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-lampe bg-lampe/15 text-sm font-bold text-lampe tabular-nums"
        >
          {ting.plass}
        </span>
        <div className="min-w-0 flex flex-col gap-1.5">
          <h2 id="lar-begrep" lang="nb" className="font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.02em] text-lampe hyphens-auto">
            {ting.begrep}
          </h2>
          <p className="text-[15px] leading-relaxed text-background/80">{ting.betydning}</p>
          <Huskebilde sted={sted} ting={ting} koblinger={koblinger} />
        </div>
      </div>
      <div className="flex flex-col items-start gap-2.5">
        <button type="button" onClick={onLegg} disabled={flyr} autoFocus={!forste} className={PRIMAR}>
          Legg {sted.hvor}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Se over rommet

function Sett({ kart, ting, onDor, onPaNytt }: { kart: Kart; ting: Ting[]; onDor: () => void; onPaNytt: () => void }) {
  return (
    <section aria-labelledby="sett" className="flex flex-col gap-5">
      <h2 id="sett" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        <Ord tekst="Husk hvor de ligger" />
      </h2>
      <ol className="flex flex-col gap-2">
        {ting.map((t, i) => (
          <li key={t.plass} className="pult-inn flex items-center gap-3" style={nr(i + 1)}>
            <span className="size-7 shrink-0 rounded-full bg-lampe text-natt text-xs font-bold flex items-center justify-center">
              {t.plass}
            </span>
            <span className="min-w-0">
              <span className="font-semibold text-lampe">{t.begrep}</span>
              <span className="text-sm text-background/50"> · {finnSted(kart, t.rom, t.plass)?.navn}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="pult-inn flex flex-wrap items-center gap-4 pt-1" style={nr(ting.length + 1)}>
        <button type="button" onClick={onDor} autoFocus className={PRIMAR}>
          <Lock size={16} />
          Lås opp døra
        </button>
        <button type="button" onClick={onPaNytt} className="text-sm font-semibold text-background/60 hover:text-background">
          Legg dem på nytt
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Dørene og finalen

type Sporsmal = {
  rom: number;
  plass: number;
  tekst: string;
  alternativer: string[];
  riktig: string;
  etterpa: string;
};

function dorsporsmal(kart: Kart, ting: Ting[]): Sporsmal[] {
  // Samme rekkefølge på alternativene gjennom hele døra, så eleven finner dem igjen.
  const alternativer = stokk([...new Set(ting.map((t) => t.begrep))]);
  return ting.map((t) => ({
    rom: t.rom,
    plass: t.plass,
    tekst: `Hva lå ${finnSted(kart, t.rom, t.plass)?.hvor}?`,
    alternativer,
    riktig: t.begrep,
    etterpa: t.betydning,
  }));
}

// Fire betydninger å velge mellom: den riktige og tre andre fra palasset,
// helst av samme slag (formler med formler).
function finalesporsmal(kart: Kart, ting: Ting[]): Sporsmal[] {
  return ting.map((t) => {
    const andre = (lik: boolean) =>
      stokk(ting.filter((u) => u !== t && (u.type === t.type) === lik && u.betydning !== t.betydning).map((u) => u.betydning));
    const lure = [...new Set([...andre(true), ...andre(false)])].slice(0, 3);
    return {
      rom: t.rom,
      plass: t.plass,
      tekst: `Hva betyr det som lå ${finnSted(kart, t.rom, t.plass)?.hvor}?`,
      alternativer: stokk([t.betydning, ...lure]),
      riktig: t.betydning,
      etterpa: t.begrep,
    };
  });
}

function Sporsmalsrekke({
  tittel,
  sporsmal,
  rask,
  onFokus,
  onStatus,
  onFeil,
  onSvar,
  onFerdig,
}: {
  tittel: string;
  sporsmal: Sporsmal[];
  rask: boolean;
  onFokus: (f: { rom: number; plass: number }) => void;
  onStatus: (nokkel: string, s: Stedstatus) => void;
  onFeil: () => void;
  onSvar: (nr: number, forsok: number, valg: string) => Promise<boolean | undefined>;
  onFerdig: (feil: number[]) => void;
}) {
  // Spørsmålene (med stokkede alternativer) lages én gang per dør.
  const [liste] = useState(sporsmal);
  const [i, setI] = useState(0);
  const [feil, setFeil] = useState<number[]>(() => liste.map(() => 0));
  const [bom, setBom] = useState<Set<string>>(new Set());
  const [riktig, setRiktig] = useState(false);
  const [melding, setMelding] = useState("");
  const ferdig = useRef(false);
  const opptatt = useRef(false);
  const aktiv = useRef(true);
  const [venter, setVenter] = useState(false);
  const [ulagret, setUlagret] = useState<string | null>(null);
  const vent = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const s = liste[i];
  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
      clearTimeout(vent.current);
    };
  }, []);

  // Tastene 1–4 velger svar (tallene står på knappene på PC).
  const velg = useRef<(n: number) => void>(() => {});
  useEffect(() => {
    velg.current = (n) => {
      const alt = s?.alternativer[n];
      if (alt) void svar(alt);
    };
  });
  useEffect(() => {
    const tast = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= 9) velg.current(n - 1);
    };
    window.addEventListener("keydown", tast);
    return () => window.removeEventListener("keydown", tast);
  }, []);

  useEffect(() => {
    if (!s) return;
    onFokus({ rom: s.rom, plass: s.plass });
    onStatus(nokkel(s.rom, s.plass), "aktiv");
  }, [s, onFokus, onStatus]);

  async function svar(alt: string, igjen = false) {
    if (opptatt.current || riktig || bom.has(alt) || ferdig.current || (ulagret !== null && !igjen)) return;
    opptatt.current = true;
    setVenter(true);
    setMelding("");
    let rett: boolean;
    try {
      const bekreftet = await onSvar(i + 1, feil[i] + 1, alt);
      if (!aktiv.current) return;
      rett = bekreftet ?? (alt === s.riktig);
      setUlagret(null);
    } catch {
      if (!aktiv.current) return;
      opptatt.current = false;
      setVenter(false);
      setUlagret(alt);
      setMelding("Fikk ikke bekreftet svaret. Sjekk nettet.");
      return;
    }
    setVenter(false);
    if (!rett) {
      opptatt.current = false;
      const ny = feil.map((n, j) => (j === i ? Math.min(n + 1, 50) : n));
      setFeil(ny);
      setBom(new Set(bom).add(alt));
      setMelding("Feil. Prøv igjen.");
      onFeil();
      return;
    }
    setRiktig(true);
    setMelding("Riktig.");
    onStatus(nokkel(s.rom, s.plass), feil[i] ? "feil" : "riktig");
    vent.current = setTimeout(
      () => {
        if (i + 1 < liste.length) {
          opptatt.current = false;
          setI(i + 1);
          setBom(new Set());
          setRiktig(false);
          setMelding("");
        } else if (!ferdig.current) {
          ferdig.current = true;
          onFerdig(feil);
        }
      },
      rask ? 380 : 950
    );
  }

  if (!s) return null;
  return (
    <section aria-labelledby="dor-tittel" className="flex flex-col gap-4">
      <Overlinje id="dor-tittel" tekst={tittel} n={i} av={liste.length} las />
      <div key={i} className="flex flex-col gap-4 rise-rask">
        <p className="font-display text-3xl font-semibold tracking-[-0.02em] leading-tight">{s.tekst}</p>
        <div className="grid gap-2.5">
          {s.alternativer.map((alt, n) => {
            const erBom = bom.has(alt);
            const erRiktig = riktig && alt === s.riktig;
            return (
              <button
                key={alt}
                type="button"
                onClick={() => void svar(alt)}
                disabled={venter || ulagret !== null || erBom || (riktig && !erRiktig)}
                className={`trykk flex w-full items-center gap-3 text-left rounded-xl border px-4 py-3.5 text-[15px] font-semibold leading-snug transition-[border-color,background-color,color,opacity] duration-150 ${
                  erRiktig
                    ? "kant-riktig riktig-sprett border-[#2e9e67] bg-[#14271d] text-[#8bd9b1]"
                    : erBom
                      ? "kant-feil rist border-[#d65252]/70 bg-[#2d1818] text-[#f2a7a3]"
                      : "esc-alt border-natt-linje bg-natt-hevet text-background hover:border-lampe/50 disabled:opacity-40"
                }`}
              >
                <span className="flex-1 min-w-0">{alt}</span>
                <kbd
                  aria-hidden="true"
                  className="hidden pointer-fine:inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-current/25 font-sans text-[11px] font-semibold opacity-60"
                >
                  {n + 1}
                </kbd>
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className={`min-h-6 text-sm ${riktig ? "text-[#8bd9b1]" : "text-[#f2a7a3]"}`}>
          {riktig ? (
            <span className="font-semibold">{s.riktig === s.etterpa ? "Riktig." : `Riktig: ${s.etterpa}`}</span>
          ) : (
            melding
          )}
        </p>
        {ulagret !== null && (
          <button type="button" className={PRIMAR} disabled={venter} onClick={() => void svar(ulagret, true)}>
            {venter ? "Lagrer …" : "Prøv igjen"}
          </button>
        )}
      </div>
    </section>
  );
}

function Apen({ kart, rom, feil, onVidere }: { kart: Kart; rom: number; feil: number; onVidere: () => void }) {
  const neste = rom < 4 ? kart.rom[rom] : null;
  return (
    <section aria-labelledby="apen" className="flex flex-col gap-4">
      <span className="esc-dor inline-flex size-12 items-center justify-center rounded-2xl bg-lampe/15 text-lampe" aria-hidden="true">
        <Check size={24} />
      </span>
      <h2 id="apen" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        <Ord tekst={neste ? "Døra er åpen" : "Utgangen er åpen"} />
      </h2>
      {feil === 0 && (
        <p className="pult-inn text-sm font-semibold text-lampe" style={nr(2)}>
          Alt riktig på første forsøk.
        </p>
      )}
      <div className="pult-inn pt-1" style={nr(3)}>
        <button type="button" onClick={onVidere} autoFocus className={PRIMAR}>
          {neste ? `Inn i ${neste.navn.toLowerCase()}` : "Videre"}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  );
}

function Morket({ onGa }: { onGa: () => void }) {
  return (
    <section aria-labelledby="morket" className="flex flex-col gap-4">
      <h2 id="morket" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        <Ord tekst="Fakkelen brenner ut" />
      </h2>
      <p className="pult-inn text-[17px] text-background/75" style={nr(3)}>
        Gå ut igjen. Hva betyr det som lå på hvert sted?
      </p>
      <div className="pult-inn pt-1" style={nr(4)}>
        <button type="button" onClick={onGa} autoFocus className={PRIMAR}>
          Gå
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Ute

function Ferdig({
  kart,
  r,
  forsteGang,
  bommet,
  tilbake,
  onTid,
  api,
  temaId,
}: {
  kart: Kart;
  r: Resultat;
  forsteGang: boolean;
  bommet: Ting[];
  tilbake: string;
  onTid: () => void;
  api: EscapeApi;
  temaId: string;
}) {
  const nyRekord = r.teller && r.forrigeBeste !== null && r.tidMs < r.forrigeBeste;
  const poeng = r.poeng + r.bonus;

  return (
    <section aria-labelledby="ute" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {r.feilfri && (
          <p className="pult-inn text-sm font-semibold text-lampe" style={nr(0)}>
            Feilfri flukt
          </p>
        )}
        <h2 id="ute" className="font-display text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">
          <Ord tekst="Du kom deg ut!" />
        </h2>
      </div>

      <dl className="pult-inn grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-natt-linje bg-natt-linje" style={nr(3)}>
        <div className="bg-natt-hevet px-4 py-3.5 flex flex-col gap-0.5">
          <dt className="text-xs text-background/55">Riktig på første forsøk</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            <Telling til={r.riktige} /> <span className="text-base font-medium text-background/50">av {r.av}</span>
          </dd>
        </div>
        <div className="bg-natt-hevet px-4 py-3.5 flex flex-col gap-0.5">
          <dt className="text-xs text-background/55">{r.teller ? "Tid" : "Poeng"}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-lampe">
            {r.teller ? formaterTid(r.tidMs) : <Telling til={poeng} foran="+" />}
          </dd>
        </div>
      </dl>

      <div className="pult-inn flex flex-col gap-1.5 text-[15px] text-background/80" style={nr(4)}>
        {nyRekord && <p className="font-semibold text-lampe">Ny rekord! Forrige beste var {formaterTid(r.forrigeBeste!)}.</p>}
        {r.teller && poeng > 0 && <p>+{poeng} poeng.</p>}
        {r.bonus > 0 && <p>Inkludert 15 i bonus for feilfri flukt.</p>}
        {poeng === 0 && <p className="text-background/60">Ingen nye poeng nå – escape room gir poeng én gang per tema per dag.</p>}
        {forsteGang && (
          <p>
            <span className="font-semibold text-lampe">Flukt på tid er låst opp.</span> I morgen kan du gå ruten igjen fra
            startsiden.
          </p>
        )}
      </div>

      {bommet.length > 0 && (
        <div className="pult-inn flex flex-col gap-3" style={nr(5)}>
          <h3 className="text-sm font-semibold">Øv mer på disse</h3>
          <ul className="flex flex-col border-t border-natt-linje">
            {bommet.map((t) => (
              <li key={nokkel(t.rom, t.plass)} className="border-b border-natt-linje py-3 text-sm">
                <span className="font-semibold text-lampe">{t.begrep}</span>
                <span className="text-background/70"> – {t.betydning}</span>
                <span className="block text-xs text-background/45 mt-0.5">
                  {storForbokstav(finnSted(kart, t.rom, t.plass)?.hvor ?? "")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pult-inn flex flex-wrap items-center gap-3" style={nr(6)}>
        <button type="button" onClick={onTid} className={PRIMAR}>
          <Timer size={16} />
          {r.teller ? "Prøv igjen på tid" : "Flukt på tid"}
        </button>
        <Link
          href={tilbake}
          className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-natt-linje px-5 py-3 text-sm font-semibold hover:border-lampe/60 transition-[border-color,scale] active:scale-[0.98]"
        >
          Tilbake til temaet
        </Link>
      </div>

      <Toppliste api={api} temaId={temaId} kart={kart} />
    </section>
  );
}

function Toppliste({ api, temaId, kart }: { api: EscapeApi; temaId: string; kart: Kart }) {
  const [liste, setListe] = useState<Toppplass[] | null>(null);
  useEffect(() => {
    let aktiv = true;
    api
      .toppliste(temaId, kart.id)
      .then((l) => aktiv && setListe(l))
      .catch(() => aktiv && setListe([]));
    return () => {
      aktiv = false;
    };
  }, [api, temaId, kart.id]);
  if (!liste?.length) return null;
  return (
    <div className="flex flex-col gap-3 pt-2">
      <h3 className="text-sm font-semibold inline-flex items-center gap-2">
        <Pokal size={16} className="text-lampe" />
        Raskeste flukt i {kart.bestemt}
      </h3>
      <ol className="flex flex-col border-t border-natt-linje">
        {liste.map((p) => (
          <li
            key={`${p.plass}-${p.navn}`}
            className={`flex items-center gap-3 border-b border-natt-linje py-2.5 text-sm ${p.erMeg ? "text-lampe font-semibold" : ""}`}
          >
            <span className="w-6 tabular-nums text-background/50">{p.plass}.</span>
            <span className="flex-1 min-w-0 truncate">
              {p.navn}
              <Navnemerker merker={p.merker} />
              {p.skole && <span className="text-background/45 font-normal"> · {p.skole}</span>}
            </span>
            <span className="tabular-nums">{formaterTid(p.tidMs)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
