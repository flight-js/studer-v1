// Tankekartet som data: hver node får id, gren, dybde og forelder, og en
// forklaring hentet fra (1) notatet i kartet, (2) begrepene fra begrepmatch
// eller (3) flashcardene i samme tema. Ingen KI – alt finnes i temaet fra før.
//
// Ren TypeScript uten importer, så skript kan bruke den direkte med node.

export type KartNode = { label: string; note?: string; children?: KartNode[] };

export type Forklaring = {
  tekst: string;
  // Begrepet forklaringen egentlig hører til, når det ikke er likt noden
  // («Topografiske og tematiske kart» får én for hvert kart).
  begrep?: string;
  kilde: "kart" | "begrep" | "flashcard";
};

export type Node = {
  id: string; // «0», «0.2», «0.2.1» – stien i kartet
  label: string;
  dybde: number; // 0 roten, 1 grener, 2 blader, 3 (sjelden)
  gren: number; // grenens nummer (0, 1, 2 …); -1 for roten
  forelder: string | null;
  barn: string[];
  forklaringer: Forklaring[];
};

export type Kart = {
  rot: string;
  noder: Map<string, Node>;
  grener: string[];
  // Alle noder i leserekkefølge (roten, gren 1, bladene i gren 1, gren 2 …).
  rekkefolge: string[];
};

type Kilde = { begrep: string; tekst: string };

// Normalisering ------------------------------------------------------------------

const STOPP = new Set(["og", "i", "på", "av", "for", "til", "med", "en", "et", "ei", "the", "a", "an", "of", "and", "in", "to", "der", "die", "das", "le", "la", "les", "el", "los", "y"]);

function ord(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[«»"“”‘’'.,:;!?…–—\-/=+*_[\]{}]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

// Grov stamme: tar bort vanlige bøyningsendelser, så «Calvin-syklusen» og
// «Calvin-syklus», «celler» og «celle» blir like.
function stamme(o: string): string {
  if (o.length <= 4) return o;
  return o.replace(/(ene|ane|ers|en|et|er|ar|a|e|s)$/, "");
}

const nokkel = (s: string) => ord(s).map(stamme).join(" ");
const viktige = (s: string) => ord(s).filter((o) => !STOPP.has(o) && o.length >= 3).map(stamme);

// Oppslag ------------------------------------------------------------------------

type Treff = { kilde: Kilde; poeng: number; type: "begrep" | "flashcard" };

function lagOppslag(begreper: Kilde[], flashcards: Kilde[]) {
  const alle = [
    ...begreper.map((k) => ({ k, type: "begrep" as const, nk: nokkel(k.begrep), vk: viktige(k.begrep) })),
    ...flashcards.map((k) => ({ k, type: "flashcard" as const, nk: nokkel(k.begrep), vk: viktige(k.begrep) })),
  ].filter((x) => x.nk && x.k.tekst.trim());

  return function finn(label: string): Treff | null {
    const nl = nokkel(label);
    const vl = viktige(label);
    if (!nl) return null;
    let best: Treff | null = null;
    for (const x of alle) {
      let poeng = 0;
      if (x.nk === nl) poeng = 100;
      else if (x.nk.startsWith(nl + " ")) poeng = 70 - Math.min(10, x.nk.length - nl.length) / 2;
      else if (nl.startsWith(x.nk + " ") && x.vk.length > 0) poeng = 60;
      else if (vl.length > 0 && x.vk.length > 0) {
        const iTerm = vl.every((o) => x.vk.includes(o));
        const iLabel = x.vk.every((o) => vl.includes(o));
        if (iTerm && iLabel) poeng = 90;
        else if (iTerm) poeng = 50 - Math.min(8, x.vk.length - vl.length);
        else if (iLabel && x.vk.length >= 2) poeng = 45;
      }
      // Begrepmatch-forklaringene er skrevet for hånd og er korte og faglige;
      // de vinner over flashcardet ved likt treff.
      if (poeng > 0 && x.type === "begrep") poeng += 1;
      if (poeng >= 45 && (!best || poeng > best.poeng)) best = { kilde: x.k, poeng, type: x.type };
    }
    return best;
  };
}

// «Topografiske og tematiske kart», «Lys, CO₂ og temperatur» → hver del for seg.
function deler(label: string): string[] {
  const d = label
    .split(/\s*(?:,|\bog\b|\/|&|\band\b|\bvs\.?)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (d.length < 2) return [];
  // «Topografiske og tematiske kart»: siste ord gjelder alle delene.
  const siste = d[d.length - 1].split(/\s+/);
  if (siste.length >= 2 && d.slice(0, -1).every((x) => !x.includes(" "))) {
    const hale = siste.slice(1).join(" ");
    return [...d.slice(0, -1).map((x) => `${x} ${hale}`), d[d.length - 1]];
  }
  return d;
}

// Bygg kartet ------------------------------------------------------------------

export function byggKart(
  rot: KartNode,
  kilder: { begreper?: Kilde[]; flashcards?: Kilde[] } = {}
): Kart {
  const finn = lagOppslag(kilder.begreper ?? [], kilder.flashcards ?? []);
  const noder = new Map<string, Node>();
  const rekkefolge: string[] = [];

  const forklar = (n: KartNode, dybde: number): Forklaring[] => {
    if (n.note?.trim()) return [{ tekst: n.note.trim(), kilde: "kart" }];
    if (dybde === 0) return [];
    const hel = finn(n.label);
    if (hel && hel.poeng >= 60) return [tilForklaring(hel, n.label)];
    const del = deler(n.label)
      .map((d) => finn(d))
      .filter((t): t is Treff => !!t && t.poeng >= 60);
    const unike = del.filter((t, i) => del.findIndex((u) => u.kilde === t.kilde) === i);
    if (unike.length >= 2) return unike.map((t) => tilForklaring(t, ""));
    return hel ? [tilForklaring(hel, n.label)] : unike.map((t) => tilForklaring(t, ""));
  };

  const besok = (n: KartNode, id: string, dybde: number, gren: number, forelder: string | null) => {
    const node: Node = { id, label: n.label, dybde, gren, forelder, barn: [], forklaringer: forklar(n, dybde) };
    noder.set(id, node);
    rekkefolge.push(id);
    (n.children ?? []).forEach((b, i) => {
      const bid = `${id}.${i}`;
      node.barn.push(bid);
      besok(b, bid, dybde + 1, dybde === 0 ? i : gren, id);
    });
  };
  besok(rot, "0", 0, -1, null);

  return { rot: "0", noder, grener: noder.get("0")!.barn, rekkefolge };
}

function tilForklaring(t: Treff, label: string): Forklaring {
  const likt = nokkel(t.kilde.begrep) === nokkel(label);
  return {
    tekst: storForbokstav(t.kilde.tekst.trim()),
    begrep: likt ? undefined : t.kilde.begrep,
    kilde: t.type,
  };
}

const storForbokstav = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
