"use client";

import stil from "./Bildeplan.module.css";
import { Bildeplan } from "./Bildeplan";
import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BREDDE, HOYDE, type Kart, type Rom } from "@/lib/escape/kart";

// Planen over kartet, tegnet som en arkeologs plan: tynne gule vegger på natt.
//
// - Kameraet glir fra rom til rom (zoom på hele planen, CSS-overgang), og
//   fakkelen eleven bærer lyser opp stedet eleven står ved.
// - Rommene bak låste dører ligger i mørke. Når en dør låses opp, svinger den
//   opp (GSAP), lyset slår inn, og rommet bak tennes.
// - «oversikt» (introen): rommene og stedene kommer fram ett for ett.
// - «fri» (ute): fakkelen er borte, dagslyset slår inn fra trappa, og ruten
//   tegnes i gull.
//
// Markørene og fakkelen tegnes utenfor den zoomede gruppen, så de har samme
// størrelse uansett zoom. Med redusert bevegelse står alt rett i sluttstillingen.

export type Stedstatus = "venter" | "klar" | "aktiv" | "riktig" | "feil";
export type Planmodus = "oversikt" | "spill" | "fri";
type Punkt = { x: number; y: number };
type Zoom = { s: number; tx: number; ty: number };

const KANT = 14;
// Planen tegnes litt til høyre for null (x 30–352). Tegneflaten starter ved X0,
// så det er like mye luft på begge sider og romnavnene får plass.
const X0 = 12;

function zoomTil(rom: Rom | null): Zoom {
  if (!rom) return { s: 1, tx: 0, ty: 0 };
  const x = rom.omrade.x - KANT;
  const y = rom.omrade.y - KANT;
  const b = rom.omrade.b + 2 * KANT;
  const h = rom.omrade.h + 2 * KANT;
  const s = Math.min(BREDDE / b, HOYDE / h, 3);
  return { s, tx: X0 + (BREDDE - b * s) / 2 - x * s, ty: (HOYDE - h * s) / 2 - y * s };
}

const pa = (z: Zoom, p: Punkt): Punkt => ({ x: p.x * z.s + z.tx, y: p.y * z.s + z.ty });

const roligBevegelse = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Veggene i et rom som én sti, med åpninger der dørene og gangene går inn.
type Apning = { side: "topp" | "bunn" | "venstre" | "hoyre"; fra: number; til: number };
function vegger({ x, y, b, h }: Rom["omrade"], apninger: Apning[]) {
  const side = (navn: Apning["side"], a: number, bb: number, linje: (v: number) => Punkt) => {
    const hull = apninger.filter((o) => o.side === navn).sort((p, q) => p.fra - q.fra);
    const deler: string[] = [];
    let start = a;
    for (const o of [...hull, { fra: bb, til: bb }]) {
      if (o.fra > start) {
        const p = linje(start);
        const q = linje(o.fra);
        deler.push(`M${p.x} ${p.y}L${q.x} ${q.y}`);
      }
      start = Math.max(start, o.til);
    }
    return deler.join("");
  };
  return [
    side("topp", x, x + b, (v) => ({ x: v, y })),
    side("bunn", x, x + b, (v) => ({ x: v, y: y + h })),
    side("venstre", y, y + h, (v) => ({ x, y: v })),
    side("hoyre", y, y + h, (v) => ({ x: x + b, y: v })),
  ].join("");
}

// Åpningene i Faraoens grav (se kart.ts for rommene).
const GRAV_APNINGER: Record<number, Apning[]> = {
  1: [
    { side: "topp", fra: 57, til: 73 },
    { side: "bunn", fra: 52, til: 64 },
    { side: "hoyre", fra: 86, til: 106 },
  ],
  2: [{ side: "topp", fra: 52, til: 64 }],
  3: [
    { side: "venstre", fra: 86, til: 106 },
    { side: "hoyre", fra: 94, til: 114 },
  ],
  4: [{ side: "venstre", fra: 94, til: 114 }],
};

// Dørene som låses opp: inn til rom 2, 3 og 4, og (5) steinen øverst i trappa.
// Dør nr åpnes når rom nr − 1 er klart. a–b er døra, hengsel er hvor den
// dreier (i prosent av linja), og vinkel hvor langt den svinger opp.
const GRAV_DORER = [
  { nr: 2, a: { x: 52, y: 158 }, b: { x: 64, y: 158 }, hengsel: "0% 50%", vinkel: 82 },
  { nr: 3, a: { x: 222, y: 86 }, b: { x: 222, y: 106 }, hengsel: "50% 0%", vinkel: -82 },
  { nr: 4, a: { x: 306, y: 94 }, b: { x: 306, y: 114 }, hengsel: "50% 0%", vinkel: -82 },
  { nr: 5, a: { x: 57, y: 1.5 }, b: { x: 73, y: 1.5 }, hengsel: "0% 50%", vinkel: -82 },
];

// De tre nye kartene går med klokka fra øverst til venstre.
// SVG-reserven bruker samme rom og nummerering som bildene.
const ROM_APNINGER: Record<number, Apning[]> = {
  1: [{ side: "venstre", fra: 49, til: 67 }, { side: "hoyre", fra: 49, til: 67 }],
  2: [{ side: "venstre", fra: 49, til: 67 }, { side: "bunn", fra: 260, til: 278 }],
  3: [{ side: "topp", fra: 260, til: 278 }, { side: "venstre", fra: 163, til: 181 }],
  4: [{ side: "hoyre", fra: 163, til: 181 }, { side: "venstre", fra: 166, til: 184 }],
};
const ROM_DORER = [
  { nr: 2, a: { x: 194, y: 49 }, b: { x: 194, y: 67 }, hengsel: "50% 0%", vinkel: -82 },
  { nr: 3, a: { x: 260, y: 128 }, b: { x: 278, y: 128 }, hengsel: "0% 50%", vinkel: 82 },
  { nr: 4, a: { x: 166, y: 163 }, b: { x: 166, y: 181 }, hengsel: "50% 0%", vinkel: 82 },
  { nr: 5, a: { x: 16, y: 166 }, b: { x: 16, y: 184 }, hengsel: "50% 0%", vinkel: -82 },
];
const ROM_GANGER = ["M166 49H194M166 67H194", "M260 102V128M278 102V128", "M166 163H194M166 181H194"];

// Gangene mellom rommene, og trappa ned fra dalen.
const GANGER = [
  "M57 0L57 62M73 0L73 62",
  "M52 130L52 158M64 130L64 158",
  "M210 86L222 86M210 106L222 106",
  "M294 94L306 94M294 114L306 114",
];
const TRAPP = Array.from({ length: 8 }, (_, i) => `M57 ${4 + i * 4}L73 ${4 + i * 4}`).join("");

// Målerutenettet under planen, som på en oppmålingsplan: tynne linjer hver
// 10. enhet og tydeligere hver 50. Det ligger i den zoomede gruppen, så det
// glir med kameraet, og dekker alt kameraet kan vise.
function rutenett(steg: number, hopp?: number) {
  const d: string[] = [];
  for (let x = 0; x <= 440; x += steg) if (!hopp || x % hopp) d.push(`M${x} 0V270`);
  for (let y = 0; y <= 270; y += steg) if (!hopp || y % hopp) d.push(`M0 ${y}H440`);
  return d.join("");
}
const RUTENETT_FIN = rutenett(10, 50);
const RUTENETT_GROV = rutenett(50);

// Hjørnemerkene på arket.
const INN = 6;
const HJ = 9;
const HJORNER = [
  `M${X0 + INN} ${INN + HJ}V${INN}H${X0 + INN + HJ}`,
  `M${X0 + BREDDE - INN - HJ} ${INN}H${X0 + BREDDE - INN}V${INN + HJ}`,
  `M${X0 + BREDDE - INN} ${HOYDE - INN - HJ}V${HOYDE - INN}H${X0 + BREDDE - INN - HJ}`,
  `M${X0 + INN + HJ} ${HOYDE - INN}H${X0 + INN}V${HOYDE - INN - HJ}`,
].join("");

// Minikartet nede til høyre: hele graven i liten skala, med rommet eleven er i
// og fakkelen. Vises når kameraet står i et rom.
const MINI = 0.14;
const MINI_PAD = 4;
const MINI_B = (352 - 30) * MINI + 2 * MINI_PAD;
const MINI_H = 220 * MINI + 2 * MINI_PAD;
const MINI_X = X0 + BREDDE - 12 - MINI_B;
const MINI_Y = HOYDE - 12 - MINI_H;

// Oppsettet rundt planen, felles for spillet og «Gå ruten». På mobil står
// planen fast under headeren; på PC er den scenen, og panelet står ved siden av.
export const SCENE = {
  bredde: "max-w-[1360px]",
  main:
    stil.oppsett + " flex-1 w-full max-w-[1360px] mx-auto px-0 sm:px-8 sm:pt-6 pb-20 lg:pt-8 lg:pb-12 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_420px] lg:gap-12 lg:items-start lg:content-center lg:min-h-[calc(100dvh-4rem)]",
  // Står fast under headeren på mobil (ikke på sluttskjermen, der eleven leser).
  fast: "sticky top-16 z-30 max-lg:landscape:static max-lg:landscape:z-auto",
  plan:
    stil.kart + " relative w-full lg:z-auto lg:sticky lg:top-24 lg:max-w-[calc((100dvh-10rem)*1.565)] lg:justify-self-center sm:rounded-2xl overflow-hidden border-b sm:border border-natt-linje bg-natt lg:shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)]",
  panel: "px-5 sm:px-0 pt-6 lg:pt-1 max-w-xl w-full mx-auto lg:mx-0",
};

// Plasseringen av romnavnene i oversikten.
const NAVN_I_OVERSIKT: Record<number, Punkt & { anker: "start" | "middle" }> = {
  1: { x: 140, y: 55, anker: "middle" },
  2: { x: 148, y: 194, anker: "start" },
  3: { x: 258, y: 18, anker: "middle" },
  4: { x: 329, y: 50, anker: "middle" },
};

const MARKOR: Record<Stedstatus, { sirkel: string; tall: string }> = {
  aktiv: { sirkel: "fill-lampe/15 stroke-lampe", tall: "fill-lampe" },
  klar: { sirkel: "fill-lampe stroke-lampe", tall: "fill-natt" },
  riktig: { sirkel: "fill-[#1f8a58] stroke-[#8bd9b1]", tall: "fill-white" },
  feil: { sirkel: "fill-natt stroke-[#f2a7a3]", tall: "fill-[#f2a7a3]" },
  venter: { sirkel: "fill-natt stroke-lampe/35", tall: "fill-lampe/45" },
};

export function Plan(props: React.ComponentProps<typeof Plantegning> & { onRom?: (rom: number) => void }) {
  const reserve = <Plantegning {...props} />;
  return <Bildeplan key={props.kart.id} {...props} reserve={reserve} />;
}

export function Plantegning({
  kart,
  rom,
  steder,
  status = {},
  lampe = null,
  morke = false,
  lyst = false,
  etikett,
  beskrivelse,
  modus = "spill",
  apne = 4,
  inngang = false,
  klikkbar = null,
  onSted,
  landet = null,
}: {
  kart: Kart;
  // Rommet kameraet viser, eller null for hele planen.
  rom: number | null;
  // Stedene i palasset, i rekkefølgen ruten går.
  steder: { rom: number; plass: number }[];
  status?: Record<string, Stedstatus>;
  // Der fakkelen er: et sted, døra inn til et rom, utgangen, eller ingen fakkel.
  lampe?: { rom: number; plass: number } | { dor: number } | "ut" | null;
  morke?: boolean;
  // Rommet er opplyst (eleven ser over stedene): mørket rundt fakkelen dempes.
  lyst?: boolean;
  etikett?: string | null;
  beskrivelse: string;
  modus?: Planmodus;
  // Antall dører som er låst opp (0–4); den fjerde er steinen i trappa.
  apne?: number;
  // Kameraet glir inn fra oversikten første gang planen vises.
  inngang?: boolean;
  // Stedet («rom-plass») eleven kan trykke på, og hva som skjer da.
  klikkbar?: string | null;
  onSted?: (rom: number, plass: number) => void;
  // Stedet et kort nettopp landet på (ringen slår ut én gang).
  landet?: string | null;
}) {
  // Kameraet starter i oversikten og glir inn etter første tegning.
  const [framme, setFramme] = useState(!inngang);
  useEffect(() => {
    if (framme) return;
    let indre = 0;
    const ytre = requestAnimationFrame(() => {
      indre = requestAnimationFrame(() => setFramme(true));
    });
    return () => {
      cancelAnimationFrame(ytre);
      cancelAnimationFrame(indre);
    };
  }, [framme]);
  const vistRom = framme ? rom : null;

  const aktivtRom = vistRom ? kart.rom[vistRom - 1] : null;
  const grav = kart.id === "grav";
  const ganger = grav ? GANGER : ROM_GANGER;
  const apninger = grav ? GRAV_APNINGER : ROM_APNINGER;
  const hengsler = grav ? GRAV_DORER : ROM_DORER;
  const z = zoomTil(aktivtRom);
  if (!grav && !aktivtRom) z.tx = X0;
  const sted = (r: number, p: number) => kart.rom[r - 1]?.steder.find((s) => s.plass === p);

  let lys: Punkt | null = null;
  if (lampe === "ut") lys = kart.utgang;
  else if (lampe && "dor" in lampe) lys = kart.rom[lampe.dor - 1]?.dor ?? null;
  else if (lampe) lys = sted(lampe.rom, lampe.plass) ?? null;
  const lysPa = lys ? pa(z, lys) : null;

  // Fakkelen følger kameraet når eleven går til et nytt rom, og går raskere
  // mellom stedene i samme rom. (Forrige rom og fakkelplass huskes som
  // avledet tilstand, slik React anbefaler.)
  const lampeNokkel = JSON.stringify(lampe);
  const [sist, setSist] = useState({ rom: vistRom, lampe: lampeNokkel, tid: 450 });
  if (sist.rom !== vistRom || sist.lampe !== lampeNokkel) {
    setSist({ rom: vistRom, lampe: lampeNokkel, tid: sist.rom !== vistRom ? 850 : 450 });
  }
  const lampeTid = sist.rom !== vistRom ? 850 : sist.tid;

  // Dørene: står i riktig stilling fra start, og svinger opp når de låses opp.
  const dorer = useRef<Record<number, SVGLineElement | null>>({});
  const glod = useRef<Record<number, SVGCircleElement | null>>({});
  const forrigeApne = useRef<number | null>(null);
  useLayoutEffect(() => {
    const for0 = forrigeApne.current;
    forrigeApne.current = apne;
    const rolig = roligBevegelse();
    const tidslinjer: gsap.core.Timeline[] = [];
    for (const d of hengsler) {
      const dor = dorer.current[d.nr];
      const lyset = glod.current[d.nr];
      if (!dor || !lyset) continue;
      const apen = apne >= d.nr - 1;
      const nettopp = apen && for0 !== null && for0 < d.nr - 1;
      // Utgangen lyser videre når steinen er borte – det er dit eleven skal.
      const etterpa = apen && d.nr === 5 ? 0.75 : 0;
      if (nettopp && !rolig) {
        const tl = gsap.timeline({ delay: 0.45 });
        tl.to(dor, { rotation: d.vinkel, transformOrigin: d.hengsel, duration: 0.95, ease: "power3.inOut" })
          .fromTo(
            lyset,
            { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" },
            { opacity: 1, scale: 1.5, duration: 0.55, ease: "power2.out" },
            0.3
          )
          .to(lyset, { opacity: etterpa, scale: 1, duration: 1.1, ease: "power2.inOut" });
        tidslinjer.push(tl);
      } else {
        gsap.set(dor, { rotation: apen ? d.vinkel : 0, transformOrigin: d.hengsel });
        gsap.set(lyset, { opacity: etterpa, scale: 1, transformOrigin: "50% 50%" });
      }
    }
    return () => tidslinjer.forEach((tl) => tl.progress(1).kill());
  }, [apne, hengsler]);

  const rute: Punkt[] = grav ? [kart.utgang] : [];
  let iRom = 0;
  for (const s of steder) {
    if (s.rom !== iRom) {
      iRom = s.rom;
      rute.push(kart.rom[s.rom - 1].dor);
    }
    const p = sted(s.rom, s.plass);
    if (p) rute.push(p);
  }
  const ruteSti = rute.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");

  const glid = "transition-transform duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none";
  const glidMarkor = "transition-[transform,opacity] duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none";
  const oversikt = modus === "oversikt";
  const fri = modus === "fri";
  const last = (nr: number) => modus === "spill" && nr > apne + 1;

  return (
    <svg
      viewBox={`${X0} 0 ${BREDDE} ${HOYDE}`}
      role="img"
      aria-label={beskrivelse}
      className="block w-full h-auto select-none"
    >
      <defs>
        <radialGradient id="esc-fakkel">
          <stop offset="0" stopColor="#0f1014" stopOpacity="0" />
          <stop offset="0.05" stopColor="#0f1014" stopOpacity="0" />
          <stop offset="0.17" stopColor="#0f1014" stopOpacity="0.62" />
          <stop offset="1" stopColor="#0f1014" stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id="esc-morke">
          <stop offset="0" stopColor="#0f1014" stopOpacity="0" />
          <stop offset="0.02" stopColor="#0f1014" stopOpacity="0.1" />
          <stop offset="0.085" stopColor="#0f1014" stopOpacity="0.9" />
          <stop offset="1" stopColor="#0f1014" stopOpacity="0.94" />
        </radialGradient>
        <radialGradient id="esc-glod">
          <stop offset="0" stopColor="#ffd98c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd98c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="esc-dag">
          <stop offset="0" stopColor="#fff6dd" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffd98c" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd98c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x={X0} width={BREDDE} height={HOYDE} className="fill-natt" />

      {/* Selve planen, som zoomes */}
      <g
        className={glid}
        style={{ transform: `translate(${z.tx}px, ${z.ty}px) scale(${z.s})`, transformOrigin: "0 0" }}
      >
        <g fill="none" className={`stroke-lampe ${oversikt ? "esc-rutenett" : ""}`} aria-hidden="true">
          <path d={RUTENETT_FIN} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeOpacity={0.035} />
          <path d={RUTENETT_GROV} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeOpacity={0.075} />
        </g>
        {/* Utgangen: dagslys øverst i trappa */}
        {(oversikt || fri) && (
          <circle cx={kart.utgang.x} cy={kart.utgang.y} r={fri ? 34 : 20} fill="url(#esc-dag)" className="esc-flakk" />
        )}
        {fri && <circle cx={kart.utgang.x} cy={kart.utgang.y} r={24} fill="url(#esc-dag)" className="esc-dagslys" />}

        {kart.rom.map((r, i) => {
          const her = vistRom === r.nr;
          const morkt = last(r.nr);
          return (
            <g key={r.nr} className={oversikt ? "esc-rom-inn" : undefined} style={{ "--i": i } as React.CSSProperties}>
              <rect
                x={r.omrade.x}
                y={r.omrade.y}
                width={r.omrade.b}
                height={r.omrade.h}
                className={`transition-[fill-opacity] duration-700 delay-300 fill-lampe ${
                  her ? "[fill-opacity:0.075]" : morkt ? "[fill-opacity:0.01]" : fri ? "[fill-opacity:0.06]" : "[fill-opacity:0.03]"
                }`}
              />
              <path
                d={vegger(r.omrade, apninger[r.nr] ?? [])}
                fill="none"
                strokeLinecap="round"
                strokeWidth={1.6}
                vectorEffect="non-scaling-stroke"
                strokeOpacity={morkt ? 0.22 : her || fri || vistRom === null ? 0.85 : 0.4}
                className="stroke-lampe transition-[stroke-opacity] duration-700 delay-300"
              />
            </g>
          );
        })}
        <g
          fill="none"
          strokeLinecap="round"
          className={`stroke-lampe ${oversikt ? "esc-rom-inn" : ""}`}
          style={{ "--i": 4 } as React.CSSProperties}
        >
          <path d={grav ? TRAPP : ""} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeOpacity={0.35} />
          {ganger.map((d) => (
            <path key={d} d={d} strokeWidth={1.25} vectorEffect="non-scaling-stroke" strokeOpacity={0.5} />
          ))}
          <path
            d={ruteSti}
            strokeWidth={1}
            strokeDasharray="1.5 3.5"
            vectorEffect="non-scaling-stroke"
            strokeOpacity={vistRom === null ? 0.55 : 0.3}
            strokeLinejoin="round"
          />
        </g>
        {/* Ute: ruten tegnes i gull, innenfra og ut mot dagslyset */}
        {fri && (
          <path
            d={ruteSti}
            pathLength={1}
            fill="none"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-lampe esc-rute"
          />
        )}

        {/* Dørene som låses opp, og lyset som slår inn når de åpnes */}
        {!fri &&
          hengsler.map((d) => (
            <g key={d.nr}>
              <circle
                ref={(el) => {
                  glod.current[d.nr] = el;
                }}
                cx={(d.a.x + d.b.x) / 2}
                cy={(d.a.y + d.b.y) / 2}
                r={d.nr === 5 ? 22 : 16}
                fill="url(#esc-dag)"
                opacity={0}
              />
              <line
                ref={(el) => {
                  dorer.current[d.nr] = el;
                }}
                x1={d.a.x}
                y1={d.a.y}
                x2={d.b.x}
                y2={d.b.y}
                strokeWidth={3}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-lampe"
              />
            </g>
          ))}

        {/* Romnavnene, bare i oversikten */}
        <g
          className={`font-display italic fill-lampe transition-opacity duration-300 ${vistRom === null ? "opacity-80" : "opacity-0"}`}
          fontSize={9.5}
          aria-hidden="true"
        >
          {kart.rom.map((r) => {
            const n = grav ? NAVN_I_OVERSIKT[r.nr] :
              { x: r.omrade.x + r.omrade.b / 2, y: r.omrade.y + 15, anker: "middle" as const };
            return (
              <text key={r.nr} x={n.x} y={n.y} textAnchor={n.anker} className={last(r.nr) ? "opacity-40" : undefined}>
                {r.navn}
              </text>
            );
          })}
        </g>
      </g>

      {/* Markørene for stedene i palasset */}
      <g aria-hidden="true">
        {steder.map((s, i) => {
          const p = sted(s.rom, s.plass);
          if (!p) return null;
          const q = pa(z, p);
          const k = `${s.rom}-${s.plass}`;
          const st = status[k] ?? "venter";
          const synlig = vistRom === null || vistRom === s.rom;
          const kan = klikkbar === k && !!onSted;
          return (
            <g
              key={k}
              data-sted={k}
              onClick={kan ? () => onSted?.(s.rom, s.plass) : undefined}
              className={`${glidMarkor} ${kan ? "cursor-pointer group" : ""}`}
              style={{ transform: `translate(${q.x}px, ${q.y}px)`, opacity: synlig ? 1 : 0 }}
            >
              {vistRom !== null ? (
                <>
                  {kan && <circle r={18} fill="transparent" />}
                  {st === "aktiv" && <circle r={9} className="esc-puls fill-none stroke-lampe" strokeWidth={1.4} />}
                  {landet === k && <circle r={9} className="esc-land fill-none stroke-lampe" strokeWidth={2} />}
                  <circle
                    key={st}
                    r={8}
                    strokeWidth={1.5}
                    className={`${MARKOR[st].sirkel} ${st === "venter" || st === "aktiv" ? "" : "esc-pop"} ${
                      kan ? "transition-[fill-opacity] group-hover:[fill-opacity:0.35]" : ""
                    }`}
                  />
                  <text y={3.3} textAnchor="middle" fontSize={9} fontWeight={700} className={MARKOR[st].tall}>
                    {s.plass}
                  </text>
                </>
              ) : (
                <circle
                  r={2.6}
                  className={`${last(s.rom) ? "fill-lampe/25" : "fill-lampe/75"} ${oversikt || fri ? "esc-prikk" : ""}`}
                  style={{ "--i": i, "--fra": fri ? "1500ms" : "500ms" } as React.CSSProperties}
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Fakkelen: mørket rundt, gløden og navnet på stedet */}
      {lysPa && !fri && (
        <g
          className="transition-transform ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none pointer-events-none"
          style={{ transform: `translate(${lysPa.x}px, ${lysPa.y}px)`, transitionDuration: `${lampeTid}ms` }}
          aria-hidden="true"
        >
          <circle r={700} fill="url(#esc-fakkel)" className={`transition-opacity duration-[1200ms] ${morke ? "opacity-0" : lyst ? "opacity-35" : "opacity-100"}`} />
          <circle r={700} fill="url(#esc-morke)" className={`transition-opacity duration-[1200ms] ${morke ? "opacity-100" : "opacity-0"}`} />
          <circle key={morke ? "morke" : "lys"} r={morke ? 15 : 26} fill="url(#esc-glod)" className={morke ? "esc-sluknar" : "esc-flakk"} />
        </g>
      )}
      {lysPa && etikett && !fri && (
        <text
          key={etikett}
          x={lysPa.x + (lysPa.x - X0 > BREDDE * 0.62 ? -14 : 14)}
          y={lysPa.y + 4}
          textAnchor={lysPa.x - X0 > BREDDE * 0.62 ? "end" : "start"}
          fontSize={11}
          className="font-display italic fill-lampe esc-etikett [paint-order:stroke] stroke-natt pointer-events-none"
          strokeWidth={4}
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {etikett}
        </text>
      )}

      {/* Arket: hjørnemerker, og minikartet når kameraet står i et rom */}
      <path d={HJORNER} fill="none" strokeWidth={1} vectorEffect="non-scaling-stroke" className="stroke-lampe/40" aria-hidden="true" />
      <g
        aria-hidden="true"
        className={`pointer-events-none transition-opacity duration-500 ${vistRom !== null && !fri ? "opacity-100" : "opacity-0"}`}
      >
        <rect
          x={MINI_X}
          y={MINI_Y}
          width={MINI_B}
          height={MINI_H}
          rx={2.5}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          className="fill-natt/90 stroke-lampe/20"
        />
        <g transform={`translate(${MINI_X + MINI_PAD - 30 * MINI} ${MINI_Y + MINI_PAD}) scale(${MINI})`}>
          <path d={ganger.join("")} fill="none" strokeWidth={1} vectorEffect="non-scaling-stroke" className="stroke-lampe/35" />
          {kart.rom.map((r) => (
            <rect
              key={r.nr}
              x={r.omrade.x}
              y={r.omrade.y}
              width={r.omrade.b}
              height={r.omrade.h}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              className={`stroke-lampe transition-[fill-opacity,stroke-opacity] duration-500 fill-lampe ${
                vistRom === r.nr ? "[fill-opacity:0.4] [stroke-opacity:0.9]" : last(r.nr) ? "[fill-opacity:0] [stroke-opacity:0.2]" : "[fill-opacity:0] [stroke-opacity:0.55]"
              }`}
            />
          ))}
          {lys && (
            <g
              className="transition-transform duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
              style={{ transform: `translate(${lys.x}px, ${lys.y}px)` }}
            >
              <circle r={2.4 / MINI} className={morke ? "fill-lampe/60" : "fill-lampe"} />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
