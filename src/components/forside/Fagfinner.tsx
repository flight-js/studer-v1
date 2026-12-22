"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bryter } from "@/components/forside/Bryter";
import { KATALOG, TELLING } from "@/lib/forsidedata";

gsap.registerPlugin(ScrollTrigger);

// «Finn faget ditt» på forsiden: hele pensum som prikker – én prikk per tema,
// én rad per fag, én blokk per trinn – og fagene som lenker under. Prikkene
// ligger strødd utover og samler seg til kartet mens man ruller ned til det.
// Velger man trinn, lyser prikkene for trinnet opp (og på smale skjermer zoomer
// kartet inn på dem). Peker man på et fag, blir raden dets gul. Kremhvitt er
// altså trinnet man har valgt, og gult er faget man peker på.
//
// Kartet er pynt (aria-hidden); trinnknappene og faglenkene er de ekte
// kontrollene. Fagene for alle trinn ligger i HTML-en, så Google finner dem.

type Prikk = { blokk: number; rad: number; kol: number; tema: string };

const PRIKKER: Prikk[] = KATALOG.flatMap((t, blokk) =>
  t.fag.flatMap((f, rad) => f.temaer.map((navn, kol) => ({ blokk, rad, kol, tema: `${f.navn} · ${navn}` }))),
);
const TEMAER_I_TRINN = KATALOG.map((t) => t.fag.reduce((s, f) => s + f.temaer.length, 0));

const PAPIR = [247, 244, 238];
const GUL = [246, 224, 94];
const ETIKETT = 22;
const RADGAP = 18;
const KOLGAP = 2; // i prikker (minst)
const BOLGE = 0.7; // hvor mye senere prikkene lengst unna skifter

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

// kam: punktet på kartet som står midt i flaten, og hvor mye det forstørres.
type Kamera = { x: number; y: number; z: number };
type Tilstand = { a: Float32Array; g: Float32Array; k: Float32Array; etiketter: Float32Array; kam: Kamera; zoom: number };

// Fast «tilfeldig» tall mellom 0 og 1, så strøet er likt hver gang.
const slump = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

// Hvor mange trinn lyset og gulfargen rundes av til når prikkene tegnes.
const LYSTRINN = 50;
const GULTRINN = 12;

const HELE = -1; // hele kartet, ikke noe trinn valgt ennå

export function Fagfinner() {
  const rot = useRef<HTMLDivElement>(null);
  const flate = useRef<HTMLDivElement>(null);
  const lerret = useRef<HTMLCanvasElement>(null);
  const gaaTil = useRef<(trinn: number, fag: number) => void>(() => {});
  const [trinn, setTrinn] = useState(0);
  const [fag, setFag] = useState(-1);
  const [tema, setTema] = useState<string | null>(null);
  // Kartet viser alt til man har rullet ned til det; så lyser trinnet opp.
  const [startet, setStartet] = useState(false);

  useEffect(() => {
    const rotEl = rot.current;
    const flateEl = flate.current;
    const canvas = lerret.current;
    const ctx = canvas?.getContext("2d");
    if (!rotEl || !flateEl || !canvas || !ctx) return;

    const rolig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = PRIKKER.length;
    // Safari før versjon 16 mangler roundRect og får firkanter i stedet.
    const RUNDE = typeof ctx.roundRect === "function";
    let pitch = 10;
    let w = 0;
    let h = 0;
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    let avstand = new Float32Array(n); // 0–1 fra der bølgen starter
    let blokkPos: { x: number; y: number }[] = [];
    let kanZoome = false;
    let valgt = { trinn: HELE, fag: -1 };
    let hover = -1;
    let skrift = "500 12px system-ui";
    let etikettFarge = "";
    const stro1 = Float32Array.from(xs, (_, i) => slump(i + 1));
    const stro2 = Float32Array.from(xs, (_, i) => slump(i + 5001));
    const stro3 = Float32Array.from(xs, (_, i) => slump(i + 9001));
    // 0: prikkene ligger strødd, 1: de står på plass i kartet.
    const samling = { v: 1 };

    // Lysstyrke, gulhet og størrelse for hver prikk når noe er valgt.
    const tilstand = (t: number, f: number): Tilstand => {
      const a = new Float32Array(n);
      const g = new Float32Array(n);
      const k = new Float32Array(n).fill(1);
      PRIKKER.forEach((p, i) => {
        if (t === HELE) a[i] = 0.55;
        else if (p.blokk !== t) a[i] = f < 0 ? 0.15 : 0.1;
        else if (f < 0) a[i] = 0.92;
        else if (p.rad === f) {
          a[i] = 1;
          g[i] = 1;
          k[i] = 1.2;
        } else a[i] = 0.36;
      });
      const etiketter = Float32Array.from(KATALOG, (_, b) => (t === HELE ? 0.75 : b === t ? 1 : 0.35));
      let kam: Kamera = { x: w / 2, y: h / 2, z: 1 };
      if (kanZoome && t !== HELE) {
        const bredde = BLOKK_BREDDE[t] * pitch;
        const hoyde = KATALOG[t].fag.length * pitch;
        kam = {
          x: blokkPos[t].x + bredde / 2,
          y: blokkPos[t].y + ETIKETT + hoyde / 2,
          z: Math.max(1, Math.min(4, (w * 0.8) / bredde, (h * 0.84) / hoyde)),
        };
      }
      return { a, g, k, etiketter, kam, zoom: kanZoome && t !== HELE ? 1 : 0 };
    };

    let fra: Tilstand;
    let til: Tilstand;
    // p går jevnt; hver prikk har sin egen myke overgang, senere jo lenger
    // unna den er. m er den samme overgangen for kameraet og etikettene.
    const fremdrift = { p: 1, m: 1 };
    let bolge = 0;
    const myk = (v: number) => v * v * (3 - 2 * v);
    const andel = (i: number) =>
      myk(Math.min(1, Math.max(0, fremdrift.p * (1 + bolge) - avstand[i] * bolge)));
    const bland = (a: number, b: number, q: number) => a + (b - a) * q;
    const kameraNa = (): Kamera => ({
      x: bland(fra.kam.x, til.kam.x, fremdrift.m),
      y: bland(fra.kam.y, til.kam.y, fremdrift.m),
      z: Math.exp(bland(Math.log(fra.kam.z), Math.log(til.kam.z), fremdrift.m)),
    });

    const oppsett = () => {
      const r = flateEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      w = Math.round(r.width);
      h = Math.round(r.height);
      // Største prikkavstand som får plass i både bredden og høyden.
      const o = w >= 900 ? BRED : SMAL;
      let p = Math.min(18, w / enheter(o));
      while (p > 3 && totalHoyde(o, p) > h) p -= 0.25;
      pitch = p;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      skrift = `500 12px ${getComputedStyle(document.body).fontFamily}`;
      etikettFarge = `rgb(${PAPIR.join(",")})`;
      kanZoome = o === SMAL && pitch < 11;

      // Midtstilt på smale skjermer, langs venstre kant ellers.
      const bredder = kolBredder(o);
      const x0 = o === SMAL ? (w - enheter(o) * pitch) / 2 : 0;
      // På brede flater fordeles plassen som er til overs, mellom kolonnene.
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
      gsap.killTweensOf(fremdrift);
      fremdrift.p = fremdrift.m = 1;
      til = tilstand(valgt.trinn, valgt.fag);
      fra = til;
      tegn();
    };

    const tegn = () => {
      if (!w) return;
      const dpr = canvas.width / w;
      const kam = kameraNa();
      const tx = w / 2 - kam.x * kam.z;
      const ty = h / 2 - kam.y * kam.z;
      const zoom = bland(fra.zoom, til.zoom, fremdrift.m);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Etikettene tones ut når kartet zoomes inn; da sier bildeteksten
      // hvilket trinn det er.
      const samlet = samling.v;
      if (zoom < 0.99) {
        ctx.font = skrift;
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = etikettFarge;
        KATALOG.forEach((t, b) => {
          ctx.globalAlpha = bland(fra.etiketter[b], til.etiketter[b], fremdrift.m) * (1 - zoom) * samlet ** 4;
          ctx.fillText(t.navn, blokkPos[b].x * kam.z + tx, blokkPos[b].y * kam.z + ty + 13);
        });
      }

      ctx.setTransform(dpr * kam.z, 0, 0, dpr * kam.z, dpr * tx, dpr * ty);
      // Prikker med samme lys og farge tegnes i ett strøk. Med 898 prikker er
      // det forskjellen på jevnt og hakkete på eldre mobiler.
      const strok = new Map<number, Path2D>();
      for (let i = 0; i < n; i++) {
        const q = andel(i);
        const g = bland(fra.g[i], til.g[i], q);
        let s = pitch * 0.68 * bland(fra.k[i], til.k[i], q);
        let x = xs[i];
        let y = ys[i];
        let lys = i === hover ? 1 : bland(fra.a[i], til.a[i], q);
        if (samlet < 1) {
          // Hver prikk går i en liten bue fra der den ligger, til plassen sin.
          // De til venstre kommer først, så kartet bygges som en linje tekst.
          const t1 = stro1[i];
          const t2 = stro2[i];
          const vent = (xs[i] / w) * 0.34 + t1 * 0.16;
          const e = 1 - (1 - Math.min(1, Math.max(0, (samlet - vent) / 0.5))) ** 3;
          const bue = Math.sin(e * Math.PI) * (t1 - 0.5) * 110;
          x = bland(t1 * w * 1.1 - w * 0.05, x, e) + bue;
          y = bland(t2 * h * 1.3 - h * 0.15, y, e) + bue * 0.6;
          s *= bland(0.45 + stro3[i] * 0.9, 1, e);
          lys *= bland(0.25 + t2 * 0.5, 1, e);
        }
        // Utenfor utsnittet når kartet er zoomet inn.
        const sx = x * kam.z + tx;
        const sy = y * kam.z + ty;
        const kant = s * kam.z;
        if (sx < -kant || sx > w + kant || sy < -kant || sy > h + kant) continue;
        const nokkel = Math.round(lys * LYSTRINN) * 100 + Math.round(g * GULTRINN);
        let sti = strok.get(nokkel);
        if (!sti) strok.set(nokkel, (sti = new Path2D()));
        // I fart synes ikke de runde hjørnene, og firkanter er mye billigere.
        if (samlet < 0.95 || !RUNDE) sti.rect(x - s / 2, y - s / 2, s, s);
        else sti.roundRect(x - s / 2, y - s / 2, s, s, s * 0.28);
      }
      strok.forEach((sti, nokkel) => {
        const g = (nokkel % 100) / GULTRINN;
        ctx.globalAlpha = Math.floor(nokkel / 100) / LYSTRINN;
        ctx.fillStyle = `rgb(${PAPIR.map((v, i) => Math.round(bland(v, GUL[i], g))).join(",")})`;
        ctx.fill(sti);
      });
      if (hover >= 0) {
        const s = pitch * 0.68 + 5 / kam.z;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = etikettFarge;
        ctx.lineWidth = 1.5 / kam.z;
        ctx.beginPath();
        if (RUNDE) ctx.roundRect(xs[hover] - s / 2, ys[hover] - s / 2, s, s, s * 0.3);
        else ctx.rect(xs[hover] - s / 2, ys[hover] - s / 2, s, s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    // Gå til et nytt valg fra der animasjonen er nå, også midt i en overgang.
    gaaTil.current = (nyttTrinn, nyttFag) => {
      if (!w || (nyttTrinn === valgt.trinn && nyttFag === valgt.fag)) return;
      const nyBlokk = nyttTrinn !== valgt.trinn;
      const kam = kameraNa();
      fra = {
        a: Float32Array.from(fra.a, (v, i) => bland(v, til.a[i], andel(i))),
        g: Float32Array.from(fra.g, (v, i) => bland(v, til.g[i], andel(i))),
        k: Float32Array.from(fra.k, (v, i) => bland(v, til.k[i], andel(i))),
        etiketter: Float32Array.from(fra.etiketter, (v, b) => bland(v, til.etiketter[b], fremdrift.m)),
        zoom: bland(fra.zoom, til.zoom, fremdrift.m),
        kam,
      };
      valgt = { trinn: nyttTrinn, fag: nyttFag };
      til = tilstand(nyttTrinn, nyttFag);
      // Et nytt trinn brer seg utover som lys fra midten av blokka. Et nytt
      // fag skifter med en gang, så det følger musa.
      bolge = nyBlokk ? BOLGE : 0;
      if (nyBlokk && nyttTrinn !== HELE) {
        const cx = blokkPos[nyttTrinn].x + (BLOKK_BREDDE[nyttTrinn] * pitch) / 2;
        const cy = blokkPos[nyttTrinn].y + ETIKETT + (KATALOG[nyttTrinn].fag.length * pitch) / 2;
        const d = Float32Array.from(xs, (x, i) => Math.hypot(x - cx, ys[i] - cy));
        const maks = Math.max(...d) || 1;
        avstand = d.map((v) => v / maks);
      }
      gsap.killTweensOf(fremdrift);
      if (rolig()) {
        fremdrift.p = fremdrift.m = 1;
        return tegn();
      }
      const varighet = nyBlokk ? 1 : 0.28;
      fremdrift.p = fremdrift.m = 0;
      // Tegnes fra den siste av de to, når begge verdiene er nye.
      gsap.to(fremdrift, { p: 1, duration: varighet, ease: "none" });
      gsap.to(fremdrift, { m: 1, duration: varighet, ease: "power3.inOut", onUpdate: tegn });
    };

    // Prikken under pekeren. slakk: hvor langt utenfor (fingre treffer dårligere).
    const prikkVed = (e: MouseEvent, slakk: number) => {
      const b = canvas.getBoundingClientRect();
      const kam = kameraNa();
      const mx = (e.clientX - b.left - w / 2) / kam.z + kam.x;
      const my = (e.clientY - b.top - h / 2) / kam.z + kam.y;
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
    const visPrikk = (i: number) => {
      if (i === hover) return;
      hover = i;
      setTema(i >= 0 ? PRIKKER[i].tema : null);
      canvas.style.cursor = i >= 0 ? "pointer" : "";
      tegn();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") visPrikk(prikkVed(e, 0.5));
    };
    const onLeave = () => visPrikk(-1);
    const onKlikk = (e: MouseEvent) => {
      const i = prikkVed(e, 1.4);
      if (i < 0) return;
      visPrikk(i);
      setStartet(true);
      setTrinn(PRIKKER[i].blokk);
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onKlikk);

    oppsett();
    const ro = new ResizeObserver(oppsett);
    ro.observe(flateEl);
    document.fonts?.ready.then(oppsett);

    // Prikkene samler seg mens kartet rulles inn. Når de er på plass, lyser det
    // valgte trinnet opp. De er ferdige senest når overskriften står øverst på
    // skjermen, også på lave skjermer.
    const seksjon = flateEl.closest("section") ?? flateEl;
    const samlet = () => {
      const iSeksjonen = flateEl.getBoundingClientRect().top - seksjon.getBoundingClientRect().top;
      return `top ${Math.round(Math.max(window.innerHeight * 0.4, iSeksjonen + 32))}px`;
    };
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        samling,
        { v: 0 },
        {
          v: 1,
          ease: "none",
          scrollTrigger: { trigger: flateEl, start: "top bottom", end: samlet, scrub: 0.9 },
          onUpdate: () => {
            tegn();
            if (samling.v > 0.985) setStartet(true);
          },
        },
      );
      tegn();
      return () => {
        samling.v = 1;
        tegn();
      };
    });
    mm.add("(prefers-reduced-motion: reduce)", () => setStartet(true));

    return () => {
      mm.revert();
      gsap.killTweensOf(fremdrift);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onKlikk);
    };
  }, []);

  useEffect(() => {
    gaaTil.current(startet ? trinn : HELE, startet ? fag : -1);
  }, [trinn, fag, startet]);

  const velgTrinn = (i: number) => {
    setStartet(true);
    setTema(null);
    setFag(-1);
    setTrinn(i);
  };

  const t = KATALOG[trinn];
  const bildetekst =
    tema ??
    (!startet
      ? `${TELLING.temaer} temaer i ${TELLING.fag} fag`
      : fag >= 0
        ? `${t.fag[fag].navn} · ${t.fag[fag].temaer.length} temaer`
        : `${t.navn} · ${t.fag.length} fag · ${TEMAER_I_TRINN[trinn]} temaer`);

  return (
    <div ref={rot}>
      <Bryter
        navn="Velg trinn"
        valg={KATALOG}
        valgt={trinn}
        velg={velgTrinn}
        className="grid grid-cols-4 sm:inline-grid sm:grid-cols-7"
        knapp="min-h-11 px-2 sm:px-5"
      />

      {/* På smale skjermer går kartet helt ut til kantene av skjermen. */}
      <div ref={flate} className="fs-kart relative -mx-5 sm:-mx-8 lg:mx-0 mt-4 lg:mt-12 h-[19rem] sm:h-[26rem] lg:h-[25rem]">
        <canvas ref={lerret} aria-hidden="true" className="absolute inset-0 size-full touch-manipulation" />
      </div>
      <p aria-hidden="true" className="mt-3 lg:mt-6 text-sm text-background/70 tabular-nums truncate">
        {bildetekst}
      </p>

      <div className="mt-4">
        <div className="lg:min-h-[16.5rem]">
          {KATALOG.map((x, i) => (
            <div key={x.id} hidden={i !== trinn}>
              <h3 className="sr-only">Fag på {x.navn}</h3>
              <ul onPointerLeave={() => setFag(-1)} className="fag-inn grid grid-cols-2 lg:grid-cols-4 gap-x-6 lg:gap-x-8 border-t border-natt-linje">
                {x.fag.map((f, j) => (
                  <li key={f.id} className="flex border-b border-natt-linje">
                    {/* Til den åpne fagsiden (/pensum), som Google også finner. */}
                    <Link
                      href={`/pensum/${f.id}`}
                      onPointerEnter={(e) => e.pointerType !== "touch" && setFag(j)}
                      onFocus={() => setFag(j)}
                      onBlur={() => setFag(-1)}
                      className="flex-1 min-w-0 min-h-11 py-2.5 flex items-center text-[15px] leading-tight text-background/85 hover:text-merke focus-visible:text-merke transition-colors duration-200"
                    >
                      <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{f.navn}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-background/65">
          Mangler faget ditt?{" "}
          <Link
            href="/forslag"
            className="font-semibold text-background underline decoration-background/30 decoration-2 underline-offset-4 hover:decoration-merke transition-colors duration-200"
          >
            Send oss et forslag
          </Link>
        </p>
      </div>
    </div>
  );
}
