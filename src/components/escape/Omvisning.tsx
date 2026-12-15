"use client";

import { useState } from "react";
import { ArrowRight } from "@/components/icons";
import { storForbokstav, type Kart, type Rom, type Sted } from "@/lib/escape/kart";
import { Plan, SCENE } from "./Plan";

const overskrift = {
  grav: "Funnet i Kongenes dal",
  salen: "Tyveriet i Louvre",
  huset: "Sommeren 1986",
  kaffebar: "En morgen i Wien",
};

const minne = (kart: Kart) => "studer.omvisning." + kart.id;

export function forsteBesok(kart: Kart) {
  if (!kart.historie) return false;
  try {
    return localStorage.getItem(minne(kart)) !== "sett";
  } catch {
    return true;
  }
}

type Stopp = { rom?: Rom; sted?: Sted };

export function Omvisning({ kart, onStart }: { kart: Kart; onStart: () => void }) {
  const [i, ga] = useState(0);
  const stopp: Stopp[] = [{}, ...kart.rom.flatMap((rom) => [
    { rom }, ...rom.steder.map((sted) => ({ rom, sted })),
  ])];
  const { rom, sted } = stopp[i];
  const siste = i === stopp.length - 1;
  const tittel = sted ? storForbokstav(sted.navn) : rom?.navn ?? overskrift[kart.id];
  const tekst = sted?.fakta ?? (rom ? kart.omRom?.[rom.nr - 1] : kart.historie);
  function ferdig() {
    try {
      localStorage.setItem(minne(kart), "sett");
    } catch {
      // Privat nettlesing uten lagring skal også fungere.
    }
    onStart();
  }
  const neste = () => siste ? ferdig() : ga(i + 1);
  return (
    <main id="innhold" className={SCENE.main}>
      <div className={SCENE.plan}>
        <Plan kart={kart} rom={rom?.nr ?? null} apne={0}
          steder={kart.rom.flatMap((r) => r.steder.map((s) => ({ rom: r.nr, plass: s.plass })))}
          lampe={rom && sted ? { rom: rom.nr, plass: sted.plass } : null}
          beskrivelse={tittel} onRom={(nr) => ga(stopp.findIndex((s) => s.rom?.nr === nr))}
          klikkbar={rom && sted ? `${rom.nr}-${sted.plass}` : null}
          onSted={(r, p) => {
            if (r === rom?.nr && p === sted?.plass) neste();
            else ga(stopp.findIndex((s) => s.rom?.nr === r && s.sted?.plass === p));
          }} />
      </div>
      <section className={SCENE.panel}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-lampe text-sm font-semibold">{rom ? `Rom ${rom.nr} av ${kart.rom.length}` : "Omvisning"}</span>
          <button type="button" onClick={ferdig} className="min-h-11 text-sm text-background/75 hover:text-background">
            Hopp over omvisningen
          </button>
        </div>
        <div className="flex gap-1.5 my-3" aria-hidden="true">
          {kart.rom.map((r) => <span key={r.nr} className={`h-1 flex-1 rounded-full ${r.nr <= (rom?.nr ?? 0) ? "bg-lampe" : "bg-natt-linje"}`} />)}
        </div>
        <div aria-live="polite" aria-atomic="true" className="min-h-40 py-3">
          <h1 className="font-display text-[34px] leading-tight font-semibold tracking-tight">{tittel}</h1>
          <p className="text-background/80 mt-3 text-[17px] leading-relaxed">{tekst}</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={neste} className="trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark">
            {siste ? "Start runden" : i ? "Neste" : "Start omvisningen"} <ArrowRight size={16} />
          </button>
          {i > 0 && <button type="button" className="px-3 min-h-11 text-sm font-semibold" onClick={() => ga(i - 1)}>Tilbake</button>}
          {rom && <span className="ml-auto text-sm text-background/65 tabular-nums">{sted ? `${sted.plass} / ${rom.steder.length}` : "5 steder"}</span>}
        </div>
      </section>
    </main>
  );
}
