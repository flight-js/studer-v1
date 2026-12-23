"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bladsider, bildevariabler } from "@/components/Kirsebaerregn";
import { nyVending, tilfeldig, vend, type Vending } from "@/lib/kirsebaer";
import { lenkeStoppes } from "@/lib/oktsteg";

// Vindkast med kirsebærblader (hanafubuki) mellom sidene i temaet Sakura
// (data-premium="sakura" på <html>). Når eleven trykker Start eller velger et
// fag, et tema eller en øving, blåser et hvitrosa teppe med myke, uskarpe
// kanter skrått inn over skjermen sammen med en storm av kronblad. Siden byttes
// mens teppet dekker skjermen, og så blåser teppet videre og tar bladene med
// seg – den nye siden kommer fram bak den myke bakkanten.
//
// Alt går på skjermkortet: teppet, hvert blads bane og vendingen er WAAPI på
// transform og opasitet, med faste tall. Banene regnes ut på forhånd, så
// ingenting hakker mens den nye siden lastes – det er da hovedtråden er mest
// opptatt. Blader som ligger på skjermen, plukkes opp når forkanten av teppet
// når dem. Navigasjonen starter etter DEKKET_MS. Ingen overgang ved redusert
// bevegelse, tastatur (Enter på en lenke), lenker i menyen, nye faner eller
// samme side, og overlegget fjernes uansett etter 4 s. Utseendet står i
// globals.css (.so-*).

const RUTER = /^\/(fag|tema|repeter|flashcards|quiz|miniprove|formler|sammendrag)\/?$/;
const INN_MS = 640;
// Teppet dekker hele skjermen når det har kommet 82 % av veien; med INN-kurven
// skjer det ved 0,44 av tiden. Litt margin, så ingen kant skimtes.
const DEKKET_MS = 320;
const UT_MS = 820;
const INN = "cubic-bezier(0.33, 1, 0.68, 1)"; // ease-out (kubisk): synlig forkant, legger seg mykt
const UT = "cubic-bezier(0.45, 0, 0.2, 1)"; // glir av gårde, mykt i begge ender
const START = "translateX(-195vw)";
const DEKKET = "translateX(0)";
const SLUTT = "translateX(195vw)";
const INNTONING = 180; // ms bladet bruker på å tone fram

type Flyblad = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  str: number;
  alfa: number;
  blomst: boolean;
  farge: number;
  forsink: number; // ms fra bølgen starter
  varighet: number; // ms
  bolge: 1 | 2;
  vending: Vending;
  retning: 1 | -1;
};

// Når forkanten av teppet når x (ms fra start), så bladet kan plukkes opp da.
// Samme kurve som INN (kubisk ease-out); den myke kanten ligger ved 146vw +
// forskyvningen, som går fra -195vw til 0.
function nar(x: number, b: number) {
  const fremdrift = Math.min(1, ((x / b) * 100 + 49) / 195);
  return INN_MS * (1 - Math.cbrt(1 - fremdrift));
}

// En bølge med blader: fra xFra til xTil (andeler av bredden), og fart som
// andel av bredden per sekund. Hvert blad får sine egne verdier, og banen går
// til det er ute på høyre side.
function bolge(nr: 1 | 2, antall: number, b: number, h: number, xFra: number, xTil: number, fart: [number, number]): Flyblad[] {
  return Array.from({ length: antall }, () => {
    const blomst = Math.random() < 0.16;
    const x0 = tilfeldig(xFra, xTil) * b;
    const y0 = tilfeldig(-0.08, 1.08) * h;
    const vx = tilfeldig(fart[0], fart[1]) * b;
    const vy = tilfeldig(-0.2, 0.05) * h;
    const x1 = b + 80;
    const varighet = ((x1 - x0) / vx) * 1000;
    return {
      x0,
      y0,
      x1,
      y1: y0 + (vy * varighet) / 1000,
      str: tilfeldig(14, 32) * (blomst ? 1.4 : 1),
      alfa: tilfeldig(0.7, 1),
      blomst,
      // Mest de dype rosafargene, så bladene synes mot det lyse teppet.
      farge: Math.random() < 0.75 ? 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 2),
      // Første bølge: blader på skjermen venter på forkanten. Andre bølge: litt spredt.
      forsink: nr === 1 ? (x0 < 0 ? 0 : nar(x0 + 0.06 * b, b)) : tilfeldig(0, 120),
      varighet,
      bolge: nr,
      vending: nyVending(),
      retning: Math.random() < 0.5 ? -1 : 1,
    };
  });
}

type Overgang = { id: number; til: string; blader: Flyblad[] };

function lagBlader(): Flyblad[] {
  const b = window.innerWidth;
  const h = window.innerHeight;
  // Antallet følger skjermflaten, så mobilen ikke får snøstorm.
  const k = Math.min(Math.max(Math.sqrt((b * h) / (1440 * 900)), 0.55), 1.25);
  return [
    ...bolge(1, Math.round(84 * k), b, h, -0.7, 0.75, [1.1, 1.9]),
    ...bolge(2, Math.round(40 * k), b, h, -0.25, 0.7, [0.9, 1.5]),
  ];
}

const vent = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function SakuraOvergang() {
  const router = useRouter();
  const [overgang, setOvergang] = useState<Overgang | null>(null);
  const kjorer = useRef(false);
  const rot = useRef<HTMLDivElement>(null);

  // Fanger klikket før Next-lenken (capture på window), og navigerer selv når
  // skjermen er dekket.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.detail === 0) return; // tastatur: ingen forsinkelse
      if (document.documentElement.dataset.premium !== "sakura") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      // data-innad: lenker som bytter visning på samme side (app/fag).
      if (!(a instanceof HTMLAnchorElement) || a.closest("header, [data-innad]")) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || !RUTER.test(url.pathname)) return;
      if (url.pathname + url.search === location.pathname + location.search) return;
      // Under en studiemetode-økt spør Oktvaktlag først.
      if (lenkeStoppes(url)) return;
      e.preventDefault();
      if (kjorer.current) return;
      kjorer.current = true;
      setOvergang({ id: Date.now(), til: url.pathname + url.search + url.hash, blader: lagBlader() });
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  useLayoutEffect(() => {
    const el = rot.current;
    const vind = el?.querySelector<HTMLElement>(".so-vind");
    if (!overgang || !el || !vind) return;
    const noder = Array.from(el.querySelectorAll<HTMLElement>(".so-blad"));
    const animasjoner: Animation[] = [];
    const anim = (node: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      const a = node.animate(frames, { fill: "forwards", ...opts });
      animasjoner.push(a);
      return a;
    };
    // Banen til ett blad: tones fram, flyr med vinden og ut på høyre side, og
    // vender seg hele veien.
    const fly = (node: HTMLElement | undefined, l: Flyblad) => {
      if (!node) return;
      const v = node.firstElementChild && vend(node.firstElementChild, l.vending, l.retning, false);
      if (v) animasjoner.push(v);
      anim(
        node,
        [
          { transform: `translate3d(${l.x0}px, ${l.y0}px, 0)`, opacity: 0 },
          { opacity: l.alfa, offset: Math.min(0.3, INNTONING / l.varighet) },
          { transform: `translate3d(${l.x1}px, ${l.y1}px, 0)`, opacity: l.alfa },
        ],
        { duration: l.varighet, delay: l.forsink, easing: "linear", fill: "both" }
      );
    };
    let avbrutt = false;

    const spill = async () => {
      const inn = anim(vind, [{ transform: START }, { transform: DEKKET }], { duration: INN_MS, easing: INN });
      overgang.blader.forEach((l, i) => l.bolge === 1 && fly(noder[i], l));
      await vent(DEKKET_MS);
      if (avbrutt) return;

      // Bytt side mens skjermen er dekket. Adressen oppdateres når den nye
      // siden er på plass; et lite øyeblikk til, så den er tegnet.
      const fra = location.href;
      const start = performance.now();
      router.push(overgang.til);
      while (location.href === fra && performance.now() - start < 2500) await vent(16);
      await inn.finished;
      await vent(Math.max(40, 90 - (performance.now() - start)));
      if (avbrutt) return;

      // Kastet blåser videre: nye blader over hele skjermen følger med ut.
      el.style.pointerEvents = "none";
      overgang.blader.forEach((l, i) => l.bolge === 2 && fly(noder[i], l));
      await anim(vind, [{ transform: DEKKET }, { transform: SLUTT }], { duration: UT_MS, easing: UT }).finished;
      // La de siste bladene fly ut (høyst et halvt sekund). Vendingen går i det
      // uendelige og telles ikke med.
      const baner = animasjoner.filter((a) => a.effect?.getTiming().iterations !== Infinity);
      await Promise.race([Promise.all(baner.map((a) => a.finished)), vent(500)]);
    };

    // Overlegget skal aldri bli stående: avbrytes uansett etter 4 s (avbrutte
    // animasjoner avviser «finished», og finally rydder).
    let ryddet = false;
    const stopp = () => {
      avbrutt = true;
      animasjoner.forEach((a) => a.cancel());
    };
    const nod = setTimeout(stopp, 4000);
    spill()
      .catch(() => {})
      .finally(() => {
        clearTimeout(nod);
        if (ryddet) return; // effekten er ryddet (ny kjøring eller fjernet)
        kjorer.current = false;
        setOvergang(null);
      });
    return () => {
      ryddet = true;
      clearTimeout(nod);
      stopp();
    };
  }, [overgang, router]);

  if (!overgang) return null;
  return (
    <div ref={rot} className="so-rot" aria-hidden="true" style={bildevariabler()}>
      <div className="so-vind" />
      {overgang.blader.map((l, i) => (
        <span key={i} className="so-blad" style={{ width: l.str, height: l.str }}>
          <span className="kb-vend">
            <Bladsider farge={l.farge} blomst={l.blomst} />
          </span>
        </span>
      ))}
    </div>
  );
}
