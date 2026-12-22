import { gsap } from "gsap";
import { KATALOG } from "@/lib/forsidedata";
import { fjaer } from "@/lib/fjaer";

// Prikkekartet i «Finn faget ditt» (Fagfinner.tsx), tegnet på et lerret: én
// prikk per tema, én rad per fag, én blokk per trinn.
//
// All bevegelse går gjennom samme fjær (lib/fjaer.ts), så en ny bevegelse tar
// over der den forrige var, med farten i behold. Prikker som ligger ved siden av
// hverandre, beveger seg nesten likt. Da ser kartet ut som én flate i bevegelse.

type Prikk = { blokk: number; rad: number; kol: number; tema: string };

export const PRIKKER: Prikk[] = KATALOG.flatMap((t, blokk) =>
  t.fag.flatMap((f, rad) => f.temaer.map((navn, kol) => ({ blokk, rad, kol, tema: `${f.navn} · ${navn}` }))),
);

const PAPIR = [247, 244, 238];
const GUL = [246, 224, 94];
const ETIKETT = 22;
const RADGAP = 18;
const KOLGAP = 2; // i prikker (minst)

// Hvor kvikke fjærene er (se lib/fjaer.ts).
const INN = 4.4; // kartet kommer inn
const TRINN = 6.5; // lyset når man velger trinn
const FAG = 13; // raden til faget man peker på
const KAMERA = 4.6;
// Sekunder før bevegelsen når prikken lengst unna.
const INN_BOLGE = 0.7;
const TRINN_BOLGE = 0.5;
const FAG_BOLGE = 0.16;
const PULS = 4; // hvor mye prikkene hever seg når lyset går forbi

const BLOKK_BREDDE = KATALOG.map((t) => Math.max(...t.fag.map((f) => f.temaer.length)));

// Oppsett: rader av celler, og blokkene som står over hverandre i hver celle.
// På brede flater ligger alt i én rad med fire kolonner; på smale står
// ungdomsskolen øverst og videregående under. Påbygg er på Vg3-nivå og står
// under Vg3. Kolonnebredden følger faget med flest temaer.
type Oppsett = number[][][];
const BRED: Oppsett = [[[0, 1], [2, 3], [4], [5, 6]]];
const SMAL: Oppsett = [
  [[0], [1], [2]],
  [[3], [4], [5, 6]],
];
const kolBredder = (o: Oppsett) => o[0].map((_, k) => Math.max(...o.flatMap((rad) => rad[k].map((b) => BLOKK_BREDDE[b]))));
const enheter = (o: Oppsett) => kolBredder(o).reduce((s, v) => s + v, 0) + KOLGAP * (o[0].length - 1);
// Høyden på en rad og hele kartet i piksler, for en gitt prikkavstand.
const radHoyde = (rad: number[][], pitch: number) =>
  Math.max(
    ...rad.map((celle) => celle.reduce((s, b, i) => s + (i > 0 ? RADGAP : 0) + ETIKETT + KATALOG[b].fag.length * pitch, 0)),
  );
const totalHoyde = (o: Oppsett, pitch: number) =>
  o.reduce((s, rad) => s + radHoyde(rad, pitch), 0) + RADGAP * (o.length - 1);

// Hvor mange trinn lyset og gulfargen rundes av til når prikkene tegnes.
const LYSTRINN = 90;
const GULTRINN = 16;

const bland = (a: number, b: number, q: number) => a + (b - a) * q;

export const HELE = -1; // hele kartet, ikke noe trinn valgt ennå

export type Prikkekart = {
  // La kartet komme inn. Kalles én gang, når flaten er i bildet.
  inn: () => void;
  // Vis et trinn (eller HELE) og eventuelt et fag (eller -1).
  velg: (trinn: number, fag: number) => void;
  // Prikken på et sted i vinduet, eller -1. slakk: hvor mange prikker utenfor
  // man kan treffe (fingre treffer dårligere enn mus).
  ved: (e: MouseEvent, slakk: number) => number;
  merk: (prikk: number) => void;
  stopp: () => void;
};

export function lagPrikkekart(flate: HTMLElement, canvas: HTMLCanvasElement, rolig: () => boolean): Prikkekart | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // Safari før versjon 16 mangler roundRect og får firkanter i stedet.
  const RUNDE = typeof ctx.roundRect === "function";

  const n = PRIKKER.length;
  const tall = () => new Float32Array(n);
  let pitch = 10;
  let w = 0;
  let h = 0;
  const xs = tall();
  const ys = tall();
  let blokkPos: { x: number; y: number }[] = [];
  let kanZoome = false;
  let valgt = { trinn: HELE, fag: -1 };
  let merket = -1;
  let skrift = "";

  // Hver prikk har lys, gulhet og størrelse, og er forskjøvet fra plassen sin
  // mens kartet kommer inn. Hver verdi har sted, fart og mål. nytt er målet som
  // gjelder først når bølgen når fram til prikken (start).
  const verdi = () => ({ x: tall(), v: tall(), mal: tall(), nytt: tall() });
  const lys = verdi();
  const gul = verdi();
  const str = verdi();
  const sideveis = verdi();
  const opp = verdi();
  const start = tall();
  const venter = new Uint8Array(n);
  const fri = new Uint8Array(n); // har begynt å komme inn
  let puls = 0;
  let kvikk = INN;
  const navn = { x: new Float32Array(KATALOG.length), v: new Float32Array(KATALOG.length), mal: new Float32Array(KATALOG.length) };
  // Kameraet: punktet midt i flaten, logaritmen av forstørrelsen (så zoomen
  // føles jevn), og hvor langt vi er mellom hele kartet (0) og ett trinn (1).
  const kam = { x: new Float32Array(4), v: new Float32Array(4), mal: new Float32Array(4) };

  let tid = 0;
  let gaar = false;
  let kommet = false;

  const maalKamera = () => {
    const t = valgt.trinn;
    if (!kanZoome || t === HELE) return kam.mal.set([w / 2, h / 2, 0, 0]);
    const bredde = BLOKK_BREDDE[t] * pitch;
    const hoyde = KATALOG[t].fag.length * pitch;
    kam.mal.set([
      blokkPos[t].x + bredde / 2,
      blokkPos[t].y + ETIKETT + hoyde / 2,
      Math.log(Math.max(1, Math.min(4, (w * 0.8) / bredde, (h * 0.84) / hoyde))),
      1,
    ]);
  };

  // Lys, gulhet og størrelse for hver prikk når dette er valgt.
  const settNytt = () => {
    const { trinn, fag } = valgt;
    PRIKKER.forEach((p, i) => {
      const iRaden = p.blokk === trinn && p.rad === fag;
      lys.nytt[i] =
        trinn === HELE ? 0.5 : p.blokk !== trinn ? (fag < 0 ? 0.15 : 0.1) : fag < 0 ? 0.92 : iRaden ? 1 : 0.36;
      gul.nytt[i] = iRaden ? 1 : 0;
      str.nytt[i] = iRaden ? 1.18 : 1;
    });
    navn.mal.set(KATALOG.map((_, b) => (trinn === HELE ? 0.75 : b === trinn ? 1 : 0.35)));
  };

  const iMaal = () => {
    [lys, gul, str].forEach((u) => {
      u.mal.set(u.nytt);
      u.x.set(u.nytt);
      u.v.fill(0);
    });
    [sideveis, opp, navn, kam].forEach((u) => {
      u.x.set(u.mal);
      u.v.fill(0);
    });
    venter.fill(0);
    fri.fill(1);
  };

  const tegn = () => {
    if (!w) return;
    const dpr = canvas.width / w;
    const z = Math.exp(kam.x[2]);
    const tx = w / 2 - kam.x[0] * z;
    const ty = h / 2 - kam.x[1] * z;
    const zoomet = kam.x[3];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Etikettene tones ut når kartet zoomes inn; da sier bildeteksten hvilket
    // trinn det er.
    if (zoomet < 0.99) {
      ctx.font = skrift;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = `rgb(${PAPIR.join(",")})`;
      KATALOG.forEach((t, b) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, navn.x[b] * (1 - zoomet)));
        ctx.fillText(t.navn, blokkPos[b].x * z + tx, blokkPos[b].y * z + ty + 13);
      });
    }

    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * tx, dpr * ty);
    // Prikker med samme lys og farge tegnes i ett strøk. Med 898 prikker er det
    // forskjellen på jevnt og hakkete på eldre mobiler.
    const strok = new Map<number, Path2D>();
    for (let i = 0; i < n; i++) {
      const s = pitch * 0.68 * str.x[i];
      const x = xs[i] + sideveis.x[i];
      const y = ys[i] + opp.x[i];
      // På vei inn kan prikken ligge under kanten av flaten: ton den ut der.
      const under = Math.max(0, (y - h + pitch / 2) / (pitch * 1.5));
      const a = i === merket ? 1 : lys.x[i] * (1 - Math.min(1, under));
      if (a < 0.006) continue;
      // Utenfor utsnittet når kartet er zoomet inn.
      const sx = x * z + tx;
      const sy = y * z + ty;
      const kant = s * z;
      if (sx < -kant || sx > w + kant || sy < -kant || sy > h + kant) continue;
      const nokkel = Math.round(Math.min(1, a) * LYSTRINN) * 100 + Math.round(Math.min(1, Math.max(0, gul.x[i])) * GULTRINN);
      let sti = strok.get(nokkel);
      if (!sti) strok.set(nokkel, (sti = new Path2D()));
      if (RUNDE) sti.roundRect(x - s / 2, y - s / 2, s, s, s * 0.28);
      else sti.rect(x - s / 2, y - s / 2, s, s);
    }
    strok.forEach((sti, nokkel) => {
      const g = (nokkel % 100) / GULTRINN;
      ctx.globalAlpha = Math.floor(nokkel / 100) / LYSTRINN;
      ctx.fillStyle = `rgb(${PAPIR.map((v, i) => Math.round(bland(v, GUL[i], g))).join(",")})`;
      ctx.fill(sti);
    });
    if (merket >= 0) {
      const s = pitch * 0.68 + 5 / z;
      const [x, y] = [xs[merket] - s / 2, ys[merket] - s / 2];
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgb(${PAPIR.join(",")})`;
      ctx.lineWidth = 1.5 / z;
      ctx.beginPath();
      if (RUNDE) ctx.roundRect(x, y, s, s, s * 0.3);
      else ctx.rect(x, y, s, s);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const tikk = (_: number, ms: number) => {
    // Etter en pause (fanen var skjult) fortsetter bevegelsen der den var.
    const dt = Math.min(ms, 34) / 1000;
    tid += dt;
    let igjen = false;
    for (let i = 0; i < n; i++) {
      if (!venter[i]) continue;
      if (tid < start[i]) {
        igjen = true;
        continue;
      }
      venter[i] = 0;
      fri[i] = 1;
      lys.mal[i] = lys.nytt[i];
      gul.mal[i] = gul.nytt[i];
      str.mal[i] = str.nytt[i];
      str.v[i] += puls;
    }
    const uro = Math.max(
      fjaer(lys.x, lys.v, lys.mal, kvikk, dt, fri),
      fjaer(gul.x, gul.v, gul.mal, kvikk, dt, fri),
      fjaer(str.x, str.v, str.mal, kvikk, dt, fri),
      fjaer(sideveis.x, sideveis.v, sideveis.mal, INN, dt, fri) / 40,
      fjaer(opp.x, opp.v, opp.mal, INN, dt, fri) / 40,
      fjaer(navn.x, navn.v, navn.mal, TRINN, dt),
      fjaer(kam.x, kam.v, kam.mal, KAMERA, dt) / 40,
    );
    if (!igjen && uro < 0.002) {
      iMaal();
      gsap.ticker.remove(tikk);
      gaar = false;
    }
    tegn();
  };
  const kjor = () => {
    if (rolig()) {
      iMaal();
      return tegn();
    }
    if (gaar) return;
    gaar = true;
    gsap.ticker.add(tikk);
  };

  const oppsett = () => {
    const r = flate.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nySkrift = `500 12px ${getComputedStyle(document.body).fontFamily}`;
    if (Math.round(r.width) === w && Math.round(r.height) === h && nySkrift === skrift) return tegn();
    skrift = nySkrift;
    w = Math.round(r.width);
    h = Math.round(r.height);
    // Største prikkavstand som får plass i både bredden og høyden.
    const o = w >= 900 ? BRED : SMAL;
    // På smale skjermer tones kartet ut mot kantene, så det får litt luft der.
    let p = Math.min(18, (o === SMAL ? w * 0.88 : w) / enheter(o));
    while (p > 3 && totalHoyde(o, p) > h) p -= 0.25;
    pitch = p;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    kanZoome = o === SMAL && pitch < 11;

    // Midtstilt på smale skjermer, langs venstre kant ellers. På brede flater
    // fordeles plassen som er til overs, mellom kolonnene.
    const bredder = kolBredder(o);
    const x0 = o === SMAL ? (w - enheter(o) * pitch) / 2 : 0;
    const kolgap =
      o === SMAL ? KOLGAP * pitch : (w - bredder.reduce((s, v) => s + v, 0) * pitch) / (bredder.length - 1);
    blokkPos = KATALOG.map(() => ({ x: 0, y: 0 }));
    let radTopp = Math.max(0, (h - totalHoyde(o, pitch)) / 2);
    o.forEach((rad) => {
      rad.forEach((celle, k) => {
        const x = x0 + bredder.slice(0, k).reduce((s, v) => s + v, 0) * pitch + k * kolgap;
        let y = radTopp;
        celle.forEach((b) => {
          blokkPos[b] = { x, y };
          y += ETIKETT + KATALOG[b].fag.length * pitch + RADGAP;
        });
      });
      radTopp += radHoyde(rad, pitch) + RADGAP;
    });
    PRIKKER.forEach((q, i) => {
      xs[i] = blokkPos[q.blokk].x + q.kol * pitch + pitch / 2;
      ys[i] = blokkPos[q.blokk].y + ETIKETT + q.rad * pitch + pitch / 2;
    });
    maalKamera();
    kam.x.set(kam.mal);
    kam.v.fill(0);
    tegn();
  };

  const inn = () => {
    if (kommet || !w) return;
    kommet = true;
    settNytt();
    navn.mal.fill(0); // trinnene får navn når prikkene er på plass
    // Kartet ligger som et bølgende klede litt under plassen sin, og glir opp
    // og glatter seg ut fra venstre mot høyre.
    for (let i = 0; i < n; i++) {
      const u = xs[i] / w;
      const v = ys[i] / h;
      sideveis.x[i] = 20 * Math.cos(u * 3.4 - v * 3.6) - 14;
      opp.x[i] = 54 + 26 * Math.sin(u * 6.2 + v * 1.9);
      str.x[i] = 0.3;
      start[i] = tid + (u * 0.8 + v * 0.2) * INN_BOLGE;
    }
    venter.fill(1);
    puls = 0;
    kvikk = INN;
    kjor();
  };

  const velg = (trinn: number, fag: number) => {
    if (!w || (trinn === valgt.trinn && fag === valgt.fag)) return;
    const nyttTrinn = trinn !== valgt.trinn;
    const forrige = valgt.trinn;
    valgt = { trinn, fag };
    settNytt();
    // Et nytt trinn brer seg som en ring i vann fra midten av blokka. Et fag
    // lyser opp fra venstre mot høyre, som når man leser raden.
    const cx = nyttTrinn && trinn !== HELE ? blokkPos[trinn].x + (BLOKK_BREDDE[trinn] * pitch) / 2 : 0;
    const cy = nyttTrinn && trinn !== HELE ? blokkPos[trinn].y + ETIKETT + (KATALOG[trinn].fag.length * pitch) / 2 : 0;
    for (let i = 0; i < n; i++) {
      // Trinnet man forlater, slukner med en gang, så lyset flytter seg.
      const vent = nyttTrinn
        ? PRIKKER[i].blokk === forrige
          ? 0
          : (Math.hypot(xs[i] - cx, ys[i] - cy) / Math.hypot(w, h)) ** 0.75 * TRINN_BOLGE
        : (PRIKKER[i].kol / 12) * FAG_BOLGE;
      // Prikker som ikke har kommet inn ennå, venter i hvert fall på sin tur.
      start[i] = venter[i] && !fri[i] ? Math.max(start[i], tid + vent) : tid + vent;
    }
    venter.fill(1);
    puls = nyttTrinn ? PULS : 0;
    kvikk = nyttTrinn ? TRINN : FAG;
    // Mellom to trinn på en smal skjerm løfter kameraet seg litt på veien.
    if (nyttTrinn && kam.x[3] > 0.5) kam.v[2] -= 1.5;
    maalKamera();
    kjor();
  };

  // Punktet i vinduet regnes om til kartet med det utsnittet som vises nå.
  const ved = (e: MouseEvent, slakk: number) => {
    const b = canvas.getBoundingClientRect();
    const z = Math.exp(kam.x[2]);
    const mx = (e.clientX - b.left - w / 2) / z + kam.x[0];
    const my = (e.clientY - b.top - h / 2) / z + kam.x[1];
    let best = -1;
    let kortest = pitch * slakk;
    for (let i = 0; i < n; i++) {
      const d = Math.max(Math.abs(xs[i] - mx), Math.abs(ys[i] - my));
      if (d <= kortest) {
        best = i;
        kortest = d;
      }
    }
    return best;
  };
  const merk = (prikk: number) => {
    merket = prikk;
    if (!gaar) tegn();
  };

  oppsett();
  const ro = new ResizeObserver(oppsett);
  ro.observe(flate);
  document.fonts?.ready.then(oppsett);

  return {
    inn,
    velg,
    ved,
    merk,
    stopp: () => {
      gsap.ticker.remove(tikk);
      ro.disconnect();
    },
  };
}
