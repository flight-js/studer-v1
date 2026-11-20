// Kirsebærblader til temaet Sakura: tegnes én gang på et lerret og brukes som
// bilder (data-URL) av kronbladregnet (Kirsebaerregn) og vindkastet mellom
// sidene (SakuraOvergang). Bladene animeres med WAAPI på transform og opasitet
// med faste tall (ingen CSS-variabler i nøkkelbildene), så det er skjermkortet
// som flytter dem – de hakker ikke når appen har mye å gjøre.
//
// Kronbladene har den japanske formen med et hakk i tuppen, og noen hele
// blomster med støvbærere. Forsiden er rosa, baksiden blekere.

// [ved basen, mot tuppen] – fra blek til dyp kirsebærrosa, så de synes både på
// den lyse og den mørke flaten.
export const FARGER = [
  ["#f6b1c7", "#fde1ea"],
  ["#f29ab8", "#fbd3e0"],
  ["#ec84aa", "#f9c6d7"],
  ["#e26896", "#f6b8cd"],
] as const;

const SPRITE = 64; // størrelsen bladet tegnes i (ganger to, så det er skarpt på alle skjermer)
const SKALA = 2;

// Ett japansk kirsebærblad: dråpe fra basen med et V-hakk i tuppen, pekende opp.
function kronblad(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-0.42 * s, -0.3 * s, -0.5 * s, -0.78 * s, -0.24 * s, -1 * s);
  ctx.lineTo(0, -0.84 * s);
  ctx.lineTo(0.24 * s, -1 * s);
  ctx.bezierCurveTo(0.5 * s, -0.78 * s, 0.42 * s, -0.3 * s, 0, 0);
  ctx.closePath();
}

// Forside eller bakside for ett kronblad eller én blomst i én farge.
function tegn(farge: readonly [string, string], blomst: boolean, bak: boolean): string {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE * SKALA;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  ctx.scale(SKALA, SKALA);
  ctx.translate(SPRITE / 2, blomst ? SPRITE / 2 : SPRITE * 0.92);
  const [dyp, lys] = farge;
  const tegnBlad = (s: number) => {
    // Rosa ved basen, blekere mot tuppen – som på ekte sakura.
    const g = ctx.createLinearGradient(0, 0, 0, -s);
    g.addColorStop(0, bak ? lys : dyp);
    g.addColorStop(1, bak ? "#fff6f9" : lys);
    kronblad(ctx, s);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = bak ? "rgba(226,104,150,0.3)" : "rgba(194,24,91,0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  if (!blomst) {
    tegnBlad(SPRITE * 0.84);
  } else {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      tegnBlad(SPRITE * 0.44);
      ctx.restore();
    }
    // Støvbærere: tynne tråder med små knopper rundt et mørkere midtpunkt.
    if (!bak) {
      ctx.strokeStyle = "rgba(196,40,96,0.55)";
      ctx.fillStyle = "#c2185b";
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 9; i++) {
        const v = (i * Math.PI * 2) / 9 + 0.3;
        const r = SPRITE * (i % 2 ? 0.13 : 0.17);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(v) * r, Math.sin(v) * r);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(v) * r, Math.sin(v) * r, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(0, 0, SPRITE * 0.05, 0, Math.PI * 2);
    ctx.fillStyle = bak ? "#f6c4d4" : "#e8336f";
    ctx.fill();
  }
  return c.toDataURL("image/png");
}

export type Bladbilde = { forside: string; bakside: string };
export type Bladbilder = { blad: Bladbilde; blomst: Bladbilde }[];

let lagret: Bladbilder | null = null;

// Alle bildene, laget én gang per side (bare i nettleseren).
export function bladbilder(): Bladbilder {
  if (!lagret) {
    lagret = FARGER.map((f) => ({
      blad: { forside: tegn(f, false, false), bakside: tegn(f, false, true) },
      blomst: { forside: tegn(f, true, false), bakside: tegn(f, true, true) },
    }));
  }
  return lagret;
}

// Vendingen: bladet snur seg om en skrå akse (står på kant ved 90° og 270°)
// og glir sideveis i takt med vendingen – raskest når det står på kant, som et
// ekte blad i lufta (forskyvningen er -sving · cos av vinkelen).
export type Vending = { sving: number; ax: number; ay: number; tid: number; forsink: number };

export const tilfeldig = (a: number, b: number) => a + Math.random() * (b - a);

export function nyVending(): Vending {
  const vinkel = tilfeldig(-0.5, 0.5); // aksen heller litt fra loddrett
  return {
    sving: tilfeldig(10, 26),
    ax: Math.sin(vinkel),
    ay: Math.cos(vinkel),
    tid: tilfeldig(1.4, 3.4),
    forsink: -tilfeldig(0, 3.4),
  };
}

// Nøkkelbildene for vendingen: ni trinn rundt (hver 45°).
export function vendingsrammer(v: Vending): Keyframe[] {
  return Array.from({ length: 9 }, (_, i) => {
    const grader = i * 45;
    const x = -v.sving * Math.cos((grader * Math.PI) / 180);
    return { transform: `translateX(${x.toFixed(2)}px) rotate3d(${v.ax.toFixed(3)}, ${v.ay.toFixed(3)}, 0, ${grader}deg)` };
  });
}

// Start vendingen på et .kb-vend-element. Ved redusert bevegelse står bladet
// stille i første stilling.
export function vend(el: Element, v: Vending, retning: 1 | -1, rolig: boolean): Animation | null {
  if (rolig) {
    (el as HTMLElement).style.transform = String(vendingsrammer(v)[0].transform);
    return null;
  }
  return el.animate(vendingsrammer(v), {
    duration: v.tid * 1000,
    delay: v.forsink * 1000,
    iterations: Infinity,
    easing: "linear",
    direction: retning < 0 ? "reverse" : "normal",
  });
}
