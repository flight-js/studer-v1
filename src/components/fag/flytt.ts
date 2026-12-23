// Overgangen mellom fagene og ett fag (app/fag): navnet vokser til overskrift, og
// streken under følger med – eller samme vei tilbake. Plassene måles før byttet,
// og etterpå flyttes de nye elementene fra de gamle plassene. Bare transform og
// opacity, med Web Animations, så det går jevnt også på mobil.

type Navn = { x: number; y: number; storrelse: number };
type Linje = { x: number; y: number; bredde: number };
export type Overgang = { fagId: string; navn: Navn; strek: Linje | null };

const KURVE = "cubic-bezier(0.32, 0.72, 0, 1)";

const navnet = (el: Element) => el.querySelector<HTMLElement>("[data-navn]");
// Bare når noe er begynt på. Ellers er streken usynlig.
const streken = (el: Element) => el.querySelector<HTMLElement>("[data-strek]");

function maalNavn(el: HTMLElement): Navn {
  const b = el.getBoundingClientRect();
  return { x: b.left, y: b.top, storrelse: parseFloat(getComputedStyle(el).fontSize) };
}
function maalStrek(el: HTMLElement): Linje {
  const b = el.getBoundingClientRect();
  return { x: b.left, y: b.top, bredde: b.width };
}

export function maal(fagId: string, el: Element | null): Overgang | null {
  const navn = el && navnet(el);
  if (!el || !navn) return null;
  const strek = streken(el);
  return { fagId, navn: maalNavn(navn), strek: strek && maalStrek(strek) };
}

const rolig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function flytt(el: HTMLElement, x: number, y: number, skala: string) {
  el.animate(
    [
      { transform: `translate3d(${x}px, ${y}px, 0) ${skala}`, transformOrigin: "0 0" },
      { transform: "none", transformOrigin: "0 0" },
    ],
    { duration: 620, easing: KURVE, fill: "backwards" },
  );
}

const ton = (el: Element, vent: number) =>
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: vent, easing: "ease-out", fill: "backwards" });

// el: faget eller fagruta som er kommet fram. Resten toner inn rundt. Navnet og
// streken går i takt, så streken alltid er under navnet, og teksten mellom dem
// kommer først når de er framme.
export function fly(el: Element, fra: Overgang, resten: Iterable<Element> = []) {
  if (rolig()) return;
  const navn = navnet(el);
  const strek = streken(el);
  // Begge målingene først, så ingenting må regnes ut på nytt underveis.
  const nyttNavn = navn && maalNavn(navn);
  const nyStrek = strek && maalStrek(strek);
  if (navn && nyttNavn) {
    flytt(navn, fra.navn.x - nyttNavn.x, fra.navn.y - nyttNavn.y, `scale(${fra.navn.storrelse / nyttNavn.storrelse})`);
  }
  if (strek && nyStrek && fra.strek) {
    flytt(strek, fra.strek.x - nyStrek.x, fra.strek.y - nyStrek.y, `scaleX(${fra.strek.bredde / nyStrek.bredde})`);
  }
  const tekst = el.querySelector("[data-tekst]");
  if (tekst) ton(tekst, 360);
  for (const r of resten) ton(r, 120);
}
