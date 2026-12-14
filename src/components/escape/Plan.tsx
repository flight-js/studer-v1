"use client";

import { useState } from "react";
import { BREDDE, HOYDE, type Kart, type Rom } from "@/lib/escape/kart";

// Planen over kartet, tegnet som en arkeologs plan: tynne gule vegger på natt.
// Kameraet glir fra rom til rom (zoom på hele planen), og fakkelen eleven bærer
// lyser opp stedet eleven står ved – resten av rommet ligger i halvmørke. I
// finalen (morke) er fakkelen nesten slukket.
//
// Markørene og fakkelen tegnes utenfor den zoomede gruppen, så de har samme
// størrelse uansett zoom. Alt flytter seg med CSS-overganger på transform, som
// slås av ved redusert bevegelse.

export type Stedstatus = "venter" | "klar" | "aktiv" | "riktig" | "feil";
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

// Gangene mellom rommene, og trappa ned fra dalen.
const GANGER = [
  "M57 0L57 62M73 0L73 62",
  "M52 130L52 158M64 130L64 158",
  "M210 86L222 86M210 106L222 106",
  "M294 94L306 94M294 114L306 114",
];
const TRAPP = Array.from({ length: 8 }, (_, i) => `M57 ${4 + i * 4}L73 ${4 + i * 4}`).join("");

// Plasseringen av romnavnene i oversikten.
const NAVN_I_OVERSIKT: Record<number, Punkt & { anker: "start" | "middle" }> = {
  1: { x: 140, y: 55, anker: "middle" },
  2: { x: 148, y: 194, anker: "start" },
  3: { x: 258, y: 18, anker: "middle" },
  4: { x: 329, y: 50, anker: "middle" },
};

export function Plan({
  kart,
  rom,
  steder,
  status = {},
  lampe = null,
  morke = false,
  etikett,
  beskrivelse,
}: {
  kart: Kart;
  // Rommet kameraet viser, eller null for hele planen.
  rom: number | null;
  // Stedene i palasset, i rekkefølgen ruten går.
  steder: { rom: number; plass: number }[];
  status?: Record<string, Stedstatus>;
  // Der fakkelen er: et sted, døra inn til et rom, eller ingen fakkel.
  lampe?: { rom: number; plass: number } | { dor: number } | "ut" | null;
  morke?: boolean;
  etikett?: string | null;
  beskrivelse: string;
}) {
  const aktivtRom = rom ? kart.rom[rom - 1] : null;
  const z = zoomTil(aktivtRom);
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
  const [sist, setSist] = useState({ rom, lampe: lampeNokkel, tid: 450 });
  if (sist.rom !== rom || sist.lampe !== lampeNokkel) {
    setSist({ rom, lampe: lampeNokkel, tid: sist.rom !== rom ? 850 : 450 });
  }
  const lampeTid = sist.rom !== rom ? 850 : sist.tid;

  const rute: Punkt[] = [kart.utgang];
  let iRom = 0;
  for (const s of steder) {
    if (s.rom !== iRom) {
      iRom = s.rom;
      rute.push(kart.rom[s.rom - 1].dor);
    }
    const p = sted(s.rom, s.plass);
    if (p) rute.push(p);
  }

  const glid = "transition-transform duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none";
  const glidMarkor = "transition-[transform,opacity] duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none";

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
      </defs>

      <rect x={X0} width={BREDDE} height={HOYDE} className="fill-natt" />

      {/* Selve planen, som zoomes */}
      <g
        className={glid}
        style={{ transform: `translate(${z.tx}px, ${z.ty}px) scale(${z.s})`, transformOrigin: "0 0" }}
      >
        {kart.rom.map((r) => (
          <rect
            key={`gulv-${r.nr}`}
            x={r.omrade.x}
            y={r.omrade.y}
            width={r.omrade.b}
            height={r.omrade.h}
            className={`transition-[fill-opacity] duration-500 fill-lampe ${rom === r.nr ? "[fill-opacity:0.075]" : "[fill-opacity:0.03]"}`}
          />
        ))}
        <g fill="none" strokeLinecap="round" className="stroke-lampe">
          <path d={TRAPP} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeOpacity={0.35} />
          {GANGER.map((d) => (
            <path key={d} d={d} strokeWidth={1.25} vectorEffect="non-scaling-stroke" strokeOpacity={0.5} />
          ))}
          {kart.rom.map((r) => (
            <path
              key={`vegg-${r.nr}`}
              d={vegger(r.omrade, GRAV_APNINGER[r.nr] ?? [])}
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
              strokeOpacity={rom === null || rom === r.nr ? 0.8 : 0.4}
              className="transition-[stroke-opacity] duration-500"
            />
          ))}
          <polyline
            points={rute.map((p) => `${p.x},${p.y}`).join(" ")}
            strokeWidth={1}
            strokeDasharray="1.5 3.5"
            vectorEffect="non-scaling-stroke"
            strokeOpacity={rom === null ? 0.55 : 0.3}
            strokeLinejoin="round"
          />
        </g>
        {/* Romnavnene, bare i oversikten */}
        <g
          className={`font-display italic fill-lampe transition-opacity duration-300 ${rom === null ? "opacity-80" : "opacity-0"}`}
          fontSize={9.5}
          aria-hidden="true"
        >
          {kart.rom.map((r) => {
            const n = NAVN_I_OVERSIKT[r.nr];
            return (
              <text key={r.nr} x={n.x} y={n.y} textAnchor={n.anker}>
                {r.navn}
              </text>
            );
          })}
        </g>
      </g>

      {/* Markørene for stedene i palasset */}
      <g aria-hidden="true">
        {steder.map((s) => {
          const p = sted(s.rom, s.plass);
          if (!p) return null;
          const q = pa(z, p);
          const st = status[`${s.rom}-${s.plass}`] ?? "venter";
          const synlig = rom === null || rom === s.rom;
          const stor = rom !== null;
          return (
            <g
              key={`${s.rom}-${s.plass}`}
              className={glidMarkor}
              style={{ transform: `translate(${q.x}px, ${q.y}px)`, opacity: synlig ? 1 : 0 }}
            >
              {stor ? (
                <>
                  {st === "aktiv" && <circle r={8} className="esc-puls fill-none stroke-lampe" strokeWidth={1.2} />}
                  <circle
                    r={8}
                    strokeWidth={1.4}
                    className={
                      st === "aktiv"
                        ? "fill-lampe stroke-lampe"
                        : st === "riktig"
                          ? "fill-[#1f8a58] stroke-[#8bd9b1]"
                          : st === "feil"
                            ? "fill-natt stroke-[#f2a7a3]"
                            : st === "klar"
                              ? "fill-natt stroke-lampe"
                              : "fill-natt stroke-lampe/35"
                    }
                  />
                  <text
                    y={3.3}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={700}
                    className={
                      st === "aktiv"
                        ? "fill-natt"
                        : st === "riktig"
                          ? "fill-white"
                          : st === "feil"
                            ? "fill-[#f2a7a3]"
                            : st === "klar"
                              ? "fill-lampe"
                              : "fill-lampe/45"
                    }
                  >
                    {s.plass}
                  </text>
                </>
              ) : (
                <circle r={2.4} className="fill-lampe/70" />
              )}
            </g>
          );
        })}
      </g>

      {/* Fakkelen: mørket rundt, gløden og navnet på stedet */}
      {lysPa && (
        <g
          className="transition-transform ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none pointer-events-none"
          style={{ transform: `translate(${lysPa.x}px, ${lysPa.y}px)`, transitionDuration: `${lampeTid}ms` }}
          aria-hidden="true"
        >
          <circle r={700} fill="url(#esc-fakkel)" className={`transition-opacity duration-700 ${morke ? "opacity-0" : "opacity-100"}`} />
          <circle r={700} fill="url(#esc-morke)" className={`transition-opacity duration-700 ${morke ? "opacity-100" : "opacity-0"}`} />
          <circle r={morke ? 16 : 26} fill="url(#esc-glod)" className="esc-flakk" />
        </g>
      )}
      {lysPa && etikett && (
        <text
          key={etikett}
          x={lysPa.x + (lysPa.x - X0 > BREDDE * 0.62 ? -14 : 14)}
          y={lysPa.y + 4}
          textAnchor={lysPa.x - X0 > BREDDE * 0.62 ? "end" : "start"}
          fontSize={11}
          className="font-display italic fill-lampe esc-etikett [paint-order:stroke] stroke-natt"
          strokeWidth={4}
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {etikett}
        </text>
      )}
    </svg>
  );
}
