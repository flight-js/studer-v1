import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Studiemetodene (Feynman, Blurting, Pomodoro) som steg i nettleserhistorikken,
// og vakta som spør før eleven går ut av en økt.
//
// Steg: hvert skjermbilde i en metode (fag → temaer → økta → …) er en egen
// oppføring i historikken med { studerSteg: dybde, studerRang: skjermbilde }.
// Tilbakeknappen i nettleseren (og sveip på Mac og mobil) går da ett
// skjermbilde tilbake i stedet for ut av siden. Under det første steget ligger
// en vaktpost (studerSteg -1) med samme adresse: kommer eleven dit mens en økt
// er i gang, spør vi før vi slipper hen ut.
//
// Next.js beholder egne felt i history.state når vi bruker
// window.history.pushState/replaceState, og oppdaterer useSearchParams.
// router.push/replace ville visket dem ut, så stegene bruker ikke routeren.

const STEG = "studerSteg";
const RANG = "studerRang";

type Tilstand = { [STEG]?: number; [RANG]?: number } | null;
const tilstand = (): Tilstand => window.history.state;
const stegNa = () => tilstand()?.[STEG];
const rangNa = () => tilstand()?.[RANG];

// Siden med steg som er åpen nå, skjermbildet den viser, og dybden i
// historikken. Tilbaketrykk sammenlignes med skjermbildet siden viser (ikke
// bare med history.state, som Next kan skrive over), så tilbakeknappen aldri
// kan låse seg.
let side: string | null = null;
let sideRang = 0;
let forrigeSteg: number | undefined;
const husk = () => {
  forrigeSteg = stegNa();
};

// Adressen til siden med endrede søkeparametre (null fjerner parameteren).
export function adresse(endring: Record<string, string | null>) {
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(endring)) {
    if (v === null) p.delete(k);
    else p.set(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : window.location.pathname;
}

// Et nytt skjermbilde oppå det forrige.
export function gaaFram(url: string, rang: number) {
  window.history.pushState({ [STEG]: Math.max(0, stegNa() ?? 0) + 1, [RANG]: rang }, "", url);
  husk();
}

// Bytt adresse uten nytt steg (neste begrep, et annet fag i samme steg).
export function byttTil(url: string, rang: number) {
  window.history.replaceState({ [STEG]: Math.max(0, stegNa() ?? 0), [RANG]: rang }, "", url);
  husk();
}

let ventende: { steg: number; url: string; rang: number } | null = null;

// Tilbake til et tidligere skjermbilde, som om eleven trykket tilbake så mange
// ganger. Finnes det ikke i historikken (eleven kom rett inn på et senere
// steg via en lenke eller lastet siden på nytt), går vi så langt ned som vi
// kan og bytter adresse der.
export function tilbakeTil(rang: number, url: string) {
  const d = stegNa();
  const r = rangNa();
  if (d === undefined || d <= 0 || r === undefined || r <= rang) return byttTil(url, rang);
  const mal = Math.max(0, d - (r - rang));
  ventende = { steg: mal, url, rang };
  window.history.go(mal - d);
}

// Kalles i hver metodeside med skjermbildet som vises. Første gang siden åpnes
// i denne oppføringen, blir oppføringen vaktpost og det første steget legges
// oppå. Åpnes siden rett på et senere steg (ny innlasting midt i økta), legges
// skjermbildene under inn også (under), så tilbake går til temavalget og ikke
// ut av siden. Oppføringene tar med Next sine felt fra history.state, så Next
// kjenner dem igjen også om dette skjer før Next har koblet seg på historikken.
export function useStegside(rang: number, under?: () => { rang: number; url: string }[]) {
  const start = useRef(rang);
  const forlop = useRef(under);
  useEffect(() => {
    sideRang = rang;
  }, [rang]);
  useEffect(() => {
    const forste = (data: object) => window.history.pushState({ ...data, [STEG]: 0, [RANG]: start.current }, "");
    const s = stegNa();
    if (s === undefined) {
      const naa = window.history.state ?? {};
      const her = window.location.pathname + window.location.search;
      const kjede = [...(forlop.current?.() ?? []), { rang: start.current, url: her }];
      window.history.replaceState({ ...naa, [STEG]: -1 }, "", kjede[0].url);
      kjede.forEach((k, i) => window.history.pushState({ ...naa, [STEG]: i, [RANG]: k.rang }, "", k.url));
    }
    side = window.location.pathname;
    husk();
    // Kom eleven inn på vaktposten fra en annen side, går vedPop videre til
    // første steg. Ble siden lastet på nytt der (fram-knappen etter at fanen
    // har vært på en annen side), kommer ingen popstate: da går vi fram selv,
    // og finnes det ikke noe steg å gå til, lager vi det.
    const t: number[] = [];
    if (s === -1) {
      t.push(
        window.setTimeout(() => {
          if (stegNa() !== -1) return;
          window.history.forward();
          t.push(
            window.setTimeout(() => {
              if (stegNa() !== -1) return;
              forste(window.history.state ?? {});
              husk();
            }, 300)
          );
        }, 300)
      );
    }
    return () => {
      t.forEach((id) => window.clearTimeout(id));
      side = null;
    };
  }, []);
}

// ------------------------------------------------------------------ Vakta

export type Vakt = {
  tittel: string;
  tekst: string;
  // Lenker hit krever ikke bekreftelse (øvingene under en Pomodoro-økt).
  fri?: (url: URL) => boolean;
  // Tilbakeknappen på siden sti: å gå fra et skjermbilde på eller over
  // grense til et under, krever bekreftelse. Grense 0 betyr at eleven kan gå
  // tilbake gjennom alle stegene og blir spurt når neste trykk ville tatt hen
  // ut av siden.
  sti?: string;
  grense?: number;
  // Spør også når tilbake fører ut av siden (Feynman og Blurting). Pomodoro
  // fortsetter når eleven går til en annen side, så der spør vi bare når
  // tilbake ville vist temavalget under økta.
  ut?: boolean;
  // Kjøres når eleven bekrefter (for eksempel: stopp Pomodoro-klokka).
  avslutt?: () => void;
};

type Oppforing = { hent: () => Vakt | null; slippet: boolean };
const vakter = new Map<number, Oppforing>();
let nesteId = 0;

const aktive = () =>
  [...vakter.values()].flatMap((o) => {
    const v = !o.slippet && o.hent();
    return v ? [{ o, v }] : [];
  });

// Vakta gjelder mens komponenten er montert og vakt ikke er null.
export function useOktvakt(vakt: Vakt | null) {
  const ref = useRef(vakt);
  useEffect(() => {
    ref.current = vakt;
  });
  const aktiv = !!vakt;
  useEffect(() => {
    if (!aktiv) return;
    const id = nesteId++;
    vakter.set(id, { hent: () => ref.current, slippet: false });
    return () => {
      vakter.delete(id);
    };
  }, [aktiv]);
}

const stoppes = (url: URL) => aktive().filter(({ v }) => !v.fri?.(url));

// Brukes av Sakura-overgangen, som også fanger lenkeklikk, så den ikke
// navigerer forbi spørsmålet.
export const lenkeStoppes = (url: URL) => stoppes(url).length > 0;

// Eleven avslutter selv (knappen «Avslutt økta»): vaktene på siden skal ikke
// spørre på nytt når vi går tilbake.
export function slippVakter() {
  for (const { o } of aktive()) o.slippet = true;
}

function slipp(liste: { o: Oppforing; v: Vakt }[]) {
  for (const { o, v } of liste) {
    o.slippet = true;
    v.avslutt?.();
  }
}

// ------------------------------------------------------------------ Spørsmålet

export type Sporsmal = { tittel: string; tekst: string; ja: () => void };
let sporsmal: Sporsmal | null = null;
const lyttere = new Set<() => void>();
const abonner = (l: () => void) => {
  lyttere.add(l);
  return () => {
    lyttere.delete(l);
  };
};
export const useSporsmal = () => useSyncExternalStore(abonner, () => sporsmal, () => null);

export function bekreft(v: { tittel: string; tekst: string }, ja: () => void) {
  sporsmal = { tittel: v.tittel, tekst: v.tekst, ja };
  lyttere.forEach((l) => l());
}

export function svar(ja: boolean) {
  const s = sporsmal;
  sporsmal = null;
  lyttere.forEach((l) => l());
  if (ja) s?.ja();
}

// Ut av siden fra vaktposten. Har fanen ingen side bak (siden ble åpnet rett i
// en ny fane), går vi til studiemetodene i stedet for å bli stående.
function utAvSiden(naviger: (href: string) => void) {
  const her = window.location.href;
  window.history.back();
  window.setTimeout(() => {
    if (stegNa() === -1 && window.location.href === her) naviger("/metoder");
  }, 400);
}

// Lyttere på window: klikk på lenker (capture, før Next-lenken) og
// tilbake/fram i nettleseren. Installeres én gang av Oktvaktlag.
export function installerOktvakt(naviger: (href: string) => void) {
  const vedKlikk = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!(a instanceof HTMLAnchorElement)) return;
    if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    const url = new URL(a.href, window.location.href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    if (url.origin === window.location.origin && url.pathname === window.location.pathname) return;
    const stopp = stoppes(url);
    if (!stopp.length) return;
    e.preventDefault();
    e.stopPropagation();
    // Pomodoro-vakta (den med avslutt) sier mest om hva som skjer.
    const vis = stopp.find(({ v }) => v.avslutt) ?? stopp[stopp.length - 1];
    bekreft(vis.v, () => {
      slipp(stopp);
      if (url.origin === window.location.origin) naviger(url.pathname + url.search + url.hash);
      else window.location.assign(url.href);
    });
  };

  const vedPop = (e: PopStateEvent) => {
    const s: number | undefined = e.state?.[STEG];
    const r: number = e.state?.[RANG] ?? -1;
    const fra = forrigeSteg;
    forrigeSteg = s;
    if (s === undefined) return;

    if (ventende && s === ventende.steg) {
      const b = ventende;
      ventende = null;
      if (r !== b.rang) byttTil(b.url, b.rang);
      return;
    }

    if (side !== window.location.pathname) {
      // Framover fra en annen side og inn på vaktposten: videre til første steg.
      if (s === -1) window.history.forward();
      return;
    }

    const sidevakt = aktive().find(({ v }) => v.sti === side && v.grense !== undefined);
    const grense = sidevakt?.v.grense ?? 0;
    if (sidevakt && sideRang >= grense && r < grense && (r >= 0 || sidevakt.v.ut)) {
      // Tilbake dit eleven var, og spør.
      const frem = Math.max(1, (fra ?? s + 1) - s);
      window.history.go(frem);
      if (!sporsmal) {
        bekreft(sidevakt.v, () => {
          slipp([sidevakt]);
          window.history.go(-frem);
        });
      }
      return;
    }
    if (s === -1) utAvSiden(naviger);
  };

  window.addEventListener("click", vedKlikk, true);
  window.addEventListener("popstate", vedPop);
  return () => {
    window.removeEventListener("click", vedKlikk, true);
    window.removeEventListener("popstate", vedPop);
  };
}

// Feynman og Blurting: vakta gjelder fra eleven starter økta og til hen går ut
// av siden – også når hen går tilbake til temavalget og fagvalget, så
// spørsmålet kommer når neste tilbaketrykk ville tatt hen ut. Blurting slår
// den av når alle temaene er ferdige.
export function useOktStartet(iOkt: boolean) {
  const [startet, setStartet] = useState(iOkt);
  const [forrige, setForrige] = useState(iOkt);
  if (iOkt !== forrige) {
    setForrige(iOkt);
    if (iOkt) setStartet(true);
  }
  return [startet, setStartet] as const;
}
