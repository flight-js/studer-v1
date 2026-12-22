"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bryter } from "@/components/forside/Bryter";
import { HELE, lagPrikkekart, PRIKKER, type Prikkekart } from "@/components/forside/prikkekart";
import { KATALOG, TELLING } from "@/lib/forsidedata";

gsap.registerPlugin(ScrollTrigger);

// «Finn faget ditt» på forsiden: hele pensum som prikker (prikkekart.ts) og
// fagene som lenker under. Kartet glir inn når man kommer til det, og så lyser
// det valgte trinnet opp (på smale skjermer går kartet nærmere). Peker man på et
// fag, blir raden dets gul. Kremhvitt er altså trinnet man har valgt, og gult er
// faget man peker på.
//
// Kartet er pynt (aria-hidden); trinnknappene og faglenkene er de ekte
// kontrollene. Fagene for alle trinn ligger i HTML-en, så Google finner dem.

const TEMAER_I_TRINN = KATALOG.map((t) => t.fag.reduce((s, f) => s + f.temaer.length, 0));

export function Fagfinner() {
  const flate = useRef<HTMLDivElement>(null);
  const lerret = useRef<HTMLCanvasElement>(null);
  const kart = useRef<Prikkekart | null>(null);
  const [trinn, setTrinn] = useState(0);
  const [fag, setFag] = useState(-1);
  const [tema, setTema] = useState<string | null>(null);
  // Hele kartet vises først; så lyser trinnet opp.
  const [startet, setStartet] = useState(false);

  useEffect(() => {
    const flateEl = flate.current;
    const canvas = lerret.current;
    if (!flateEl || !canvas) return;
    const rolig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const k = lagPrikkekart(flateEl, canvas, rolig);
    if (!k) return;
    kart.current = k;

    // Trinnet lyser opp mens de siste prikkene ennå faller på plass, så det
    // hele blir én bevegelse.
    let lysOpp: gsap.core.Tween | undefined;
    const kom = ScrollTrigger.create({
      trigger: flateEl,
      start: () => (rolig() ? "top bottom" : "top 80%"),
      once: true,
      onEnter: () => {
        k.inn();
        lysOpp = gsap.delayedCall(rolig() ? 0 : 0.95, () => setStartet(true));
      },
    });

    let merket = -1;
    const merk = (i: number) => {
      if (i === merket) return;
      merket = i;
      setTema(i >= 0 ? PRIKKER[i].tema : null);
      canvas.style.cursor = i >= 0 ? "pointer" : "";
      k.merk(i);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") merk(k.ved(e, 0.5));
    };
    const onLeave = () => merk(-1);
    const onKlikk = (e: MouseEvent) => {
      const i = k.ved(e, 1.4);
      if (i < 0) return;
      merk(i);
      setStartet(true);
      setTrinn(PRIKKER[i].blokk);
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onKlikk);

    return () => {
      kom.kill();
      lysOpp?.kill();
      k.stopp();
      kart.current = null;
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onKlikk);
    };
  }, []);

  useEffect(() => {
    kart.current?.velg(startet ? trinn : HELE, startet ? fag : -1);
  }, [trinn, fag, startet]);

  const velgTrinn = (i: number) => {
    kart.current?.inn();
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
    <div>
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
