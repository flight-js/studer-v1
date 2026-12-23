// Overgangen mellom fagene og ett fag (app/fag): navnet vokser til overskrift,
// og prikkene flyr dit temaene står – eller samme vei tilbake. Plassene måles
// før byttet, og etterpå flyttes de nye elementene fra de gamle plassene. Bare
// transform og opacity, med Web Animations, så det går jevnt også på mobil.

type Punkt = { x: number; y: number; storrelse: number };
export type Overgang = { fagId: string; navn: Punkt; prikker: Punkt[] };

const KURVE = "cubic-bezier(0.32, 0.72, 0, 1)";

const navnet = (el: Element) => el.querySelector<HTMLElement>("[data-navn]");
const prikkene = (el: Element) => Array.from(el.querySelectorAll<HTMLElement>(".fv-prikk"));

function navnPunkt(el: HTMLElement): Punkt {
  const b = el.getBoundingClientRect();
  return { x: b.left, y: b.top, storrelse: parseFloat(getComputedStyle(el).fontSize) };
}
function prikkPunkt(el: HTMLElement): Punkt {
  const b = el.getBoundingClientRect();
  return { x: b.left, y: b.top, storrelse: b.width };
}

export function maal(fagId: string, el: Element | null): Overgang | null {
  const navn = el && navnet(el);
  if (!el || !navn) return null;
  return { fagId, navn: navnPunkt(navn), prikker: prikkene(el).map(prikkPunkt) };
}

const rolig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function flytt(el: HTMLElement, fra: Punkt, til: Punkt, varighet: number, vent: number) {
  const skala = fra.storrelse / til.storrelse;
  el.animate(
    [
      { transform: `translate3d(${fra.x - til.x}px, ${fra.y - til.y}px, 0) scale(${skala})`, transformOrigin: "0 0" },
      { transform: "none", transformOrigin: "0 0" },
    ],
    { duration: varighet, delay: vent, easing: KURVE, fill: "backwards" },
  );
}

// el: faget eller fagruta som er kommet fram. Resten toner inn rundt.
export function fly(el: Element, fra: Overgang, resten: Iterable<Element> = []) {
  if (rolig()) return;
  const navn = navnet(el);
  if (navn) flytt(navn, fra.navn, navnPunkt(navn), 620, 0);
  const nye = prikkene(el);
  // Alle målingene først, så ingenting må regnes ut på nytt underveis.
  const plasser = nye.map(prikkPunkt);
  nye.forEach((p, i) => {
    const start = fra.prikker[i];
    const synlig = plasser[i].y < window.innerHeight + 40 && plasser[i].y > -40;
    if (start && synlig) flytt(p, start, plasser[i], 640, 20 + i * 16);
  });
  for (const r of resten) {
    r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 120, easing: "ease-out", fill: "backwards" });
  }
}
