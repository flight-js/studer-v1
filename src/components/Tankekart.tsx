"use client";

// Tankekartet i sammendraget (Premium): hele temaet på ett blikk. Trykk på et
// punkt for forklaringen, finn i kartet, fold grener, merk det du kan og test
// deg selv gren for gren (hent fram først, snu etterpå). Forklaringene kommer
// fra lib/tankekart.ts, visningene fra components/tankekart/visninger.tsx.
// Merkene («kan» / «ikke ennå») lagres på enheten, per tema.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { sporAi } from "@/components/AiHjelp";
import { Chat, Check, ChevronLeft, ChevronRight, Close, Lyspare, Repeat, Skriver, Sok } from "@/components/icons";
import {
  farge,
  Forklaringstekst,
  Kartvisning,
  Listevisning,
  TkKontekst,
  Utskrift,
  type Merke,
  type Test,
  type Tk,
} from "@/components/tankekart/visninger";
import type { Kart, Node } from "@/lib/tankekart";

const BRED = "(min-width: 1024px)";

function useBred() {
  return useSyncExternalStore(
    (varsle) => {
      const m = window.matchMedia(BRED);
      m.addEventListener("change", varsle);
      return () => m.removeEventListener("change", varsle);
    },
    () => window.matchMedia(BRED).matches,
    () => true
  );
}

// Merker og valg lagres på enheten. Går ikke localStorage (privat modus,
// full lagring), gjelder de bare til siden lukkes.
const reserve = new Map<string, string>();
const LAGRET = "studer:tankekart-lagret";

function les(nokkel: string) {
  try {
    return window.localStorage.getItem(nokkel);
  } catch {
    return reserve.get(nokkel) ?? null;
  }
}

function lytt(varsle: () => void) {
  window.addEventListener("storage", varsle);
  window.addEventListener(LAGRET, varsle);
  return () => {
    window.removeEventListener("storage", varsle);
    window.removeEventListener(LAGRET, varsle);
  };
}

function tolk<T>(raa: string | null, start: T): T {
  if (raa == null) return start;
  try {
    return JSON.parse(raa) as T;
  } catch {
    return start;
  }
}

function useLagret<T>(nokkel: string, start: T) {
  const raa = useSyncExternalStore(lytt, () => les(nokkel), () => null);
  const sett = (ny: T | ((forrige: T) => T)) => {
    const verdi = typeof ny === "function" ? (ny as (forrige: T) => T)(tolk(les(nokkel), start)) : ny;
    const tekst = JSON.stringify(verdi);
    try {
      window.localStorage.setItem(nokkel, tekst);
    } catch {
      reserve.set(nokkel, tekst);
    }
    window.dispatchEvent(new Event(LAGRET));
  };
  return [tolk(raa, start), sett] as const;
}

const roligBevegelse = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hintet er forklaringen uten ordene fra selve svaret.
function utenSvaret(tekst: string, svar: string) {
  const ord = svar
    .split(/[^\p{L}\p{N}]+/u)
    .filter((o) => o.length >= 4)
    .map((o) => o.slice(0, 5).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!ord.length) return tekst;
  return tekst.replace(new RegExp(`(?<![\\p{L}])(${ord.join("|")})[\\p{L}\\p{N}-]*`, "giu"), "…");
}

type Props = { kart: Kart; temaId: string; temaNavn: string; intro?: string };

export function Tankekart({ kart, temaId, temaNavn, intro }: Props) {
  const bred = useBred();
  const { noder } = kart;
  const [valgt, setValgt] = useState<string | null>(null);
  const [fokus, setFokus] = useState(kart.rot);
  const [lukket, setLukket] = useState<ReadonlySet<string>>(() => new Set());
  const [sok, setSok] = useState("");
  const [visForklaringer, setVisForklaringer] = useLagret("studer:tankekart:forklaringer", false);
  const [merker, setMerker] = useLagret<Record<string, Merke>>(`studer:tankekart:${temaId}`, {});
  const [test, setTest] = useState<Test | null>(null);
  const elementer = useRef(new Map<string, HTMLElement>());

  const ref = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) elementer.current.set(id, el);
      else elementer.current.delete(id);
    },
    []
  );
  const element = useCallback((id: string) => elementer.current.get(id), []);

  const forfedre = useCallback(
    (ider: Iterable<string>) => {
      const s = new Set<string>();
      for (const id of ider) {
        let p = noder.get(id)?.forelder ?? null;
        while (p) {
          s.add(p);
          p = noder.get(p)!.forelder;
        }
      }
      return s;
    },
    [noder]
  );

  const blader = useMemo(() => kart.rekkefolge.filter((id) => noder.get(id)!.dybde >= 2), [kart, noder]);

  const q = sok.trim().toLowerCase();
  const treffSett = useMemo(() => {
    if (!q) return null;
    const s = new Set<string>();
    for (const n of noder.values()) {
      if (n.dybde === 0) continue;
      const tekst = [n.label, ...n.forklaringer.flatMap((f) => [f.tekst, f.begrep ?? ""])].join(" ").toLowerCase();
      if (tekst.includes(q)) s.add(n.id);
    }
    return s;
  }, [q, noder]);
  const treffSti = useMemo(() => (treffSett ? forfedre(treffSett) : null), [treffSett, forfedre]);
  const testSett = useMemo(() => (test ? new Set(test.ider) : null), [test]);
  const testSti = useMemo(() => (test ? forfedre(test.ider) : null), [test, forfedre]);

  const apen = useCallback(
    (id: string) => !lukket.has(id) || !!treffSti?.has(id) || !!testSti?.has(id),
    [lukket, treffSti, testSti]
  );

  const synlige = useMemo(
    () =>
      kart.rekkefolge.filter((id) => {
        let p = noder.get(id)!.forelder;
        while (p) {
          if (!apen(p)) return false;
          p = noder.get(p)!.forelder;
        }
        return true;
      }),
    [kart, noder, apen]
  );

  const nokkel = (n: Node) => (n.forelder && n.dybde >= 2 ? `${noder.get(n.forelder)!.label}›${n.label}` : n.label);
  const merke = (id: string) => merker[nokkel(noder.get(id)!)];

  const rullTil = (id: string) =>
    requestAnimationFrame(() =>
      elementer.current.get(id)?.scrollIntoView({ block: "nearest", behavior: roligBevegelse() ? "auto" : "smooth" })
    );

  const apneTil = (id: string) =>
    setLukket((s) => {
      const ny = new Set(s);
      for (const a of forfedre([id])) ny.delete(a);
      return ny;
    });

  const velg = (id: string) => {
    setFokus(id);
    if (test) {
      if (testSett!.has(id)) setTest((t) => t && { ...t, aktiv: id, vist: new Set(t.vist).add(id), hint: false });
      return;
    }
    setValgt((v) => (v === id ? null : id));
  };

  const veksle = (id: string) => {
    const lukkes = apen(id);
    setLukket((s) => {
      const ny = new Set(s);
      if (lukkes) ny.add(id);
      else ny.delete(id);
      return ny;
    });
    if (!lukkes) return;
    if (fokus !== id && forfedre([fokus]).has(id)) {
      setFokus(id);
      elementer.current.get(id)?.focus();
    }
    if (valgt && forfedre([valgt]).has(id)) setValgt(null);
  };

  const tast = (e: KeyboardEvent, id: string) => {
    const n = noder.get(id)!;
    const i = synlige.indexOf(id);
    const flytt = (ny: string | null | undefined) => {
      e.preventDefault();
      if (!ny) return;
      setFokus(ny);
      elementer.current.get(ny)?.focus();
    };
    switch (e.key) {
      case "ArrowDown":
        return flytt(synlige[i + 1]);
      case "ArrowUp":
        return flytt(synlige[i - 1]);
      case "Home":
        return flytt(synlige[0]);
      case "End":
        return flytt(synlige[synlige.length - 1]);
      case "ArrowRight":
        if (!n.barn.length) return;
        if (!apen(id)) {
          e.preventDefault();
          veksle(id);
        } else flytt(n.barn[0]);
        return;
      case "ArrowLeft":
        if (n.barn.length && apen(id) && n.dybde > 0) {
          e.preventDefault();
          veksle(id);
        } else flytt(n.forelder);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        velg(id);
        return;
      case "Escape":
        if (valgt) {
          e.preventDefault();
          setValgt(null);
        }
        return;
    }
  };

  const ga = (retning: 1 | -1) => {
    if (!valgt) return;
    const ny = kart.rekkefolge[kart.rekkefolge.indexOf(valgt) + retning];
    if (!ny) return;
    apneTil(ny);
    setValgt(ny);
    setFokus(ny);
    rullTil(ny);
  };

  const settMerke = (id: string, m: Merke) =>
    setMerker((mk) => {
      const k = nokkel(noder.get(id)!);
      const ny = { ...mk };
      if (ny[k] === m) delete ny[k];
      else ny[k] = m;
      return ny;
    });

  const startTest = (omfang: string, ider?: string[]) => {
    const liste =
      ider ?? (omfang === "alle" ? blader : blader.filter((id) => noder.get(id)!.gren === noder.get(omfang)!.gren));
    if (!liste.length) return;
    setValgt(null);
    setSok("");
    setTest({ omfang, ider: liste, vist: new Set(), svar: new Map(), aktiv: liste[0], hint: false });
    setFokus(liste[0]);
    rullTil(liste[0]);
  };

  const svar = (m: Merke) => {
    if (!test?.aktiv) return;
    const aktiv = test.aktiv;
    const nyeSvar = new Map(test.svar).set(aktiv, m);
    const i = test.ider.indexOf(aktiv);
    const neste = [...test.ider.slice(i + 1), ...test.ider.slice(0, i)].find((id) => !nyeSvar.has(id)) ?? null;
    setTest({ ...test, svar: nyeSvar, aktiv: neste, hint: false });
    setMerker((mk) => ({ ...mk, [nokkel(noder.get(aktiv)!)]: m }));
    if (neste) {
      setFokus(neste);
      rullTil(neste);
    }
  };

  const foldbare = kart.grener.filter((g) => noder.get(g)!.barn.length > 0);
  const alleApne = foldbare.every((g) => !lukket.has(g));
  const foldAlt = () => {
    if (!alleApne) return setLukket(new Set());
    setLukket(new Set(foldbare));
    const f = noder.get(fokus)!;
    if (f.dybde >= 2) setFokus(kart.grener[f.gren]);
    if (valgt && noder.get(valgt)!.dybde >= 2) setValgt(null);
  };

  useEffect(() => {
    if (!valgt) return;
    const lytt = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setValgt(null);
    window.addEventListener("keydown", lytt);
    return () => window.removeEventListener("keydown", lytt);
  }, [valgt]);

  const spor = (n: Node) => {
    setValgt(null);
    sporAi(
      n.dybde === 0
        ? `Gi meg en kort oversikt over «${temaNavn}».`
        : `Forklar «${n.label}» i temaet «${temaNavn}», gjerne med et eksempel.`
    );
  };

  const tk: Tk = {
    kart,
    valgt,
    fokus,
    visForklaringer,
    test,
    apen,
    dempet: (id) => {
      const n = noder.get(id)!;
      if (n.dybde === 0) return false;
      if (treffSett) return !treffSett.has(id) && !treffSti!.has(id);
      if (test) return test.omfang !== "alle" && !testSett!.has(id) && !testSti!.has(id);
      if (valgt) {
        const v = noder.get(valgt)!;
        return v.dybde > 0 && v.gren !== n.gren;
      }
      return false;
    },
    treff: (id) => !!treffSett?.has(id),
    merke,
    skjult: (id) => !!testSett?.has(id) && !test!.vist.has(id),
    velg,
    lukk: () => setValgt(null),
    veksle,
    tast,
    settFokus: setFokus,
    ref,
    element,
  };

  const rot = noder.get(kart.rot)!;
  const etikett = `Tankekart: ${rot.label}`;
  const kan = blader.filter((id) => merke(id) === "kan").length;

  let kort: ReactNode = null;
  if (test) {
    kort = (
      <Testkort
        test={test}
        kart={kart}
        onVis={() => setTest((t) => (t?.aktiv ? { ...t, vist: new Set(t.vist).add(t.aktiv) } : t))}
        onHint={() => setTest((t) => t && { ...t, hint: true })}
        onSvar={svar}
        onStart={startTest}
        onAvslutt={() => setTest(null)}
      />
    );
  } else if (valgt) {
    const n = noder.get(valgt)!;
    const i = kart.rekkefolge.indexOf(valgt);
    kort = (
      <Forklaringskort
        n={n}
        kart={kart}
        intro={intro}
        merke={merke(valgt)}
        harForrige={i > 0}
        harNeste={i < kart.rekkefolge.length - 1}
        onGa={ga}
        onVelg={(id) => {
          apneTil(id);
          setValgt(id);
          setFokus(id);
          rullTil(id);
        }}
        onLukk={() => setValgt(null)}
        onSpor={() => spor(n)}
        onMerke={(m) => settMerke(valgt, m)}
        onTest={() => startTest(n.dybde === 1 ? n.id : "alle")}
        kanTestes={n.dybde === 0 ? blader.length > 0 : n.dybde === 1 && n.barn.length > 0}
      />
    );
  }

  return (
    <TkKontekst.Provider value={tk}>
      <div className="flex flex-col gap-5">
        {test ? (
          <Testlinje test={test} kart={kart} onStart={startTest} onAvslutt={() => setTest(null)} />
        ) : (
          <div className="flex flex-col gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex-1 min-w-[13rem] sm:max-w-xs">
                <span className="sr-only">Finn i kartet</span>
                <Sok size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
                <input
                  type="search"
                  value={sok}
                  onChange={(e) => setSok(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSok("");
                    if (e.key !== "Enter" || !treffSett?.size) return;
                    const forste = kart.rekkefolge.find((id) => treffSett.has(id))!;
                    setValgt(forste);
                    setFokus(forste);
                    rullTil(forste);
                  }}
                  placeholder="Finn i kartet"
                  className="w-full h-11 pl-10 pr-20 rounded-xl border-[1.5px] border-border-strong bg-surface text-[15px] placeholder:text-faint focus:outline-none focus:border-foreground transition-colors [&::-webkit-search-cancel-button]:hidden"
                />
                {q && (
                  <span aria-live="polite" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                    {treffSett!.size} treff
                  </span>
                )}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Verktoyknapp aria-pressed={visForklaringer} onClick={() => setVisForklaringer((v) => !v)}>
                  <span
                    aria-hidden="true"
                    className={`size-3.5 rounded-[5px] border-[1.5px] grid place-items-center ${
                      visForklaringer ? "bg-background border-background text-foreground" : "border-border-strong"
                    }`}
                  >
                    {visForklaringer && <Check size={10} />}
                  </span>
                  Forklaringer
                </Verktoyknapp>
                {foldbare.length > 0 && <Verktoyknapp onClick={foldAlt}>{alleApne ? "Fold sammen" : "Fold ut"}</Verktoyknapp>}
                <Verktoyknapp onClick={() => window.print()}>
                  <Skriver size={17} />
                  Skriv ut
                </Verktoyknapp>
                {blader.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startTest("alle")}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-dark active:scale-[0.98] transition-[background-color,scale]"
                  >
                    <Repeat size={17} />
                    Test deg selv
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-muted">
              Trykk på et punkt for å se forklaringen.
              {kan > 0 && ` Du har merket ${kan} av ${blader.length} som «kan».`}
            </p>
          </div>
        )}

        <div className="print:hidden">
          {bred ? (
            <div className="tk-bred">
              <Kartvisning etikett={etikett} />
            </div>
          ) : (
            <Listevisning etikett={etikett} />
          )}
        </div>
        <Utskrift intro={intro} />
        {kort && <div aria-hidden="true" className="h-56 print:hidden" />}
      </div>
      {kort && createPortal(kort, document.body)}
    </TkKontekst.Provider>
  );
}

// Knapper og kort ------------------------------------------------------------------

function Verktoyknapp({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center gap-2 h-11 px-3.5 rounded-xl border-[1.5px] border-border-strong bg-surface text-sm font-semibold hover:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:border-foreground transition-[border-color,background-color,color,scale] active:scale-[0.98] ${className}`}
    />
  );
}

const sekundar =
  "inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border-[1.5px] border-border-strong text-sm font-semibold hover:border-foreground transition-[border-color,background-color,scale] active:scale-[0.98] disabled:opacity-35 disabled:pointer-events-none";
const primar =
  "inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-dark transition-[background-color,scale] active:scale-[0.98]";

function Kortramme({ etikett, gren, children }: { etikett: string; gren: string; children: ReactNode }) {
  return (
    <section
      aria-label={etikett}
      aria-live="polite"
      className="tk-kort fixed z-[55] inset-x-0 bottom-3 mx-auto w-[min(36rem,calc(100%-1.5rem))] max-h-[min(28rem,62vh)] overflow-y-auto rounded-2xl border border-border bg-surface shadow-lift print:hidden"
      style={{ "--g": gren } as CSSProperties}
    >
      <div aria-hidden="true" className="h-1" style={{ background: "var(--g)" }} />
      <div className="px-5 pt-4 pb-5 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Nummer({ n }: { n: Node }) {
  return (
    <span className="tk-nummer shrink-0 size-5 rounded-full grid place-items-center text-[11px] font-bold tabular-nums">
      {n.gren + 1}
    </span>
  );
}

function Forklaringskort(p: {
  n: Node;
  kart: Kart;
  intro?: string;
  merke?: Merke;
  harForrige: boolean;
  harNeste: boolean;
  kanTestes: boolean;
  onGa: (retning: 1 | -1) => void;
  onVelg: (id: string) => void;
  onLukk: () => void;
  onSpor: () => void;
  onMerke: (m: Merke) => void;
  onTest: () => void;
}) {
  const { n, kart } = p;
  const sti: string[] = [];
  for (let f = n.forelder; f && f !== kart.rot; f = kart.noder.get(f)!.forelder) sti.unshift(kart.noder.get(f)!.label);

  return (
    <Kortramme etikett={`Forklaring: ${n.label}`} gren={farge(n)}>
      <div className="flex items-start gap-3">
        <p className="flex-1 min-w-0 flex items-center gap-2 pt-0.5 text-xs font-semibold text-muted">
          {n.dybde === 0 ? (
            "Temaet"
          ) : (
            <>
              <Nummer n={n} />
              <span className="truncate">{n.dybde === 1 ? `Gren ${n.gren + 1} av ${kart.grener.length}` : sti.join(" › ")}</span>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={p.onLukk}
          aria-label="Lukk forklaringen"
          className="-mt-2 -mr-2.5 p-2 rounded-lg text-muted hover:text-foreground hover:bg-sunken transition-colors"
        >
          <Close size={18} />
        </button>
      </div>

      <div key={n.id} className="tk-bytt flex flex-col gap-3">
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.01em] text-balance hyphens-auto" lang="nb">
          {n.label}
        </h3>
        {n.dybde === 0 ? (
          p.intro && <p className="text-base leading-relaxed text-ink-soft">{p.intro}</p>
        ) : n.forklaringer.length > 0 ? (
          <div className="flex flex-col gap-2">
            {n.forklaringer.map((f, i) => (
              <p key={i} className="text-base leading-relaxed text-ink-soft">
                {f.begrep && <span className="font-semibold text-foreground">{f.begrep}: </span>}
                {f.tekst}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-[15px] leading-relaxed text-muted">
            {n.barn.length > 0 ? "Grenen samler punktene under." : "Kartet har ingen forklaring på dette punktet ennå."} Spør AI om du vil
            ha det forklart.
          </p>
        )}
        {n.barn.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-muted">{n.dybde === 0 ? "Grenene" : "Under denne grenen"}</p>
            <div className="flex flex-wrap gap-1.5">
              {n.barn.map((b) => {
                const barn = kart.noder.get(b)!;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => p.onVelg(b)}
                    className="rounded-full border-[1.5px] px-3 py-1 text-sm font-medium hover:bg-sunken transition-colors"
                    style={{ borderColor: `color-mix(in oklab, ${farge(barn)} 45%, transparent)` }}
                  >
                    {barn.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={p.onSpor}
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-[opacity,scale] active:scale-[0.98]"
        >
          <Chat size={16} />
          Spør AI
        </button>
        {n.dybde >= 2 && (
          <>
            <button
              type="button"
              aria-pressed={p.merke === "kan"}
              onClick={() => p.onMerke("kan")}
              className={`${sekundar} aria-pressed:bg-success-tint aria-pressed:border-success aria-pressed:text-success-ink`}
            >
              <Check size={15} />
              Kan
            </button>
            <button
              type="button"
              aria-pressed={p.merke === "ikke"}
              onClick={() => p.onMerke("ikke")}
              className={`${sekundar} aria-pressed:bg-merke/30 aria-pressed:border-merke-dark`}
            >
              Ikke ennå
            </button>
          </>
        )}
        {p.kanTestes && (
          <button type="button" onClick={p.onTest} className={sekundar}>
            <Repeat size={15} />
            {n.dybde === 0 ? "Test deg selv" : "Test grenen"}
          </button>
        )}
        <div className="ml-auto flex gap-1">
          <button type="button" aria-label="Forrige punkt" disabled={!p.harForrige} onClick={() => p.onGa(-1)} className={`${sekundar} px-2.5`}>
            <ChevronLeft size={17} />
          </button>
          <button type="button" aria-label="Neste punkt" disabled={!p.harNeste} onClick={() => p.onGa(1)} className={`${sekundar} px-2.5`}>
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </Kortramme>
  );
}

function Testlinje({
  test,
  kart,
  onStart,
  onAvslutt,
}: {
  test: Test;
  kart: Kart;
  onStart: (omfang: string) => void;
  onAvslutt: () => void;
}) {
  const total = test.ider.length;
  const besvart = test.svar.size;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card print:hidden">
      <div className="flex-1 min-w-[13rem]">
        <p className="font-semibold">Test deg selv</p>
        <p className="text-sm text-muted">Tenk på svaret først, trykk så på «?» og se om du husket det.</p>
      </div>
      <label className="flex items-center">
        <span className="sr-only">Hva vil du øve på?</span>
        <select
          value={test.omfang}
          onChange={(e) => onStart(e.target.value)}
          className="h-10 max-w-[15rem] rounded-xl border-[1.5px] border-border-strong bg-surface px-3 text-sm font-semibold"
        >
          <option value="alle">Hele kartet</option>
          {kart.grener
            .filter((g) => kart.noder.get(g)!.barn.length > 0)
            .map((g) => {
              const n = kart.noder.get(g)!;
              return (
                <option key={g} value={g}>
                  {n.gren + 1}. {n.label}
                </option>
              );
            })}
          {test.omfang === "igjen" && (
            <option value="igjen" disabled>
              De du ikke husket
            </option>
          )}
        </select>
      </label>
      <div className="flex items-center gap-2.5 min-w-[8rem]">
        <div className="h-2 flex-1 rounded-full bg-sunken overflow-hidden">
          <div
            className="h-full w-full rounded-full bg-success origin-left transition-transform duration-300"
            style={{ transform: `scaleX(${besvart / total})` }}
          />
        </div>
        <span className="text-sm font-semibold tabular-nums">
          {besvart}/{total}
        </span>
      </div>
      <Verktoyknapp onClick={onAvslutt} className="h-10">
        Avslutt
      </Verktoyknapp>
    </div>
  );
}

function Testkort({
  test,
  kart,
  onVis,
  onHint,
  onSvar,
  onStart,
  onAvslutt,
}: {
  test: Test;
  kart: Kart;
  onVis: () => void;
  onHint: () => void;
  onSvar: (m: Merke) => void;
  onStart: (omfang: string, ider?: string[]) => void;
  onAvslutt: () => void;
}) {
  const hoved = useRef<HTMLButtonElement>(null);
  const vist = !!test.aktiv && test.vist.has(test.aktiv);

  // Tastaturet følger testen: står fokus i kortet (eller ingen steder), går
  // det til neste hovedknapp. Har eleven trykket i kartet, blir det der.
  useEffect(() => {
    const a = document.activeElement;
    if (!a || a === document.body || a.closest(".tk-kort")) hoved.current?.focus({ preventScroll: true });
  }, [test.aktiv, vist, test.hint]);

  if (!test.aktiv) {
    const ikke = test.ider.filter((id) => test.svar.get(id) === "ikke");
    const kunne = test.ider.length - ikke.length;
    return (
      <Kortramme etikett="Testen er ferdig" gren="var(--success)">
        <p className="text-xs font-semibold text-muted">Ferdig</p>
        <h3 className="font-display text-2xl font-semibold leading-tight">
          Du husket {kunne} av {test.ider.length}.
        </h3>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          {ikke.length
            ? `Øv på de ${ikke.length} du ikke husket, så sitter hele kartet.`
            : "Alt satt. Ta testen igjen om noen dager, så sitter det enda bedre."}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {ikke.length > 0 && (
            <button ref={hoved} type="button" onClick={() => onStart("igjen", ikke)} className={primar}>
              <Repeat size={16} />
              Øv på de {ikke.length}
            </button>
          )}
          <button
            ref={ikke.length ? undefined : hoved}
            type="button"
            onClick={() => onStart(test.omfang === "igjen" ? "alle" : test.omfang)}
            className={sekundar}
          >
            Ta testen på nytt
          </button>
          <button type="button" onClick={onAvslutt} className={sekundar}>
            Tilbake til kartet
          </button>
        </div>
      </Kortramme>
    );
  }

  const n = kart.noder.get(test.aktiv)!;
  const forelder = kart.noder.get(n.forelder!)!;
  const nr = forelder.barn.indexOf(n.id) + 1;
  const hint = n.forklaringer[0];

  return (
    <Kortramme etikett="Test deg selv" gren={farge(n)}>
      <div className="flex items-center gap-2 text-xs font-semibold text-muted">
        <Nummer n={n} />
        <span className="truncate">
          {forelder.label} · punkt {nr} av {forelder.barn.length}
        </span>
        <span className="ml-auto shrink-0 tabular-nums">
          {Math.min(test.svar.size + 1, test.ider.length)} av {test.ider.length}
        </span>
      </div>
      {vist ? (
        <div key={`${n.id}-svar`} className="tk-bytt flex flex-col gap-3">
          <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.01em] text-balance">{n.label}</h3>
          <Forklaringstekst n={n} className="flex flex-col gap-1.5 text-base leading-relaxed text-ink-soft" />
          <p className="text-sm font-semibold pt-1">Husket du det?</p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={hoved}
              type="button"
              onClick={() => onSvar("kan")}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-success text-white text-sm font-semibold hover:opacity-90 transition-[opacity,scale] active:scale-[0.98]"
            >
              <Check size={16} />
              Ja, jeg husket det
            </button>
            <button type="button" onClick={() => onSvar("ikke")} className={sekundar}>
              Ikke ennå
            </button>
          </div>
        </div>
      ) : (
        <div key={`${n.id}-sporsmal`} className="tk-bytt flex flex-col gap-3">
          <h3 className="font-display text-xl font-semibold leading-snug text-balance">Hva hører til under «{forelder.label}»?</h3>
          <p className="text-sm text-muted">Si det høyt eller skriv det ned før du snur.</p>
          {test.hint && hint && (
            <p className="rounded-xl bg-sunken px-3.5 py-2.5 text-[15px] leading-relaxed text-ink-soft">
              <span className="font-semibold text-foreground">Hint: </span>
              {utenSvaret(hint.tekst, n.label)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button ref={hoved} type="button" onClick={onVis} className={primar}>
              Vis svaret
            </button>
            {!test.hint && hint && (
              <button type="button" onClick={onHint} className={sekundar}>
                <Lyspare size={16} />
                Hint
              </button>
            )}
          </div>
        </div>
      )}
    </Kortramme>
  );
}
