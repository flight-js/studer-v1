"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bladbilder, nyVending, tilfeldig, vend, type Vending } from "@/lib/kirsebaer";

// Fallende kirsebærblomster (sakura) over hele siden mens temaet Sakura er i
// bruk (data-premium="sakura" på <html>, se PremiumTema og globals.css).
//
// Hvert blad er et lite element som animeres med WAAPI på transform (fallet på
// .kb-fall, vendingen på .kb-vend), med faste tall. Da er det skjermkortet som
// flytter bladene, ikke JavaScript – de faller like jevnt mens appen bytter
// side, henter data eller tegner lange lister. Bladet vender seg om sin egen akse (står på kant et
// øyeblikk) og glir sideveis når det står på kant; forsiden er rosa, baksiden
// blekere.
//
// Tre lag: fjerne (små, sakte, svake), midtre og noen få nære. Antallet følger
// skjermflaten. Nettleseren stopper animasjonene når fanen er skjult, og ved
// redusert bevegelse står bladene stille der de er (ett stillbilde).

const LAG = [
  { andel: 12, str: [9, 13], fall: [38, 56], alfa: [0.28, 0.42], blomst: 0.15 },
  { andel: 14, str: [13, 20], fall: [22, 34], alfa: [0.5, 0.8], blomst: 0.2 },
  { andel: 4, str: [22, 30], fall: [14, 20], alfa: [0.55, 0.85], blomst: 0.12 },
] as const;

type Regnblad = {
  x: number; // prosent av bredden
  str: number;
  fall: number; // sekunder fra over toppen til under bunnen
  forsink: number; // negativ, så bladene er spredt over skjermen fra start
  drift: number; // px sideveis i løpet av fallet
  alfa: number;
  blomst: boolean;
  farge: number;
  vending: Vending;
  retning: 1 | -1;
};

function lagRegn(k: number): Regnblad[] {
  // Fjerne først i lista, så de nære ligger over.
  return LAG.flatMap((lag) =>
    Array.from({ length: Math.max(1, Math.round(lag.andel * k)) }, () => {
      const blomst = Math.random() < lag.blomst;
      const fall = tilfeldig(lag.fall[0], lag.fall[1]);
      return {
        x: tilfeldig(-3, 100),
        str: tilfeldig(lag.str[0], lag.str[1]) * (blomst ? 1.5 : 1),
        fall,
        forsink: -tilfeldig(0, fall),
        drift: tilfeldig(60, 220),
        alfa: tilfeldig(lag.alfa[0], lag.alfa[1]),
        blomst,
        farge: Math.floor(Math.random() * 4),
        vending: nyVending(),
        retning: Math.random() < 0.5 ? -1 : 1,
      };
    })
  );
}

// Bildene som CSS-variabler på beholderen, så de lange data-URL-ene står én
// gang i siden og ikke på hvert blad.
export function bildevariabler(): React.CSSProperties {
  const v: Record<string, string> = {};
  bladbilder().forEach((f, i) => {
    v[`--kb-${i}-blad-f`] = `url("${f.blad.forside}")`;
    v[`--kb-${i}-blad-b`] = `url("${f.blad.bakside}")`;
    v[`--kb-${i}-blomst-f`] = `url("${f.blomst.forside}")`;
    v[`--kb-${i}-blomst-b`] = `url("${f.blomst.bakside}")`;
  });
  return v as React.CSSProperties;
}

// Ett blad med forside og bakside (backface-visibility i CSS).
export function Bladsider({ farge, blomst }: { farge: number; blomst: boolean }) {
  const type = blomst ? "blomst" : "blad";
  return (
    <>
      <span className="kb-side" style={{ backgroundImage: `var(--kb-${farge}-${type}-f)` }} />
      <span className="kb-side kb-bak" style={{ backgroundImage: `var(--kb-${farge}-${type}-b)` }} />
    </>
  );
}

export function Kirsebaerregn() {
  const [aktiv, setAktiv] = useState(false);

  // Følg temaet på <html> – det settes både av skriptet i <head>, av
  // PremiumTema og når eleven bytter tema.
  useEffect(() => {
    const html = document.documentElement;
    const sjekk = () => setAktiv(html.dataset.premium === "sakura");
    sjekk();
    const mo = new MutationObserver(sjekk);
    mo.observe(html, { attributes: true, attributeFilter: ["data-premium"] });
    return () => mo.disconnect();
  }, []);

  return aktiv ? <Regn /> : null;
}

function Regn() {
  const [regn, setRegn] = useState<{ blader: Regnblad[]; bilder: React.CSSProperties } | null>(null);
  const rot = useRef<HTMLDivElement>(null);

  // Bladene lages på nytt bare når bredden endres – ikke når adresselinja på
  // mobilen trekker seg inn mens man ruller.
  useEffect(() => {
    let bredde = 0;
    const bygg = () => {
      const b = window.innerWidth;
      const h = window.innerHeight;
      if (!b || !h || b === bredde) return;
      bredde = b;
      const k = Math.min(Math.max(Math.sqrt((b * h) / (1440 * 900)), 0.5), 1.3);
      setRegn({ blader: lagRegn(k), bilder: bildevariabler() });
    };
    bygg();
    const ro = new ResizeObserver(bygg);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, []);

  // Start fallet og vendingen for hvert blad. Ved redusert bevegelse står de
  // stille et sted i fallet (ett stillbilde).
  useLayoutEffect(() => {
    const el = rot.current;
    if (!regn || !el) return;
    const rolig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animasjoner: Animation[] = [];
    el.querySelectorAll<HTMLElement>(".kb-fall").forEach((node, i) => {
      const l = regn.blader[i];
      if (!l) return;
      const fra = "translate3d(0px, -14vh, 0px)";
      const til = `translate3d(${l.drift.toFixed(1)}px, 114vh, 0px)`;
      if (rolig) {
        const andel = -l.forsink / l.fall;
        node.style.transform = `translate3d(${(l.drift * andel).toFixed(1)}px, ${(-14 + 128 * andel).toFixed(1)}vh, 0px)`;
      } else {
        animasjoner.push(
          node.animate([{ transform: fra }, { transform: til }], {
            duration: l.fall * 1000,
            delay: l.forsink * 1000,
            iterations: Infinity,
            easing: "linear",
          })
        );
      }
      const v = node.firstElementChild && vend(node.firstElementChild, l.vending, l.retning, rolig);
      if (v) animasjoner.push(v);
    });
    return () => animasjoner.forEach((a) => a.cancel());
  }, [regn]);

  if (!regn) return null;
  return (
    <div ref={rot} aria-hidden="true" className="kb-regn" style={regn.bilder}>
      {regn.blader.map((l, i) => (
        <span key={i} className="kb-fall" style={{ left: `${l.x}%`, width: l.str, height: l.str, opacity: l.alfa }}>
          <span className="kb-vend">
            <Bladsider farge={l.farge} blomst={l.blomst} />
          </span>
        </span>
      ))}
    </div>
  );
}
