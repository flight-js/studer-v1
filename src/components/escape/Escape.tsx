"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Close, Lock, Pen, Pokal, Timer } from "@/components/icons";
import { Navnemerker } from "@/components/konkurranse/Navnemerke";
import { formaterTid, type Toppplass } from "@/lib/konkurranse";
import { GRAV, storForbokstav, type Kart } from "@/lib/escape/kart";
import {
  malScene,
  nokkel,
  type EscapeApi,
  type Forslag,
  type Palassinfo,
  type Resultat,
  type Scene,
  type Scener,
  type Start,
  type Ting,
} from "@/lib/escape/palass";
import { stokk } from "@/lib/stokk";
import { Plan, type Stedstatus } from "./Plan";

// Escape room: et huskepalass for temaet. Første gang får eleven en kort
// omvisning. Så, rom for rom: eleven legger et begrep på hvert sted og velger
// en scene å se for seg (KI-forslag eller egen tekst), går gjennom rommet én
// gang til, og må huske hva som lå hvor for å åpne døra. Til slutt går eleven
// hele ruten ut i mørket og svarer på hva begrepene betyr.
//
// «Flukt på tid» (etter første flukt): bare dørene og finalen, på tid. Hver
// feil gir 5 sekunder ekstra. Tiden måles av serveren.

type Fase =
  | { t: "intro" }
  | { t: "starter" }
  | { t: "omvisning"; rom: number }
  | { t: "lar"; rom: number; i: number }
  | { t: "gjennomgang"; rom: number }
  | { t: "dor"; rom: number }
  | { t: "apen"; rom: number }
  | { t: "morket" }
  | { t: "finale" }
  | { t: "avslutter" }
  | { t: "ferdig"; r: Resultat; forsteGang: boolean };

type Feilmelding = { tekst: string; igjen?: () => void };

const STRAFF_MS = 5000;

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
  const [fase, setFase] = useState<Fase>({ t: "intro" });
  const [info, setInfo] = useState<Palassinfo | null | undefined>(undefined);
  const [spill, setSpill] = useState<Start | null>(null);
  const [scener, setScener] = useState<Scener>({});
  const [forslag, setForslag] = useState<Record<number, Forslag | "laster">>({});
  const [medTid, setMedTid] = useState(false);
  const [feil, setFeil] = useState<Feilmelding | null>(null);
  // Feil per sted i hver dør (1–4) og i finalen (5), til oppsummeringen.
  const [dorfeil, setDorfeil] = useState<Record<number, number[]>>({});
  const [straffer, setStraffer] = useState(0);
  const [startet, setStartet] = useState(0);
  // Rommene det er hentet forslag til i denne runden.
  const hentet = useRef(new Set<number>());
  // Stedet fakkelen står ved under dørene og finalen.
  const [fokus, setFokus] = useState<{ rom: number; plass: number } | null>(null);
  const [svarstatus, setSvarstatus] = useState<Record<string, Stedstatus>>({});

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

  // Forslag til scenene i et rom: én gang per rom og runde. Serveren lagrer dem,
  // så et rom eleven har vært i før, koster ingen ny KI.
  const hentForslag = useCallback(
    (r: number) => {
      if (!spill || r < 1 || r > 4 || hentet.current.has(r)) return;
      hentet.current.add(r);
      setForslag((f) => ({ ...f, [r]: "laster" }));
      api
        .forslag(spill.palass, r)
        .then((svar) => setForslag((f) => ({ ...f, [r]: svar })))
        .catch(() => setForslag((f) => ({ ...f, [r]: { forslag: {}, feil: "nett" } })));
    },
    [api, spill]
  );

  // Forslagene til rommet eleven er i, og til det neste, så de er klare.
  const larerRom = fase.t === "lar" || fase.t === "omvisning" ? fase.rom : null;
  useEffect(() => {
    if (larerRom === null || medTid) return;
    hentForslag(larerRom);
    hentForslag(larerRom + 1);
  }, [larerRom, medTid, hentForslag]);

  const settStatus = useCallback((k: string, st: Stedstatus) => setSvarstatus((m) => ({ ...m, [k]: st })), []);
  const straff = useCallback(() => setStraffer((n) => n + 1), []);

  async function start(tid: boolean) {
    setFeil(null);
    setFase({ t: "starter" });
    try {
      const s = await api.start(temaId, kart.id, tid);
      hentet.current = new Set();
      setSpill(s);
      setScener(s.scener);
      setForslag({});
      setFokus(null);
      setDorfeil({});
      setStraffer(0);
      setSvarstatus({});
      setMedTid(tid);
      setStartet(performance.now());
      setFase(tid ? { t: "dor", rom: 1 } : s.ny ? { t: "omvisning", rom: 1 } : { t: "lar", rom: 1, i: 0 });
    } catch (e) {
      setFase({ t: "intro" });
      const melding = e instanceof Error ? e.message : "";
      setFeil({
        tekst: melding.includes("for lite innhold")
          ? "Temaet har for få begreper til et huskepalass. Det trengs minst åtte."
          : melding.includes("For mange")
            ? "Du har startet mange runder den siste timen. Vent litt og prøv igjen."
            : "Fikk ikke åpnet graven. Sjekk nettet og prøv igjen.",
      });
    }
  }

  async function lagreDor(r: number, f: number[]) {
    if (!spill) return;
    setDorfeil((d) => ({ ...d, [r]: f }));
    try {
      await api.svarDor(spill.runde, r, f);
    } catch {
      setFeil({ tekst: "Fikk ikke lagret døra. Sjekk nettet.", igjen: () => (setFeil(null), void lagreDor(r, f)) });
      return;
    }
    setFeil(null);
    if (r === 5) return avslutt();
    if (medTid) setFase(r < 4 ? { t: "dor", rom: r + 1 } : { t: "finale" });
    else setFase({ t: "apen", rom: r });
  }

  async function avslutt() {
    if (!spill) return;
    setFase({ t: "avslutter" });
    try {
      const r = await api.avslutt(spill.runde);
      const forsteGang = !spill.fullfort;
      setInfo((i) => (i ? { ...i, fullfort: true } : { id: spill.palass, fullfort: true, antall: spill.plassering.length }));
      setFase({ t: "ferdig", r, forsteGang });
    } catch {
      setFase({ t: "finale" });
      setFeil({ tekst: "Fikk ikke lagret runden. Sjekk nettet.", igjen: () => (setFeil(null), void avslutt()) });
    }
  }

  function velgScene(t: Ting, scene: Scene) {
    const k = nokkel(t.rom, t.plass);
    if (scener[k]?.tekst === scene.tekst) return;
    setScener((s) => ({ ...s, [k]: scene }));
    if (spill) api.velgScene(spill.palass, t.rom, t.plass, scene).catch(() => setFeil({ tekst: "Fikk ikke lagret scenen. Den gjelder bare denne gangen." }));
  }

  // ---------------------------------------------------------------- Visningen

  let planRom: number | null = null;
  let lampe: React.ComponentProps<typeof Plan>["lampe"] = null;
  let etikett: string | null = null;
  let status: Record<string, Stedstatus> = {};
  let morke = false;
  const stedNavn = (r: number, p: number) => kart.rom[r - 1]?.steder.find((s) => s.plass === p)?.navn ?? "";

  if (fase.t === "omvisning") {
    planRom = fase.rom;
    lampe = { dor: fase.rom };
  } else if (fase.t === "lar") {
    const t = rom[fase.rom - 1][fase.i];
    planRom = fase.rom;
    lampe = t ? { rom: t.rom, plass: t.plass } : null;
    etikett = t ? stedNavn(t.rom, t.plass) : null;
    status = Object.fromEntries(
      rom[fase.rom - 1].map((u, j) => [nokkel(u.rom, u.plass), j === fase.i ? "aktiv" : j < fase.i ? "klar" : "venter"])
    );
  } else if (fase.t === "gjennomgang") {
    planRom = fase.rom;
    lampe = { dor: fase.rom };
    status = Object.fromEntries(rom[fase.rom - 1].map((u) => [nokkel(u.rom, u.plass), "klar"]));
  } else if (fase.t === "dor" || fase.t === "finale") {
    planRom = fokus?.rom ?? (fase.t === "dor" ? fase.rom : 1);
    lampe = fokus;
    etikett = fokus ? stedNavn(fokus.rom, fokus.plass) : null;
    status = svarstatus;
    morke = fase.t === "finale";
  } else if (fase.t === "apen") {
    planRom = fase.rom < 4 ? fase.rom + 1 : 4;
    lampe = fase.rom < 4 ? { dor: fase.rom + 1 } : { dor: 4 };
  } else if (fase.t === "morket") {
    planRom = null;
    lampe = { dor: 4 };
    morke = true;
  } else if (fase.t === "ferdig") {
    lampe = "ut";
  }

  const iSpillet = fase.t !== "intro" && fase.t !== "starter" && fase.t !== "ferdig";
  const romNavn = planRom ? kart.rom[planRom - 1].navn : kart.navn;
  const beskrivelse = planRom
    ? `Plan over ${romNavn.toLowerCase()} i ${kart.navn.toLowerCase()}${etikett ? `. Fakkelen står ved ${etikett}.` : "."}`
    : `Plan over ${kart.navn.toLowerCase()} med fire rom: ${kart.rom.map((r) => r.navn.toLowerCase()).join(", ")}.`;

  return (
    <div className="fs-natt flex-1 flex flex-col bg-natt text-background">
      <header className="sticky top-0 z-40 bg-natt/90 backdrop-blur-md border-b border-natt-linje">
        <div className="max-w-6xl mx-auto flex items-center gap-4 px-5 sm:px-8 h-16">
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
          {iSpillet && medTid ? (
            <Klokke startet={startet} straffer={straffer} />
          ) : iSpillet ? (
            <Romteller fase={fase} />
          ) : null}
        </div>
      </header>

      {fase.t === "intro" || fase.t === "starter" ? (
        <Intro
          kart={kart}
          info={info}
          starter={fase.t === "starter"}
          feil={feil}
          onStart={start}
          api={api}
          temaId={temaId}
        />
      ) : (
        <main id="innhold" className="flex-1 w-full max-w-6xl mx-auto px-0 sm:px-8 sm:pt-6 pb-20 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10 lg:items-start">
          <div className="lg:sticky lg:top-24 sm:rounded-2xl overflow-hidden sm:border border-natt-linje bg-natt">
            <Plan
              kart={kart}
              rom={planRom}
              steder={steder}
              status={status}
              lampe={lampe}
              etikett={etikett}
              morke={morke}
              beskrivelse={beskrivelse}
            />
          </div>

          <div className="px-5 sm:px-0 pt-6 lg:pt-0 max-w-xl w-full mx-auto lg:mx-0">
            {feil && (
              <div role="alert" className="mb-5 rounded-xl border border-[#d65252]/50 bg-[#2d1818] px-4 py-3 text-sm text-[#f2a7a3] flex items-center justify-between gap-3">
                <span>{feil.tekst}</span>
                {feil.igjen && (
                  <button type="button" onClick={feil.igjen} className="shrink-0 font-semibold underline underline-offset-4">
                    Prøv igjen
                  </button>
                )}
              </div>
            )}

            {fase.t === "omvisning" && (
              <Omvisning
                kart={kart}
                rom={fase.rom}
                antall={rom[fase.rom - 1].length}
                onNeste={() => setFase(fase.rom < 4 ? { t: "omvisning", rom: fase.rom + 1 } : { t: "lar", rom: 1, i: 0 })}
                onHopp={() => setFase({ t: "lar", rom: 1, i: 0 })}
              />
            )}

            {fase.t === "lar" && rom[fase.rom - 1][fase.i] && (
              <Lar
                key={`${fase.rom}-${fase.i}`}
                kart={kart}
                ting={rom[fase.rom - 1][fase.i]}
                nr={fase.i + 1}
                av={rom[fase.rom - 1].length}
                valgt={scener[nokkel(fase.rom, rom[fase.rom - 1][fase.i].plass)] ?? null}
                forslag={forslag[fase.rom]}
                onVelg={(scene) => velgScene(rom[fase.rom - 1][fase.i], scene)}
                onNeste={() =>
                  setFase(fase.i + 1 < rom[fase.rom - 1].length ? { t: "lar", rom: fase.rom, i: fase.i + 1 } : { t: "gjennomgang", rom: fase.rom })
                }
              />
            )}

            {fase.t === "gjennomgang" && (
              <Gjennomgang
                kart={kart}
                rom={fase.rom}
                ting={rom[fase.rom - 1]}
                scener={scener}
                onTilbake={() => setFase({ t: "lar", rom: fase.rom, i: 0 })}
                onDor={() => setFase({ t: "dor", rom: fase.rom })}
              />
            )}

            {fase.t === "dor" && (
              <Sporsmalsrekke
                key={`dor-${fase.rom}`}
                tittel={
                  fase.rom < 4 ? `Døra til ${kart.rom[fase.rom].navn.toLowerCase()} er låst` : "Døra ut av skattkammeret er låst"
                }
                ingress="Hva lå på hvert sted? Se scenen for deg før du velger."
                sporsmal={dorsporsmal(kart, rom[fase.rom - 1])}
                rask={medTid}
                onFokus={setFokus}
                onStatus={settStatus}
                onFeil={straff}
                onFerdig={(f) => lagreDor(fase.rom, f)}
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
                antall={steder.length}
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
                tittel="Finn veien ut i mørket"
                ingress="Hva betyr det som lå på hvert sted?"
                sporsmal={finalesporsmal(kart, rom.flat())}
                rask={medTid}
                onFokus={setFokus}
                onStatus={settStatus}
                onFeil={straff}
                onFerdig={(f) => lagreDor(5, f)}
              />
            )}

            {fase.t === "avslutter" && <p className="text-background/70 py-10">Låser opp utgangen …</p>}

            {fase.t === "ferdig" && spill && (
              <Ferdig
                kart={kart}
                r={fase.r}
                forsteGang={fase.forsteGang}
                ting={rom.flat()}
                scener={scener}
                dorfeil={dorfeil}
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

// ---------------------------------------------------------------- Toppen

function Romteller({ fase }: { fase: Fase }) {
  // Når døra er åpen, viser planen allerede neste rom – telleren følger planen.
  const r = "rom" in fase ? (fase.t === "apen" ? Math.min(fase.rom + 1, 4) : fase.rom) : null;
  const tekst = fase.t === "finale" || fase.t === "morket" ? "Utgangen" : r ? `Rom ${r} av 4` : "";
  return <span className="text-sm font-semibold text-background/60 tabular-nums whitespace-nowrap">{tekst}</span>;
}

function Klokke({ startet, straffer }: { startet: number; straffer: number }) {
  const [na, setNa] = useState(() => performance.now());
  useEffect(() => {
    const id = setInterval(() => setNa(performance.now()), 100);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-lampe tabular-nums whitespace-nowrap">
      <Timer size={16} />
      {formaterTid(na - startet + straffer * STRAFF_MS)}
    </span>
  );
}

// ---------------------------------------------------------------- Introen

function Intro({
  kart,
  info,
  starter,
  feil,
  onStart,
  api,
  temaId,
}: {
  kart: Kart;
  info: Palassinfo | null | undefined;
  starter: boolean;
  feil: Feilmelding | null;
  onStart: (medTid: boolean) => void;
  api: EscapeApi;
  temaId: string;
}) {
  const laster = info === undefined;
  return (
    <main id="innhold" className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-14 pb-24 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-10 lg:gap-14 items-start">
      <div className="flex flex-col gap-6 rise order-2 lg:order-1">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-background/60">Escape room</p>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-[-0.025em] leading-[1.02]">{kart.navn}</h1>
          <p className="text-lg text-background/75 leading-relaxed max-w-[46ch]">{kart.ingress}</p>
        </div>

        <ol className="flex flex-col gap-4 border-t border-natt-linje pt-6">
          {[
            ["Legg begrepene", "Hvert begrep i temaet får et fast sted i ett av de fire rommene."],
            ["Se det for deg", "Velg en rar, levende scene på hvert sted – eller skriv din egen."],
            ["Kom deg ut", "Dørene åpnes bare når du husker hva som lå hvor. Til slutt går du ruten ut i mørket."],
          ].map(([tittel, tekst], i) => (
            <li key={tittel} className="flex gap-4">
              <span className="font-display italic text-lampe text-xl leading-none w-5 shrink-0 pt-0.5">{i + 1}</span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{tittel}</span>
                <span className="text-sm text-background/65">{tekst}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="text-sm text-background/55">
          Huskepalass, eller loci-metoden, er en husketeknikk fra antikken: du knytter det du skal huske til steder du går
          gjennom i tankene.
        </p>

        {feil && (
          <p role="alert" className="rounded-xl border border-[#d65252]/50 bg-[#2d1818] px-4 py-3 text-sm text-[#f2a7a3]">
            {feil.tekst}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={laster || starter}
            onClick={() => onStart(false)}
            className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-3.5 text-[15px] font-semibold hover:bg-merke-dark disabled:opacity-60"
          >
            {starter ? "Åpner graven …" : info ? `Gå inn i ${kart.bestemt} igjen` : `Gå inn i ${kart.bestemt}`}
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
        {info && !info.fullfort && (
          <p className="text-sm text-background/55">
            Palasset ditt har {info.antall} steder. Når du har kommet deg ut én gang, kan du løpe på tid.
          </p>
        )}
        {info?.fullfort && <Toppliste api={api} temaId={temaId} kart={kart} />}
      </div>

      <div className="order-1 lg:order-2 rise rounded-2xl overflow-hidden border border-natt-linje" style={{ animationDelay: "80ms" }}>
        <Plan kart={kart} rom={null} steder={kart.rom.flatMap((r) => r.steder.map((s) => ({ rom: r.nr, plass: s.plass })))} beskrivelse={`Plan over ${kart.navn.toLowerCase()} med fire rom.`} />
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- Omvisningen

function Omvisning({
  kart,
  rom,
  antall,
  onNeste,
  onHopp,
}: {
  kart: Kart;
  rom: number;
  antall: number;
  onNeste: () => void;
  onHopp: () => void;
}) {
  const r = kart.rom[rom - 1];
  return (
    <section key={rom} aria-labelledby="omvisning" className="flex flex-col gap-4 rise-rask">
      <p className="text-sm text-background/60">Omvisning · rom {rom} av 4</p>
      <h2 id="omvisning" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        {r.navn}
      </h2>
      <p className="text-[17px] leading-relaxed text-background/80">{r.fakta}</p>
      <p className="text-sm text-background/55">Her legger du {antall} begreper.</p>
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button
          type="button"
          onClick={onNeste}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
        >
          {rom < 4 ? `Videre til ${kart.rom[rom].navn.toLowerCase()}` : "Start i forkammeret"}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
        {rom < 4 && (
          <button type="button" onClick={onHopp} className="text-sm font-semibold text-background/60 hover:text-background">
            Hopp over omvisningen
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Legg et begrep og velg scene

function Lar({
  kart,
  ting,
  nr,
  av,
  valgt,
  forslag,
  onVelg,
  onNeste,
}: {
  kart: Kart;
  ting: Ting;
  nr: number;
  av: number;
  valgt: Scene | null;
  forslag: Forslag | "laster" | undefined;
  onVelg: (s: Scene) => void;
  onNeste: () => void;
}) {
  const rom = kart.rom[ting.rom - 1];
  const sted = rom.steder.find((s) => s.plass === ting.plass)!;
  const laster = forslag === "laster" || (forslag === undefined && !valgt);
  const svar = forslag && forslag !== "laster" ? forslag : null;
  const kiForslag = svar?.forslag[String(ting.plass)] ?? [];
  // Uten KI-forslag (grense, nett eller feil) får eleven en enkel scene å starte med.
  const alternativer = laster ? [] : kiForslag.length ? kiForslag : svar ? [malScene(ting, sted.hvor)] : [];
  const [skriver, setSkriver] = useState(valgt?.kilde === "egen");
  const [egen, setEgen] = useState(valgt?.kilde === "egen" ? valgt.tekst : "");
  const egenRen = egen.replace(/\s+/g, " ").trim();

  // En lagret scene som ikke er blant forslagene, vises øverst.
  const visteValg = valgt && valgt.kilde !== "egen" && !alternativer.includes(valgt.tekst) ? [valgt.tekst, ...alternativer] : alternativer;
  const kanGaVidere = !!valgt || (skriver && egenRen.length >= 3);

  function videre() {
    if (skriver && egenRen.length >= 3) onVelg({ tekst: egenRen, kilde: "egen" });
    onNeste();
  }

  return (
    <section aria-labelledby="sted-navn" className="flex flex-col gap-5 rise-rask">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-background/60">
          {rom.navn} · sted {nr} av {av}
        </p>
        <h2 id="sted-navn" className="font-display text-4xl font-semibold tracking-[-0.02em] first-letter:uppercase">
          {sted.navn}
        </h2>
      </div>

      <div className="rounded-2xl border border-lampe/25 bg-lampe/[0.06] px-5 py-4 flex flex-col gap-1">
        <span className="text-xs font-medium text-lampe/80">{ting.type === "formel" ? "Formelen du legger her" : "Begrepet du legger her"}</span>
        <span className="text-2xl font-semibold text-lampe hyphens-auto" lang="nb">
          {ting.begrep}
        </span>
        <span className="text-[15px] text-background/80">{ting.betydning}</span>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Velg en scene og se den for deg {sted.hvor}</h3>
        {laster ? (
          <div className="flex flex-col gap-2.5" aria-busy="true">
            <p className="text-sm text-background/55">Lager forslag til scener …</p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[68px] rounded-xl bg-natt-hevet border border-natt-linje esc-skimmer" />
            ))}
          </div>
        ) : (
          <div role="radiogroup" aria-label="Scener" className="flex flex-col gap-2.5">
            {svar && !kiForslag.length && (
              <p className="text-sm text-background/55">
                {svar.grense
                  ? "Du har brukt opp KI-forslagene for i dag. Her er en enkel scene – eller skriv din egen."
                  : "Fikk ikke laget forslag nå. Her er en enkel scene – eller skriv din egen."}
              </p>
            )}
            {visteValg.map((tekst) => {
              const er = !skriver && valgt?.tekst === tekst;
              return (
                <button
                  key={tekst}
                  type="button"
                  role="radio"
                  aria-checked={er}
                  onClick={() => {
                    setSkriver(false);
                    onVelg({ tekst, kilde: "ki" });
                  }}
                  className={`group flex items-start gap-3 text-left rounded-xl border px-4 py-3.5 transition-[border-color,background-color] duration-150 ${
                    er ? "border-lampe bg-lampe/[0.09]" : "border-natt-linje bg-natt-hevet hover:border-lampe/45"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1 size-4 shrink-0 rounded-full border-[1.5px] flex items-center justify-center ${er ? "border-lampe bg-lampe" : "border-background/35"}`}
                  >
                    {er && <Check size={10} className="text-natt" />}
                  </span>
                  <span className="font-display italic text-[17px] leading-snug text-background/90">{tekst}</span>
                </button>
              );
            })}
            {skriver ? (
              <div className="flex flex-col gap-2 rounded-xl border border-lampe bg-lampe/[0.06] p-3">
                <label htmlFor="egen-scene" className="text-sm font-semibold">
                  Din egen scene
                </label>
                <textarea
                  id="egen-scene"
                  value={egen}
                  onChange={(e) => setEgen(e.target.value.slice(0, 160))}
                  maxLength={160}
                  rows={3}
                  autoFocus
                  placeholder={`Hva skjer ${sted.hvor}? Jo rarere, jo bedre.`}
                  className="w-full resize-none rounded-lg bg-natt border border-natt-linje px-3 py-2 font-display italic text-[17px] leading-snug text-background placeholder:text-background/35 placeholder:not-italic placeholder:font-body placeholder:text-sm"
                />
                <span className="self-end text-xs tabular-nums text-background/45">{egen.length} / 160</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSkriver(true)}
                className="inline-flex items-center gap-2 self-start rounded-lg px-1 py-1 text-sm font-semibold text-lampe hover:text-merke"
              >
                <Pen size={15} />
                Skriv din egen
              </button>
            )}
          </div>
        )}
      </div>

      <div className="pt-1">
        <button
          type="button"
          disabled={!kanGaVidere}
          onClick={videre}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {nr < av ? "Neste sted" : "Gå gjennom rommet"}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Gå gjennom rommet

function Gjennomgang({
  kart,
  rom,
  ting,
  scener,
  onTilbake,
  onDor,
}: {
  kart: Kart;
  rom: number;
  ting: Ting[];
  scener: Scener;
  onTilbake: () => void;
  onDor: () => void;
}) {
  return (
    <section aria-labelledby="gjennomgang" className="flex flex-col gap-5 rise-rask">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-background/60">{kart.rom[rom - 1].navn}</p>
        <h2 id="gjennomgang" className="font-display text-4xl font-semibold tracking-[-0.02em]">
          Gå gjennom rommet én gang til
        </h2>
        <p className="text-background/70">Neste dør er låst. Følg ruten og se hver scene for deg.</p>
      </div>
      <ol className="flex flex-col border-t border-natt-linje">
        {ting.map((t) => {
          const sted = kart.rom[rom - 1].steder.find((s) => s.plass === t.plass)!;
          return (
            <li key={t.plass} className="flex gap-3.5 border-b border-natt-linje py-3.5">
              <span className="mt-0.5 size-6 shrink-0 rounded-full border border-lampe text-lampe text-xs font-bold flex items-center justify-center">
                {t.plass}
              </span>
              <span className="flex flex-col gap-1 min-w-0">
                <span className="text-sm">
                  <span className="text-background/60">{storForbokstav(sted.hvor)}:</span>{" "}
                  <span className="font-semibold text-lampe">{t.begrep}</span>
                </span>
                {scener[nokkel(t.rom, t.plass)] && (
                  <span className="font-display italic text-[15px] leading-snug text-background/75">
                    {scener[nokkel(t.rom, t.plass)].tekst}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onDor}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
        >
          <Lock size={16} />
          Til døra
        </button>
        <button type="button" onClick={onTilbake} className="text-sm font-semibold text-background/60 hover:text-background">
          Bytt scener
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Dørene og finalen

type Sporsmal = {
  rom: number;
  plass: number;
  overskrift: string;
  tekst: string;
  alternativer: string[];
  riktig: string;
  etterpa: string;
};

function dorsporsmal(kart: Kart, ting: Ting[]): Sporsmal[] {
  // Samme rekkefølge på alternativene gjennom hele døra, så eleven finner dem igjen.
  const alternativer = stokk([...new Set(ting.map((t) => t.begrep))]);
  return ting.map((t, i) => {
    const sted = kart.rom[t.rom - 1].steder.find((s) => s.plass === t.plass)!;
    return {
      rom: t.rom,
      plass: t.plass,
      overskrift: `Sted ${i + 1} av ${ting.length}`,
      tekst: `Hva lå ${sted.hvor}?`,
      alternativer,
      riktig: t.begrep,
      etterpa: t.betydning,
    };
  });
}

// Fire betydninger å velge mellom: den riktige og tre andre fra palasset,
// helst av samme slag (formler med formler).
function finalesporsmal(kart: Kart, ting: Ting[]): Sporsmal[] {
  return ting.map((t, i) => {
    const sted = kart.rom[t.rom - 1].steder.find((s) => s.plass === t.plass)!;
    const andre = (lik: boolean) =>
      stokk(ting.filter((u) => u !== t && (u.type === t.type) === lik && u.betydning !== t.betydning).map((u) => u.betydning));
    const lure = [...new Set([...andre(true), ...andre(false)])].slice(0, 3);
    return {
      rom: t.rom,
      plass: t.plass,
      overskrift: `${kart.rom[t.rom - 1].navn} · ${i + 1} av ${ting.length}`,
      tekst: `Hva betyr det som lå ${sted.hvor}?`,
      alternativer: stokk([t.betydning, ...lure]),
      riktig: t.betydning,
      etterpa: t.begrep,
    };
  });
}

function Sporsmalsrekke({
  tittel,
  ingress,
  sporsmal,
  rask,
  onFokus,
  onStatus,
  onFeil,
  onFerdig,
}: {
  tittel: string;
  ingress: string;
  sporsmal: Sporsmal[];
  rask: boolean;
  onFokus: (f: { rom: number; plass: number }) => void;
  onStatus: (nokkel: string, s: Stedstatus) => void;
  onFeil: () => void;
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
  const vent = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const s = liste[i];
  useEffect(() => () => clearTimeout(vent.current), []);

  useEffect(() => {
    if (!s) return;
    onFokus({ rom: s.rom, plass: s.plass });
    onStatus(nokkel(s.rom, s.plass), "aktiv");
  }, [s, onFokus, onStatus]);

  function svar(alt: string) {
    if (riktig || bom.has(alt) || ferdig.current) return;
    if (alt !== s.riktig) {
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
    <section aria-labelledby="dor-tittel" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="dor-tittel" className="text-sm font-semibold text-lampe inline-flex items-center gap-2">
          <Lock size={15} />
          {tittel}
        </h2>
        <p className="text-sm text-background/60">{ingress}</p>
      </div>
      <div key={i} className="flex flex-col gap-4 rise-rask">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-background/55">{s.overskrift}</p>
          <p className="font-display text-3xl font-semibold tracking-[-0.02em] leading-tight">{s.tekst}</p>
        </div>
        <div className="grid gap-2.5">
          {s.alternativer.map((alt) => {
            const erBom = bom.has(alt);
            const erRiktig = riktig && alt === s.riktig;
            return (
              <button
                key={alt}
                type="button"
                onClick={() => svar(alt)}
                disabled={erBom || (riktig && !erRiktig)}
                className={`trykk text-left rounded-xl border px-4 py-3.5 text-[15px] font-semibold leading-snug transition-[border-color,background-color,color,opacity] duration-150 ${
                  erRiktig
                    ? "kant-riktig riktig-sprett border-[#2e9e67] bg-[#14271d] text-[#8bd9b1]"
                    : erBom
                      ? "kant-feil rist border-[#d65252]/70 bg-[#2d1818] text-[#f2a7a3]"
                      : "esc-alt border-natt-linje bg-natt-hevet text-background hover:border-lampe/50 disabled:opacity-40"
                }`}
              >
                {alt}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className={`min-h-6 text-sm ${riktig ? "text-[#8bd9b1]" : "text-[#f2a7a3]"}`}>
          {riktig ? (
            <>
              <span className="font-semibold">{s.riktig === s.etterpa ? "Riktig." : `Riktig: ${s.etterpa}`}</span>
            </>
          ) : (
            melding
          )}
        </p>
      </div>
    </section>
  );
}

function Apen({ kart, rom, feil, onVidere }: { kart: Kart; rom: number; feil: number; onVidere: () => void }) {
  return (
    <section aria-labelledby="apen" className="flex flex-col gap-4 rise-rask">
      <span className="esc-dor inline-flex size-12 items-center justify-center rounded-2xl bg-lampe/15 text-lampe" aria-hidden="true">
        <Check size={24} />
      </span>
      <h2 id="apen" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        Døra er åpen
      </h2>
      <p className="text-background/75">
        {feil === 0 ? "Alt riktig på første forsøk." : `${feil === 1 ? "Én feil" : `${feil} feil`} underveis – men du husket det til slutt.`}{" "}
        {rom < 4 ? `Neste rom er ${kart.rom[rom].navn.toLowerCase()}.` : "Men fakkelen holder på å brenne ut."}
      </p>
      <div className="pt-1">
        <button
          type="button"
          onClick={onVidere}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
        >
          {rom < 4 ? `Gå inn i ${kart.rom[rom].navn.toLowerCase()}` : "Finn veien ut"}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </section>
  );
}

function Morket({ antall, onGa }: { antall: number; onGa: () => void }) {
  return (
    <section aria-labelledby="morket" className="flex flex-col gap-4 rise-rask">
      <h2 id="morket" className="font-display text-4xl font-semibold tracking-[-0.02em]">
        Finn veien ut i mørket
      </h2>
      <p className="text-[17px] leading-relaxed text-background/80">
        Fakkelen har nesten brent ut. Gå hele ruten tilbake til utgangen, alle {antall} stedene. På hvert sted: hva betyr
        det som lå der?
      </p>
      <div className="pt-1">
        <button
          type="button"
          onClick={onGa}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
        >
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
  ting,
  scener,
  dorfeil,
  tilbake,
  onTid,
  api,
  temaId,
}: {
  kart: Kart;
  r: Resultat;
  forsteGang: boolean;
  ting: Ting[];
  scener: Scener;
  dorfeil: Record<number, number[]>;
  tilbake: string;
  onTid: () => void;
  api: EscapeApi;
  temaId: string;
}) {
  // Stedene eleven bommet på, i en dør eller i finalen.
  const bommet = ting.filter((t) => {
    const iRom = ting.filter((u) => u.rom === t.rom).indexOf(t);
    return (dorfeil[t.rom]?.[iRom] ?? 0) > 0 || (dorfeil[5]?.[ting.indexOf(t)] ?? 0) > 0;
  });
  const nyRekord = r.teller && (r.forrigeBeste === null || r.tidMs < r.forrigeBeste);

  return (
    <section aria-labelledby="ute" className="flex flex-col gap-6 rise">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-lampe">{r.feilfri ? "Feilfri flukt" : "Du er ute"}</p>
        <h2 id="ute" className="font-display text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">
          Du kom deg ut!
        </h2>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-natt-linje bg-natt-linje">
        <div className="bg-natt-hevet px-4 py-3.5 flex flex-col gap-0.5">
          <dt className="text-xs text-background/55">Riktig på første forsøk</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            {r.riktige} <span className="text-base font-medium text-background/50">av {r.av}</span>
          </dd>
        </div>
        <div className="bg-natt-hevet px-4 py-3.5 flex flex-col gap-0.5">
          <dt className="text-xs text-background/55">{r.teller ? "Tid" : "Poeng"}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-lampe">
            {r.teller ? formaterTid(r.tidMs) : `+${r.poeng + r.bonus}`}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 text-[15px] text-background/80">
        {r.teller && nyRekord && r.forrigeBeste !== null && <p>Ny rekord! Forrige beste var {formaterTid(r.forrigeBeste)}.</p>}
        {r.teller && r.poeng + r.bonus > 0 && <p>+{r.poeng + r.bonus} poeng.</p>}
        {r.bonus > 0 && <p>15 av poengene er bonus for feilfri flukt.</p>}
        {r.poeng + r.bonus === 0 && (
          <p className="text-background/60">
            Ingen nye poeng denne gangen: du får poeng for escape room én gang per tema per dag, og innenfor dagens tak.
          </p>
        )}
        {forsteGang && (
          <p>
            <span className="font-semibold text-lampe">Flukt på tid er låst opp.</span> Kom deg ut så raskt du kan – hver feil
            gir 5 sekunder ekstra. I morgen dukker {kart.bestemt} opp under «I dag» på startsiden, så du kan gå ruten igjen.
          </p>
        )}
      </div>

      {bommet.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Øv litt mer på disse</h3>
          <ul className="flex flex-col border-t border-natt-linje">
            {bommet.map((t) => {
              const sted = kart.rom[t.rom - 1].steder.find((s) => s.plass === t.plass)!;
              return (
                <li key={nokkel(t.rom, t.plass)} className="border-b border-natt-linje py-3 flex flex-col gap-0.5">
                  <span className="text-sm">
                    <span className="text-background/60">{storForbokstav(sted.hvor)}:</span>{" "}
                    <span className="font-semibold text-lampe">{t.begrep}</span>
                    <span className="text-background/70"> – {t.betydning}</span>
                  </span>
                  {scener[nokkel(t.rom, t.plass)] && (
                    <span className="font-display italic text-[15px] text-background/65">{scener[nokkel(t.rom, t.plass)].tekst}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onTid}
          className="group trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
        >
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
