"use client";

// Visningene av tankekartet (tilstanden og forklaringskortet ligger i
// components/Tankekart.tsx):
// - Kartvisning: store skjermer. Roten i midten og grenene rundt som på en
//   klokke – første halvdel på høyre side ovenfra, resten på venstre side
//   nedenfra. Linjene tegnes i en SVG ut fra hvor nodene faktisk havnet.
// - Listevisning: mobil og nettbrett. Én fargekant per gren.
// - Utskrift: en ryddig oversikt med alle forklaringene (bare på papir).
//
// Alle nodene er treeitem i ett flatt tre (aria-level/-setsize/-posinset),
// i leserekkefølge i DOM-en, så skjermlesere og piltaster går gren for gren
// uansett hvilken side grenen står på.

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Check, ChevronRight } from "@/components/icons";
import type { Kart, Node } from "@/lib/tankekart";

export type Merke = "kan" | "ikke";

export type Test = {
  omfang: string; // "alle", en gren-id eller "igjen" (de eleven ikke kunne)
  ider: string[]; // bladene som skal hentes fram, i leserekkefølge
  vist: Set<string>; // de eleven har snudd
  svar: Map<string, Merke>;
  aktiv: string | null; // bladet eleven står på nå
  hint: boolean;
};

export type Tk = {
  kart: Kart;
  valgt: string | null;
  fokus: string;
  visForklaringer: boolean;
  test: Test | null;
  apen: (id: string) => boolean;
  dempet: (id: string) => boolean;
  treff: (id: string) => boolean;
  merke: (id: string) => Merke | undefined;
  skjult: (id: string) => boolean;
  velg: (id: string) => void;
  lukk: () => void;
  veksle: (id: string) => void;
  tast: (e: KeyboardEvent, id: string) => void;
  settFokus: (id: string) => void;
  ref: (id: string) => (el: HTMLElement | null) => void;
  element: (id: string) => HTMLElement | undefined;
};

export const TkKontekst = createContext<Tk | null>(null);

function useTk() {
  const c = useContext(TkKontekst);
  if (!c) throw new Error("Tankekartvisningene må ligge inne i <Tankekart>");
  return c;
}

export const farge = (n: Node) => (n.gren < 0 ? "var(--foreground)" : `var(--tk-${n.gren % 8})`);

const stil = (s: Record<string, string | number | undefined>) => s as CSSProperties;

// Felles for alle noder: treeitem-egenskapene, tastatur og tilstand.
function useNode(id: string) {
  const c = useTk();
  const n = c.kart.noder.get(id)!;
  const forelder = n.forelder ? c.kart.noder.get(n.forelder)! : null;
  const sosken = forelder ? forelder.barn : [id];
  const nr = sosken.indexOf(id) + 1;
  const skjult = c.skjult(id);
  const harBarn = n.barn.length > 0;
  const props = {
    ref: c.ref(id),
    role: "treeitem",
    tabIndex: c.fokus === id ? 0 : -1,
    "aria-level": n.dybde + 1,
    "aria-setsize": sosken.length,
    "aria-posinset": nr,
    "aria-expanded": harBarn ? c.apen(id) : undefined,
    "aria-selected": c.valgt === id || c.test?.aktiv === id,
    "aria-label": skjult ? `Skjult punkt ${nr} av ${sosken.length} under ${forelder?.label}` : undefined,
    onClick: (e: MouseEvent) => {
      e.stopPropagation();
      c.velg(id);
    },
    onKeyDown: (e: KeyboardEvent) => c.tast(e, id),
    onFocus: () => c.settFokus(id),
  };
  return {
    c,
    n,
    props,
    skjult,
    harBarn,
    svar: c.test?.svar.get(id),
    merke: c.test ? undefined : c.merke(id),
    dempet: c.dempet(id),
    treff: c.treff(id),
  };
}

export function Forklaringstekst({ n, className }: { n: Node; className?: string }) {
  if (!n.forklaringer.length) return null;
  return (
    <span className={className}>
      {n.forklaringer.map((f, i) => (
        <span key={i} className="block">
          {f.begrep && <span className="font-semibold">{f.begrep}: </span>}
          {f.tekst}
        </span>
      ))}
    </span>
  );
}

function Merkeikon({ merke, className = "" }: { merke: Merke; className?: string }) {
  return merke === "kan" ? (
    <span
      role="img"
      aria-label="Du kan dette"
      className={`size-[18px] rounded-full bg-success text-white grid place-items-center shadow-sm ${className}`}
    >
      <Check size={11} />
    </span>
  ) : (
    <span role="img" aria-label="Ikke ennå" className={`size-3 rounded-full bg-merke-dark ring-2 ring-surface ${className}`} />
  );
}

const svarKlasse = (svar?: Merke) => (svar === "kan" ? "tk-kan" : svar === "ikke" ? "tk-ikke" : "");

// Kartvisning ------------------------------------------------------------------

function Rot() {
  const c = useTk();
  const { n, props, treff } = useNode(c.kart.rot);
  return (
    <div
      {...props}
      className={`tk-node tk-inn relative max-w-[15rem] rounded-[1.35rem] bg-foreground text-background px-6 py-5 text-center shadow-lift ${treff ? "tk-treff" : ""}`}
      style={stil({ "--g": "var(--foreground)" })}
    >
      <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">Tankekart</span>
      <span className="mt-1.5 block font-display text-[1.6rem] font-semibold leading-[1.08] tracking-[-0.01em] text-balance hyphens-auto" lang="nb">
        {n.label}
      </span>
    </div>
  );
}

// Den lille knuten der kvistene går ut: tallet på punkter når grenen er
// foldet sammen. Bare for mus og berøring – tastaturet bruker piltastene.
function Fold({ id, antall, side }: { id: string; antall: number; side: "h" | "v" }) {
  const c = useTk();
  const apen = c.apen(id);
  return (
    <span
      role="presentation"
      title={apen ? "Fold sammen" : "Fold ut"}
      onClick={(e) => {
        e.stopPropagation();
        c.veksle(id);
      }}
      className={`absolute top-1/2 -translate-y-1/2 ${side === "v" ? "-left-3" : "-right-3"} min-w-6 h-6 px-1 rounded-full border-[1.5px] bg-surface grid place-items-center text-[11px] font-bold tabular-nums leading-none transition-transform duration-150 hover:scale-110`}
      style={{ borderColor: "var(--g)", color: "var(--g)" }}
    >
      {apen ? "–" : antall}
    </span>
  );
}

function GrenNode({ id, side }: { id: string; side: "h" | "v" }) {
  const { c, n, props, harBarn, dempet, treff } = useNode(id);
  const v = side === "v";
  return (
    <div
      {...props}
      className={`tk-node tk-gren tk-inn relative flex items-center gap-2.5 max-w-[14rem] rounded-2xl py-2 ${
        v ? "flex-row-reverse text-right pl-5 pr-2" : "pl-2 pr-5"
      } ${dempet ? "tk-dempet" : ""} ${treff ? "tk-treff" : ""}`}
      style={stil({ "--g": farge(n), "--i": n.gren })}
    >
      <span className="tk-nummer shrink-0 size-6 rounded-full grid place-items-center text-xs font-bold tabular-nums">{n.gren + 1}</span>
      <span className="min-w-0 flex flex-col gap-0.5">
        <span className="text-[15px] font-semibold leading-snug">{n.label}</span>
        {c.visForklaringer && <Forklaringstekst n={n} className="text-xs font-normal text-muted leading-snug" />}
      </span>
      {harBarn && <Fold id={id} antall={n.barn.length} side={side} />}
    </div>
  );
}

function BladNode({ id, side }: { id: string; side: "h" | "v" }) {
  const { c, n, props, skjult, harBarn, svar, merke, dempet, treff } = useNode(id);
  const v = side === "v";
  return (
    <div
      {...props}
      className={`tk-node tk-blad tk-inn relative rounded-xl px-3 py-1.5 max-w-[15.5rem] ${v ? "tk-blad-v text-right" : ""} ${
        skjult ? "tk-skjult" : svarKlasse(svar)
      } ${dempet ? "tk-dempet" : ""} ${treff ? "tk-treff" : ""}`}
      style={stil({ "--g": farge(n), "--i": n.gren + 0.6 })}
    >
      {skjult ? (
        <span aria-hidden="true" className="block w-20 text-center font-display text-lg font-semibold leading-6" style={{ color: "var(--g)" }}>
          ?
        </span>
      ) : (
        <span className="flex flex-col gap-0.5">
          <span className="text-[14.5px] font-medium leading-snug">{n.label}</span>
          {c.visForklaringer && <Forklaringstekst n={n} className="text-xs text-muted leading-snug" />}
        </span>
      )}
      {merke && <Merkeikon merke={merke} className={`absolute -top-2 ${v ? "-left-2" : "-right-2"}`} />}
      {harBarn && <Fold id={id} antall={n.barn.length} side={side} />}
    </div>
  );
}

function Gren({ id, side }: { id: string; side: "h" | "v" }) {
  const c = useTk();
  const n = c.kart.noder.get(id)!;
  const barn = c.apen(id) ? n.barn : [];
  return (
    <div className={`flex items-center ${side === "v" ? "flex-row-reverse" : ""} ${n.dybde === 1 ? "gap-12" : "gap-9"}`}>
      {n.dybde === 1 ? <GrenNode id={id} side={side} /> : <BladNode id={id} side={side} />}
      {barn.length > 0 && (
        <div className={`flex flex-col gap-2 ${side === "v" ? "items-end" : "items-start"}`}>
          {barn.map((b) => (
            <Gren key={b} id={b} side={side} />
          ))}
        </div>
      )}
    </div>
  );
}

type Linje = { id: string; d: string; stamme: boolean; gren: number };

// Plassering i forhold til kartet, uten transformasjoner (skaleringen av
// kartet og inn-animasjonene påvirker ikke offset-verdiene).
function pos(el: HTMLElement, kart: HTMLElement) {
  let x = 0;
  let y = 0;
  let e: HTMLElement | null = el;
  while (e && e !== kart) {
    x += e.offsetLeft;
    y += e.offsetTop;
    e = e.offsetParent as HTMLElement | null;
  }
  return { x, y, b: el.offsetWidth, h: el.offsetHeight };
}

// Stammen fra roten smalner av mot grenen (fylt form, ikke strek).
function stamme(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) {
  const dx = (x1 - x0) * 0.55;
  const a = x0 + dx;
  const b = x1 - dx;
  return `M${x0},${y0 - w0}C${a},${y0 - w0} ${b},${y1 - w1} ${x1},${y1 - w1}L${x1},${y1 + w1}C${b},${y1 + w1} ${a},${y0 + w0} ${x0},${y0 + w0}Z`;
}

function kvist(x0: number, y0: number, x1: number, y1: number) {
  const dx = (x1 - x0) * 0.5;
  return `M${x0},${y0}C${x0 + dx},${y0} ${x1 - dx},${y1} ${x1},${y1}`;
}

const rund = (t: number) => Math.round(t * 10) / 10;

export function Kartvisning({ etikett }: { etikett: string }) {
  const c = useTk();
  const { kart, element } = c;
  const k = Math.ceil(kart.grener.length / 2);
  const hoyre = kart.grener.slice(0, k);
  const venstre = kart.grener.slice(k);
  const ytre = useRef<HTMLDivElement>(null);
  const indre = useRef<HTMLDivElement>(null);
  const [tegning, setTegning] = useState<{ linjer: Linje[]; b: number; h: number; skala: number }>({
    linjer: [],
    b: 0,
    h: 0,
    skala: 1,
  });

  const mal = useCallback(() => {
    const inn = indre.current;
    const ut = ytre.current;
    const rotEl = element(kart.rot);
    if (!inn || !ut || !rotEl) return;
    const R = pos(rotEl, inn);
    const linjer: Linje[] = [];
    for (const n of kart.noder.values()) {
      if (!n.forelder) continue;
      const el = element(n.id);
      const forelderEl = element(n.forelder);
      if (!el || !forelderEl) continue;
      const C = pos(el, inn);
      const v = n.gren >= k;
      const y1 = C.y + C.h / 2;
      if (n.dybde === 1) {
        const x0 = v ? R.x + 12 : R.x + R.b - 12;
        const y0 = Math.min(Math.max(y1, R.y + 18), R.y + R.h - 18);
        const x1 = v ? C.x + C.b - 8 : C.x + 8;
        linjer.push({ id: n.id, gren: n.gren, stamme: true, d: stamme(rund(x0), rund(y0), rund(x1), rund(y1), 4, 1.25) });
      } else {
        const P = pos(forelderEl, inn);
        const x0 = v ? P.x : P.x + P.b;
        const x1 = v ? C.x + C.b : C.x;
        linjer.push({ id: n.id, gren: n.gren, stamme: false, d: kvist(rund(x0), rund(P.y + P.h / 2), rund(x1), rund(y1)) });
      }
    }
    const b = inn.offsetWidth;
    const h = inn.offsetHeight;
    // Skaler ned til det får plass; blir det for smått, ruller kartet heller sidelengs.
    let skala = b > ut.clientWidth ? ut.clientWidth / b : 1;
    if (skala < 0.62) skala = 1;
    skala = Math.round(skala * 1000) / 1000;
    setTegning((g) => {
      const ny = { linjer, b, h, skala };
      return JSON.stringify(g) === JSON.stringify(ny) ? g : ny;
    });
  }, [element, kart, k]);

  // Mål etter hver endring (folding, søk, forklaringer, testen) – setTegning
  // gjør ingenting når linjene er like – og når størrelsen eller skriften endres.
  useLayoutEffect(() => mal());
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => mal());
    if (indre.current) ro.observe(indre.current);
    if (ytre.current) ro.observe(ytre.current);
    let aktiv = true;
    document.fonts?.ready.then(() => aktiv && mal());
    return () => {
      aktiv = false;
      ro.disconnect();
    };
  }, [mal]);

  const { linjer, b, h, skala } = tegning;
  const skalert = skala < 1;

  return (
    <div ref={ytre} className={skalert ? "overflow-hidden" : "overflow-x-auto"} style={skalert ? { height: h * skala } : undefined}>
      <div
        ref={indre}
        role="tree"
        aria-label={etikett}
        onClick={c.lukk}
        className={`relative grid grid-cols-[1fr_auto_1fr] items-center gap-x-14 w-max px-6 py-8 ${skalert ? "" : "mx-auto"}`}
        style={skalert ? { transform: `scale(${skala})`, transformOrigin: "0 0" } : undefined}
      >
        <svg aria-hidden="true" className="tk-linjer absolute inset-0 overflow-visible pointer-events-none" width={b} height={h}>
          {kart.grener.map((g) => {
            const n = kart.noder.get(g)!;
            return (
              <g key={g} className={c.dempet(g) ? "tk-dempet" : ""} style={stil({ "--i": n.gren })}>
                {linjer
                  .filter((l) => l.gren === n.gren)
                  .map((l) =>
                    l.stamme ? (
                      <path key={l.id} d={l.d} className="tk-stamme" style={{ fill: farge(n), opacity: 0.85 }} />
                    ) : (
                      <path
                        key={l.id}
                        d={l.d}
                        pathLength={1}
                        className="tk-kvist"
                        style={{ stroke: farge(n), fill: "none", strokeWidth: 1.75, strokeLinecap: "round", opacity: 0.55 }}
                      />
                    )
                  )}
              </g>
            );
          })}
        </svg>
        <div className="col-start-2 row-start-1">
          <Rot />
        </div>
        <div className="col-start-3 row-start-1 flex flex-col items-start gap-6">
          {hoyre.map((g) => (
            <Gren key={g} id={g} side="h" />
          ))}
        </div>
        <div className="col-start-1 row-start-1 flex flex-col-reverse items-end gap-6">
          {venstre.map((g) => (
            <Gren key={g} id={g} side="v" />
          ))}
        </div>
      </div>
    </div>
  );
}

// Listevisning --------------------------------------------------------------------

function ListeRot() {
  const c = useTk();
  const { n, props, treff } = useNode(c.kart.rot);
  const blader = c.kart.rekkefolge.filter((id) => c.kart.noder.get(id)!.dybde >= 2).length;
  return (
    <div
      {...props}
      className={`tk-node tk-inn rounded-2xl bg-foreground text-background px-5 py-4 ${treff ? "tk-treff" : ""}`}
      style={stil({ "--g": "var(--foreground)" })}
    >
      <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">Tankekart</span>
      <span className="mt-1 block font-display text-2xl font-semibold leading-tight text-balance hyphens-auto" lang="nb">
        {n.label}
      </span>
      <span className="mt-1 block text-sm opacity-70">
        {c.kart.grener.length} grener{blader > 0 && ` · ${blader} punkter`}
      </span>
    </div>
  );
}

function ListeGren({ id }: { id: string }) {
  const { c, n, props, harBarn, dempet, treff } = useNode(id);
  const apen = c.apen(id);
  return (
    <div
      className={`tk-inn rounded-2xl border border-border bg-surface overflow-hidden transition-opacity duration-200 ${dempet ? "tk-dempet" : ""}`}
      style={stil({ "--g": farge(n), "--i": n.gren, borderLeft: "4px solid var(--g)" })}
    >
      <div {...props} className={`tk-node tk-rad flex items-center gap-3 pl-3 pr-1.5 py-1.5 min-h-12 ${treff ? "tk-treff" : ""}`}>
        <span className="tk-nummer shrink-0 size-6 rounded-full grid place-items-center text-xs font-bold tabular-nums">{n.gren + 1}</span>
        <span className="flex-1 min-w-0 py-1">
          <span className="block text-[15px] font-semibold leading-snug">{n.label}</span>
          {c.visForklaringer && <Forklaringstekst n={n} className="block text-sm text-muted leading-snug mt-0.5" />}
        </span>
        {harBarn && (
          <span
            role="presentation"
            title={apen ? "Fold sammen" : "Fold ut"}
            onClick={(e) => {
              e.stopPropagation();
              c.veksle(id);
            }}
            className="shrink-0 h-10 min-w-10 px-2 rounded-xl grid place-items-center text-muted"
          >
            {apen ? (
              <ChevronRight size={18} className="rotate-90" />
            ) : (
              <span className="text-xs font-bold tabular-nums" style={{ color: "var(--g)" }}>
                +{n.barn.length}
              </span>
            )}
          </span>
        )}
      </div>
      {harBarn && apen && (
        <div className="pb-2">
          {n.barn.map((b) => (
            <ListeBlad key={b} id={b} />
          ))}
        </div>
      )}
    </div>
  );
}

function ListeBlad({ id }: { id: string }) {
  const { c, n, props, skjult, svar, merke, treff, dempet } = useNode(id);
  return (
    <>
      <div
        {...props}
        className={`tk-node tk-rad flex items-start gap-3 py-2 pr-4 min-h-11 ${n.dybde > 2 ? "pl-14" : "pl-11"} ${svarKlasse(skjult ? undefined : svar)} ${
          treff ? "tk-treff" : ""
        } ${dempet ? "tk-dempet" : ""}`}
        style={stil({ "--g": farge(n) })}
      >
        <span aria-hidden="true" className="mt-[7px] size-2 shrink-0 rounded-full" style={{ background: "var(--g)" }} />
        {skjult ? (
          <span aria-hidden="true" className="tk-skjult rounded-lg px-4 font-display font-semibold leading-6" style={{ color: "var(--g)" }}>
            ?
          </span>
        ) : (
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-medium leading-snug">{n.label}</span>
            {c.visForklaringer && <Forklaringstekst n={n} className="block text-sm text-muted leading-snug mt-0.5" />}
          </span>
        )}
        {merke && <Merkeikon merke={merke} className="mt-0.5 shrink-0" />}
      </div>
      {c.apen(id) && n.barn.map((b) => <ListeBlad key={b} id={b} />)}
    </>
  );
}

export function Listevisning({ etikett }: { etikett: string }) {
  const c = useTk();
  return (
    <div role="tree" aria-label={etikett} className="flex flex-col gap-3">
      <ListeRot />
      {c.kart.grener.map((g) => (
        <ListeGren key={g} id={g} />
      ))}
    </div>
  );
}

// Utskrift ------------------------------------------------------------------------

function Utskriftspunkt({ id }: { id: string }) {
  const c = useTk();
  const n = c.kart.noder.get(id)!;
  return (
    <li className="text-[12.5px] leading-snug">
      <span className="font-semibold">{n.label}</span>
      {n.forklaringer.length > 0 && <> – {n.forklaringer.map((f) => (f.begrep ? `${f.begrep}: ` : "") + f.tekst).join(" ")}</>}
      {n.barn.length > 0 && (
        <ul className="pl-4 mt-0.5 flex flex-col gap-0.5">
          {n.barn.map((b) => (
            <Utskriftspunkt key={b} id={b} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function Utskrift({ intro }: { intro?: string }) {
  const c = useTk();
  const rot = c.kart.noder.get(c.kart.rot)!;
  return (
    <div className="tk-utskrift hidden print:block">
      <h2 className="font-display text-2xl font-semibold">Tankekart: {rot.label}</h2>
      {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
      <div className="mt-5 columns-2 gap-8">
        {c.kart.grener.map((g) => {
          const n = c.kart.noder.get(g)!;
          return (
            <section key={g} className="break-inside-avoid mb-5 pl-3" style={{ borderLeft: `3px solid ${farge(n)}` }}>
              <h3 className="text-[14px] font-semibold">
                {n.gren + 1}. {n.label}
              </h3>
              <Forklaringstekst n={n} className="block text-[12.5px] text-muted leading-snug" />
              {n.barn.length > 0 && (
                <ul className="mt-1.5 flex flex-col gap-1">
                  {n.barn.map((b) => (
                    <Utskriftspunkt key={b} id={b} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
