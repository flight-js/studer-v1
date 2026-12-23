"use client";

import { useRef } from "react";

// Bilder tegnet med de samme prikkene som viser temaene på fagsiden: et felt av
// tomme prikker, der noen fylles nedenfra og blir til en bok, en pokal eller
// «404». Bare pynt. # er en full prikk og o en liten. Alle tegnene er et oddetall
// i bredden, så de står midt i feltet.
const TEGN = {
  bok: `
####.......####
######...######
#######.#######
#ooo###.###ooo#
#######.#######
#oooo##.##oooo#
#######.#######
#ooo###.###ooo#
#######.#######
..#####.#####..
....###.###....`,
  hake: `
...........##
..........###
.........###.
........###..
##.....###...
###...###....
.###.###.....
..#####......
...###.......`,
  gjenta: `
....#######..#.
..###.....####.
.##........###.
.#........####.
##.............
##.............
.............##
.............##
.####........#.
.###........##.
.####.....###..
.#..#######....`,
  pokal: `
..#########..
#############
#.#########.#
#.#########.#
.###########.
...#######...
....#####....
......#......
.....###.....
...#######...`,
  stjerne: `
.......#.......
......###......
......###......
.....#####.....
###############
.#############.
...#########...
....#######....
...#########...
...####.####...
..###.....###..
..#.........#..`,
  notat: `
########...
#......##..
#......###.
#......####
#.oooo....#
#.........#
#.ooooooo.#
#.........#
#.ooooooo.#
#.........#
###########`,
  person: `
.....###.....
....#####....
....#####....
....#####....
.....###.....
.............
...#######...
..#########..
.###########.
.###########.`,
  timeglass: `
#############
.#.........#.
.#.........#.
.##ooooooo##.
..##ooooo##..
...##ooo##...
....##o##....
...##.o.##...
..##..o..##..
.##..ooo..##.
.#.ooooooo.#.
.#ooooooooo#.
#############`,
  boble: `
.#############.
###############
###############
###.###.###.###
###############
###############
.#############.
...####........
...###.........
...#...........`,
  nett: `
....ooooooo....
..ooo.....ooo..
.oo.........oo.
.....#####.....
...###...###...
..##.......##..
......###......
.....#####.....
....##...##....
...............
.......#.......
......###......
.......#.......`,
  sporsmal: `
...#####...
..#######..
.###...###.
.##.....##.
.......###.
......###..
.....###...
.....##....
...........
.....##....
.....##....`,
  "404": `
#..#..###..#..#
#..#.#...#.#..#
#..#.#...#.#..#
####.#...#.####
...#.#...#....#
...#.#...#....#
...#..###.....#`,
} as const;

export type Tegn = keyof typeof TEGN;

// Feltet er større enn det som vises, og går alltid ut over kantene.
const KOLONNER = 47;
const RADER = 41;

const tegnet = (tegn: Tegn) => {
  const rader = TEGN[tegn].trim().split("\n");
  const venstre = (KOLONNER - rader[0].length) >> 1;
  const topp = (RADER - rader.length) >> 1;
  return rader.flatMap((rad, y) =>
    Array.from(rad).flatMap((c, x) =>
      // Fylles nedenfra og litt fra venstre.
      c !== "." ? [{ liten: c === "o", kolonne: venstre + x + 1, rad: topp + y + 1, nr: rader.length - 1 - y + x * 0.35 }] : []
    )
  );
};

export function Prikkbilde({ tegn, className = "" }: { tegn: Tegn; className?: string }) {
  const felt = useRef<HTMLDivElement>(null);
  const sist = useRef("");

  // Prikkene under pekeren (eller der man trykker) lyser opp et øyeblikk.
  const lysOpp = (e: React.PointerEvent) => {
    const el = felt.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = el.getBoundingClientRect();
    const kolonne = Math.floor(((e.clientX - b.left) / b.width) * KOLONNER) + 1;
    const rad = Math.floor(((e.clientY - b.top) / b.height) * RADER) + 1;
    const her = `${rad} / ${kolonne}`;
    if (her === sist.current) return;
    sist.current = her;
    const prikk = document.createElement("span");
    prikk.className = "pb-spor";
    prikk.style.gridArea = her;
    el.append(prikk);
    prikk.animate(
      [
        { transform: "scale(0.3)", opacity: 0 },
        { transform: "scale(1)", opacity: 1, offset: 0.16, easing: "ease-in" },
        { transform: "scale(0.6)", opacity: 0 },
      ],
      { duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ).onfinish = () => prikk.remove();
  };

  return (
    <div aria-hidden="true" onPointerMove={lysOpp} onPointerDown={lysOpp} className={`pb ${className}`} style={{ "--kolonner": KOLONNER, "--rader": RADER } as React.CSSProperties}>
      <div className="pb-maske">
        <div className="pb-ringer" />
      </div>
      <div ref={felt} className="pb-felt">
        {tegnet(tegn).map((p) => (
          <span
            key={`${p.rad}-${p.kolonne}`}
            className={p.liten ? "pb-prikk pb-liten" : "pb-prikk"}
            style={{ gridArea: `${p.rad} / ${p.kolonne}`, "--nr": p.nr.toFixed(2) } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
