// Bevegelsene på fagvelgeren (app/fag): kortet som tas opp av bunken og legges
// tilbake, og fagnavnet som vokser til overskrift når man åpner et fag.
//
// Hver funksjon måler visningen man går fra (og tar avtrykk av det som skal
// forsvinne), og gir tilbake en funksjon som setter i gang bevegelsen når den nye
// visningen er tegnet. Alt flyttes med transform (Web Animations), så det går
// jevnt på mobil. Avtrykkene ligger i egne lag og fjernes når de er ferdige.

export type Overgang = (ny: HTMLElement) => void;

const KURVE = "cubic-bezier(0.32, 0.72, 0, 1)";
const TID = 620;

const rolig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finn = (el: Element, hva: string) => el.querySelector<HTMLElement>(hva);
const alle = (el: Element, hva: string) => Array.from(el.querySelectorAll<HTMLElement>(hva));

type Navn = { x: number; y: number; storrelse: number; farge: string };
function maalNavn(el: HTMLElement): Navn {
  const b = el.getBoundingClientRect();
  const stil = getComputedStyle(el);
  return { x: b.left, y: b.top, storrelse: parseFloat(stil.fontSize), farge: stil.color };
}

// Et bilde av elementet slik det står nå.
type Avtrykk = { el: HTMLElement; b: DOMRect };
function avtrykk(fra: HTMLElement, uten = ""): Avtrykk {
  const b = fra.getBoundingClientRect();
  const el = fra.cloneNode(true) as HTMLElement;
  for (const x of [el, ...alle(el, "[id]")]) x.removeAttribute("id");
  for (const x of alle(el, ".ks-lag")) x.remove();
  if (uten) for (const x of alle(el, uten)) x.style.visibility = "hidden";
  Object.assign(el.style, {
    position: "absolute",
    inset: "auto",
    left: `${b.left}px`,
    top: `${b.top}px`,
    width: `${b.width}px`,
    height: `${b.height}px`,
    margin: "0",
    color: getComputedStyle(fra).color,
  });
  return { el, b };
}

// Et lag foran eller bak den nye visningen. Kan ikke trykkes på eller leses opp,
// og fjernes når alt i det er ferdig med å bevege seg.
function lag(ny: HTMLElement, plass: "foran" | "bak") {
  const el = document.createElement("div");
  el.className = `ks-lag ks-lag-${plass}`;
  el.setAttribute("aria-hidden", "true");
  el.inert = true;
  ny.append(el);
  requestAnimationFrame(() => {
    Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => el.remove());
  });
  return el;
}

const flytt = (el: HTMLElement, fra: Keyframe, til: Keyframe = { transform: "none" }, valg: KeyframeAnimationOptions = {}) =>
  el.animate([fra, til], { duration: TID, easing: KURVE, fill: "both", ...valg });

// Slipper taket når bevegelsen er ferdig, så elementet styres av CSS igjen.
const inn = (el: HTMLElement, fra: Keyframe, til: Keyframe = { transform: "none" }, valg: KeyframeAnimationOptions = {}) =>
  flytt(el, fra, til, { fill: "backwards", ...valg });

const tonInn = (el: Element, vent = 0, tid = 420) =>
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: tid, delay: vent, easing: "ease-out", fill: "backwards" });
const tonUt = (el: Element, tid: number, vent = 0) =>
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: tid, delay: vent, easing: "ease-out", fill: "both" });

const ned = (y: number, x = 0) => `translate3d(${x}px, ${y}px, 0)`;

// Navnet fra den gamle plassen og størrelsen til den nye. Fargen skifter tidlig,
// sammen med flaten bak (mørk skrift på kortet, lys i mørk modus).
function flyttNavn(el: HTMLElement, fra: Navn, til: Navn, x = fra.x - til.x, y = fra.y - til.y) {
  inn(
    el,
    { transform: `${ned(y, x)} scale(${fra.storrelse / til.storrelse})`, transformOrigin: "0 0" },
    { transform: "none", transformOrigin: "0 0" },
  );
  if (fra.farge !== til.farge) {
    el.animate([{ color: fra.farge }, { color: til.farge }], { duration: 240, easing: "ease-out", fill: "backwards" });
  }
}

// Kortet løftes ut av bunken. De foran glir ned og ut, og de bak følger med opp
// og blir borte bak kortet.
export function taOpp(visning: HTMLElement, trinnId: string): Overgang | null {
  const kort = alle(visning, "[data-kort]");
  const nr = kort.findIndex((k) => k.dataset.kort === trinnId);
  const topp = finn(visning, "[data-topp]");
  const valgt = kort[nr];
  const navn = valgt && finn(valgt, "[data-navn]");
  const tekst = valgt && finn(valgt, "[data-tekst]");
  if (rolig() || !navn || !tekst || !topp) return null;
  const fra = valgt.getBoundingClientRect();
  // Papiret går videre ned bak det neste kortet (::before).
  const papir = parseFloat(getComputedStyle(valgt, "::before").height) || fra.height;
  const fraNavn = maalNavn(navn);
  const overskrift = avtrykk(topp);
  const lapp = avtrykk(tekst);
  const andre = kort.map((k) => (k === valgt ? null : avtrykk(k)));

  return (ny) => {
    const apent = finn(ny, "[data-apent]");
    const nyttNavn = apent && finn(apent, "[data-navn]");
    if (!apent || !nyttNavn) return;
    const til = apent.getBoundingClientRect();
    const tilNavn = maalNavn(nyttNavn);
    const bak = lag(ny, "bak");
    const foran = lag(ny, "foran");
    bak.append(overskrift.el);
    foran.append(lapp.el);
    andre.forEach((a, i) => a && (i < nr ? bak : foran).append(a.el));

    tonUt(overskrift.el, 180);
    tonUt(lapp.el, 160);
    flytt(lapp.el, { transform: "none" }, { transform: ned(til.top - fra.top) });
    andre.forEach((a, i) => {
      if (!a) return;
      if (i > nr) {
        flytt(a.el, { transform: "none" }, { transform: ned(window.innerHeight - a.b.top + 24) }, { delay: (andre.length - 1 - i) * 24 });
      } else {
        flytt(a.el, { transform: "none" }, { transform: `${ned(til.top - a.b.top)} scale(0.94)` });
        tonUt(a.el, 220, 260);
      }
    });

    // Kortet er høyere enn det var i bunken. Resten rulles fram mens de foran glir vekk.
    const skjult = Math.max(0, til.height - papir);
    inn(
      apent,
      { transform: ned(fra.top - til.top), clipPath: `inset(-40px 0 ${skjult}px 0)` },
      { transform: "none", clipPath: "inset(-40px 0 0px 0)" },
    );
    flyttNavn(nyttNavn, fraNavn, tilNavn, fraNavn.x - fra.left - (tilNavn.x - til.left), fraNavn.y - fra.top - (tilNavn.y - til.top));
    const bytt = finn(apent, "[data-tekst]");
    if (bytt) tonInn(bytt, 220);
    for (const k of alle(apent, "[data-kant]")) inn(k, { transform: ned(26) }, { transform: "none" }, { duration: 460, delay: 300 });
  };
}

// Samme vei tilbake: kortet legges ned i bunken, og de andre kommer på plass.
export function leggTilbake(visning: HTMLElement, trinnId: string): Overgang | null {
  const apent = finn(visning, "[data-apent]");
  const navn = apent && finn(apent, "[data-navn]");
  const hode = apent && finn(apent, "[data-topp]");
  if (rolig() || !apent || !navn || !hode) return null;
  const fra = apent.getBoundingClientRect();
  const hodehoyde = hode.getBoundingClientRect().height;
  const fraNavn = maalNavn(navn);
  const gammelt = avtrykk(apent, "[data-topp]");

  return (ny) => {
    const kort = alle(ny, "[data-kort]");
    const nr = kort.findIndex((k) => k.dataset.kort === trinnId);
    const valgt = kort[nr];
    const nyttNavn = valgt && finn(valgt, "[data-navn]");
    if (!nyttNavn) return;
    // Alle målingene først, så ingenting må regnes ut på nytt underveis.
    const til = kort.map((k) => k.getBoundingClientRect());
    const tilNavn = maalNavn(nyttNavn);

    lag(ny, "bak").append(gammelt.el);
    // Fagene følger med kortet ned og blir borte.
    tonUt(gammelt.el, 260);
    flytt(gammelt.el, { transform: "none" }, { transform: ned(til[nr].top - fra.top) });
    kort.forEach((k, i) => {
      if (i > nr) inn(k, { transform: ned(window.innerHeight - til[i].top + 24) }, { transform: "none" }, { delay: (i - nr - 1) * 30 });
      else if (i < nr) {
        inn(k, { transform: `${ned(fra.top - til[i].top)} scale(0.94)` });
        // De er høyere enn toppen av det åpne kortet, så de vises først når det er på vei ned.
        tonInn(k, 60, 120);
      }
    });
    inn(
      valgt,
      { transform: ned(fra.top - til[nr].top), clipPath: `inset(-30px -30px ${til[nr].height - hodehoyde}px -30px)` },
      { transform: "none", clipPath: "inset(-30px -30px -120px -30px)" },
    );
    flyttNavn(nyttNavn, fraNavn, tilNavn, fraNavn.x - fra.left - (tilNavn.x - til[nr].left), fraNavn.y - fra.top - (tilNavn.y - til[nr].top));
    const tekst = finn(valgt, "[data-tekst]");
    if (tekst) tonInn(tekst, 220);
    const topp = finn(ny, "[data-topp]");
    if (topp) tonInn(topp, 160);
  };
}

// Mellom et fag på kortet og selve fagsiden. Navnet og streken går i takt, så
// streken alltid er under navnet. Teksten mellom dem kommer når de er framme.
function flyFag(fraEl: HTMLElement, visning: HTMLElement, malet: (ny: HTMLElement) => HTMLElement | null): Overgang | null {
  const navn = finn(fraEl, "[data-navn]");
  if (rolig() || !navn) return null;
  const fraNavn = maalNavn(navn);
  const strek = finn(fraEl, "[data-strek]");
  const fraStrek = strek?.getBoundingClientRect();
  navn.dataset.flyr = "";
  if (strek) strek.dataset.flyr = "";
  const gammel = avtrykk(visning, "[data-flyr]");
  delete navn.dataset.flyr;
  if (strek) delete strek.dataset.flyr;

  return (ny) => {
    const el = malet(ny);
    const nyttNavn = el && finn(el, "[data-navn]");
    if (!el || !nyttNavn) return;
    const nyStrek = finn(el, "[data-strek]");
    const tilNavn = maalNavn(nyttNavn);
    const tilStrek = nyStrek?.getBoundingClientRect();
    const flater = alle(ny, "[data-flate], [data-topp]");
    const kanter = alle(ny, "[data-kant]");
    const topptekst = alle(ny, "[data-topp] > *");
    const rader = alle(ny, "[data-rute], ol > li").filter((x) => x !== el);
    lag(ny, "bak").append(gammel.el);
    tonUt(gammel.el, 240);
    // Teksten går før flaten, så gammel og ny tekst ikke ligger oppå hverandre.
    for (const x of alle(gammel.el, "[data-rute], [data-topp] > *, ol > li")) tonUt(x, 110);

    flyttNavn(nyttNavn, fraNavn, tilNavn);
    if (nyStrek && tilStrek && fraStrek) {
      inn(
        nyStrek,
        { transform: `${ned(fraStrek.top - tilStrek.top, fraStrek.left - tilStrek.left)} scaleX(${fraStrek.width / tilStrek.width})`, transformOrigin: "0 0" },
        { transform: "none", transformOrigin: "0 0" },
      );
    }
    const tekst = finn(el, "[data-tekst]");
    if (tekst) tonInn(tekst, 360);
    for (const x of flater) tonInn(x, 0, 240);
    for (const x of kanter) tonInn(x, 240, 200);
    for (const x of topptekst) tonInn(x, 220, 260);
    for (const x of rader) tonInn(x, 110, 320);
  };
}

export const apneFaget = (visning: HTMLElement, rad: HTMLElement) =>
  flyFag(rad.closest<HTMLElement>("[data-rute]") ?? rad, visning, (ny) => ny);

export const lukkFaget = (visning: HTMLElement, fagId: string) =>
  flyFag(visning, visning, (ny) => finn(ny, `[data-rute="${CSS.escape(fagId)}"]`));
