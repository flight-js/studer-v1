"use client";

import { useEffect, useEffectEvent, useRef, useState, type ComponentProps } from "react";
import { storForbokstav } from "@/lib/escape/kart";
import grav from "../../../public/escape/grav/kart.json";
import salen from "../../../public/escape/salen/kart.json";
import huset from "../../../public/escape/huset/kart.json";
import kaffebar from "../../../public/escape/kaffebar/kart.json";
import type { Plantegning } from "./Plan";
import stil from "./Bildeplan.module.css";

type Punkt = { x: number; y: number };
type Snitt = { steder: Record<string, Punkt>; dorer: Record<string, Punkt>; rom?: Record<string, Punkt[]> };
const utsnitt = { grav, salen, huset, kaffebar };
const fil = (r: number, id: string) => (r > 1 ? `r${r}-` : "") + id;
const midt = { x: 0.5, y: 0.5 };

function sentrum(ramme?: Punkt[]) {
  if (!ramme?.length) return midt;
  return ramme.reduce((s, p) => ({ x: s.x + p.x / ramme.length, y: s.y + p.y / ramme.length }), { x: 0, y: 0 });
}

// Maks 2×, også på 3×-skjermer. Nettleseren velger kodek før nedlasting.
function Foto({ mappe, id, bakgrunn, klar, feil }: {
  mappe: string;
  id: string;
  bakgrunn?: boolean;
  klar?: (id: string) => void;
  feil?: (id: string) => void;
}) {
  const sti = `/escape/${mappe}/${id}`;
  const [webp, brukWebp] = useState(false);
  const aktiv = !!klar;
  const ref = useRef<HTMLImageElement>(null);
  const lastet = useEffectEvent((img: HTMLImageElement) => {
    if (!klar) return;
    if (!img.naturalWidth) {
      if (!webp && img.currentSrc.endsWith(".avif")) brukWebp(true);
      else feil?.(id);
      return;
    }
    const ferdig = () => { if (img.isConnected && img.naturalWidth) klar(id); };
    if (img.decode) void img.decode().then(ferdig, ferdig);
    else ferdig();
  });
  // Statisk HTML kan ha lastet bildet før React kobler til hendelsene.
  useEffect(() => {
    const img = ref.current;
    // Forrige bilde kan bli aktivt igjen mens det fortsatt tones ut.
    if (!img || !aktiv) return;
    const sjekk = () => lastet(img);
    if (img.complete && img.currentSrc) sjekk();
    img.addEventListener("load", sjekk);
    img.addEventListener("error", sjekk);
    return () => {
      img.removeEventListener("load", sjekk);
      img.removeEventListener("error", sjekk);
    };
  }, [aktiv, webp]);

  const liten = "(max-width: 480px), (max-height: 480px) and (max-width: 1023px)";
  // På brede skjermer kan bildet fylle 828 CSS-piksler selv ved 1× skjermtetthet.
  const bred = "(min-width: 1280px)";
  const kilde = (type: string) => `${sti}@1x.${type} 1x, ${sti}@2x.${type} 2x`;
  return (
    <picture hidden={bakgrunn} data-foto={id}>
      {!webp && <source type="image/avif" media={liten} srcSet={sti + "@1x.avif"} />}
      {!webp && <source type="image/avif" media={bred} srcSet={sti + "@2x.avif"} />}
      {!webp && <source type="image/avif" srcSet={kilde("avif")} />}
      <source type="image/webp" media={bred} srcSet={sti + "@2x.webp"} />
      <source type="image/webp" media="(min-width: 481px) and (min-height: 481px), (min-width: 1024px)" srcSet={kilde("webp")} />
      {/* WebKit kan starte en ekstra 2×-lasting før picture er montert hvis img har srcSet. */}
      <img alt="" className="absolute inset-0 h-full w-full" decoding="async" draggable={false}
        src={sti + "@1x.webp"} fetchPriority={bakgrunn ? "low" : "high"}
        ref={ref}
      />
    </picture>
  );
}

type Valg = ComponentProps<typeof Plantegning> & {
  reserve: React.ReactNode;
  onRom?: (rom: number) => void;
};

export function Bildeplan({ rom, kart, lampe, status, steder, lyst, etikett, klikkbar, onSted,
  morke, modus, beskrivelse, apne = 0, reserve, onRom }: Valg) {
  const bilder: Record<string, Snitt> = utsnitt[kart.id];
  const r = rom ?? 1;
  const plass = lampe && typeof lampe === "object" && "plass" in lampe && !lyst ? lampe.plass : null;
  const sted = `${r}-${plass}`;
  const [seRom, visRom] = useState("");
  const naer = plass !== null && sted !== seRom && !morke;
  const id = !rom ? "kart" : fil(r, morke ? "mork" : naer ? "sted-" + plass : apne >= r && !lyst ? "apen" : "rom");
  const [forrige, behold] = useState("");
  const [vist, vis] = useState("");
  const [feil, meldFeil] = useState("");
  const [treg, vent] = useState("");
  const flate = useRef<HTMLDivElement>(null);
  const [lett, settLett] = useState(false);
  // Mål første visning og første overgang. To lange bilder er nok til å velge direkte bytter.
  const maalt = useRef(false);
  const sistVist = useRef("");
  useEffect(() => {
    if (!vist) return;
    const byttet = sistVist.current && sistVist.current !== vist;
    sistVist.current = vist;
    if (maalt.current || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let sist = performance.now();
    let trege = 0;
    let antall = 0;
    let ramme = requestAnimationFrame(maal);
    function maal(t: number) {
      if (document.hidden) return;
      if (sist && t - sist > 45) trege++;
      sist = t;
      if (trege >= 2 || ++antall >= 9) {
        maalt.current = !!byttet || trege >= 2;
        if (trege >= 2) {
          settLett(true);
          behold("");
          flate.current?.querySelectorAll("picture").forEach((lag) => {
            lag.getAnimations?.().forEach((a) => a.cancel());
          });
        }
      } else ramme = requestAnimationFrame(maal);
    }
    return () => cancelAnimationFrame(ramme);
  }, [vist]);
  const klart = id === vist;
  const visReserve = !bilder[id] || (!klart && (feil === id || treg === id));

  // Vent på dekoding før bytte. Sene svar fra et tidligere stopp forkastes.
  useEffect(() => {
    if (klart) return;
    const t = setTimeout(() => vent(id), 380);
    return () => clearTimeout(t);
  }, [id, klart]);

  const snitt = bilder[id];
  if (!snitt) return reserve;
  const rombilde = bilder[fil(r, "rom")];
  const punkt = plass ? rombilde?.steder[plass] : null;
  const fokus = punkt ?? sentrum(bilder.kart.rom?.[r]);
  const nestePlass = steder.find((s) => s.rom === r && s.plass > (plass ?? 0));
  const neste = !rom ? "rom" : nestePlass && !morke ? fil(r, "sted-" + nestePlass.plass) : "";
  const nesteRom = rom && r < 4 && !morke ? fil(r + 1, "rom") : "";
  function bytt(ny: string) {
    const node = flate.current;
    if (!node || node.dataset.mal !== ny || node.dataset.vist === ny) return;
    const fra = node.dataset.vist;
    behold("");
    const lag = node.querySelector<HTMLElement>(`[data-foto="${ny}"]`);
    lag?.getAnimations?.().forEach((a) => a.cancel());
    vis(ny);
    vent("");
    meldFeil("");
    if (lett || !lag || !fra || !lag.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    behold(fra);
    const ut = node.querySelector<HTMLElement>(`[data-foto="${fra}"]`);
    ut?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 235, fill: "forwards" });
    const inn = lag.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 196, easing: "ease-out" });
    inn.onfinish = () => { if (node.dataset.vist === ny) behold(""); };
    const fraKart = fra === "kart";
    if (fraKart || fra.endsWith("rom")) {
      ut?.animate([{ transform: "none" }, { transform: `translate(${(0.5-fokus.x)*25}%, ${(0.5-fokus.y)*25}%) scale(1.23)` }],
        { duration: 245, easing: "ease-out" });
    }
    const lys = /(?:rom|mork|apen)$/.test(fra) && /(?:rom|mork|apen)$/.test(ny);
    const dx = (fokus.x - 0.5) * (fraKart ? 18 : 10);
    const dy = (fokus.y - 0.5) * 9;
    lag.animate([
      { transform: lys ? "none" : `translate3d(${dx}%,${dy}%,0) scale(${fraKart ? 0.88 : 1.12})` },
      { transform: "none" }
    ], { duration: fraKart ? 480 : 345, easing: "cubic-bezier(.22,.75,.23,1)" });
  }
  return (
    <div ref={flate} className={stil.scene} data-mal={id} data-vist={vist} data-klar={klart} data-lett={lett}>
      {visReserve && <div className="absolute inset-0 z-10 bg-natt">{reserve}</div>}
      {klart && forrige && forrige !== id && <Foto mappe={kart.id} key={forrige} id={forrige} />}
      {vist && !klart && <Foto mappe={kart.id} key={vist} id={vist} />}
      <Foto mappe={kart.id} key={id} id={id} klar={bytt} feil={meldFeil} />
      {klart && (
        <>
          {[neste, nesteRom].filter((v) => v && v !== id).map((v) => <Foto mappe={kart.id} key={"last-" + v} id={v} bakgrunn />)}
          <svg className="pointer-events-none absolute inset-0 size-full" role="img" aria-label={beskrivelse} viewBox="0 0 360 230">
            {modus === "fri" && <polyline points={steder.map(({rom, plass}) => {
              const p = snitt.steder[`${rom}-${plass}`];
              return p ? `${p.x*360},${p.y*230}` : "";
            }).join(" ")} stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 4" fill="none" className="text-lampe" />}
            {rom && !naer && steder.filter((s) => s.rom === rom).map((s) => {
              const k = `${r}-${s.plass}`;
              const p = snitt.steder[s.plass];
              if (!p || (morke && s.plass !== plass)) return null;
              const aktiv = s.plass === plass;
              return <g key={k} data-sted={k} transform={`translate(${p.x*360} ${p.y*230})`}>
                {aktiv && <circle r="16" className="stroke-lampe fill-none" />}
                <circle r="10" className={status?.[k] === "feil" ? "fill-natt stroke-red-400" : "fill-natt stroke-lampe"} strokeWidth="1.4" />
                <text y="3.8" textAnchor="middle" className="fill-lampe text-[11px] font-bold">{s.plass}</text>
              </g>;
            })}
            {naer && <g data-sted={sted} transform={`translate(${snitt.steder[plass].x*360} ${snitt.steder[plass].y*230})`}>
              <circle r="12" fill="none" className={stil.ring} stroke="currentColor" strokeWidth="2" />
            </g>}
          </svg>
          {klikkbar && plass && (!onRom || naer) && <button type="button" aria-label={onRom ? "Neste sted" : `Legg kortet ved ${etikett}`}
            className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lampe"
            onClick={() => onSted?.(r, plass)} />}
          {rom && !naer && onRom && kart.rom[rom-1].steder.map((s) => {
            const p = snitt.steder[s.plass];
            return <button key={s.plass} type="button" className={stil.rom} style={{ left: p.x*100+"%", top: p.y*100+"%" }}
              aria-label={storForbokstav(s.navn)} onClick={() => { visRom(""); onSted?.(rom, s.plass); }} />;
          })}
          {!rom && kart.rom.map((a) => {
            const p = sentrum(snitt.rom?.[a.nr]);
            const merkelapp = { left: p.x*100+"%", top: p.y*100+"%" };
            return onRom ? <button key={a.nr} type="button" className={stil.rom} style={merkelapp}
              aria-label={a.navn} onClick={() => onRom(a.nr)}><span>{a.nr}</span></button>
              : <div key={a.nr} className={stil.rom} style={merkelapp}><span>{a.nr}</span></div>;
          })}
          {etikett && <div className={stil.navn}>
            <svg width="16" height="19" viewBox="0 0 16 20" aria-hidden="true">
              <path fill="currentColor" d="M7 0c3 7-4 6-3 11L2 8C0 14 3 18 8 18c7 0 9-8 3-13l-.4 4C11 4 9 2 7 0Z" />
              <path fill="white" d="M8 10q-6 8 0 8t0-8" />
            </svg>{storForbokstav(etikett)}
          </div>}
          {rom && plass && !morke && <button type="button" className={stil.mini} aria-label={naer ? "Vis hele rommet" : "Vis nærbilde"}
            onClick={() => visRom(naer ? sted : "")}>
            <svg width="49" height="33" viewBox="0 0 360 230" aria-hidden="true">
              {kart.rom.map(({ nr, omrade: a }) => <rect key={nr} x={a.x} y={a.y} width={a.b} height={a.h}
                stroke="currentColor" strokeWidth="8" fill={nr === rom ? "currentColor" : "none"} opacity={nr === rom ? 1 : .6} />)}
            </svg>
          </button>}
        </>
      )}
    </div>
  );
}
