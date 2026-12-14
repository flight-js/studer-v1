"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useTilgang } from "@/lib/auth";
import * as lyd from "@/lib/lyd";
import {
  OKTER_PER_RUNDE,
  avsluttPomodoro,
  avsluttSporsmal,
  erOvingsside,
  erPause,
  rytme,
  steg,
  usePomodoro,
  type Overgang,
  type Pomodoro,
} from "@/lib/pomodoro";
import { useOktvakt } from "@/lib/oktsteg";

// Pomodoro-klokka sett fra resten av appen (ligger i rot-layouten):
// - Fokus: en liten knapp nede i hjørnet («Fokus · økt 2»), uten nedtelling –
//   eleven skal øve, ikke se på klokka. Knappen fører til økta (/metoder/pomodoro).
// - Pause: hele skjermen blir en pause med stor nedtelling, en pusteguide og
//   et råd. De siste ti sekundene tikker det, og når pausen er over, spilles en
//   treklang. Er fanen skjult, kommer et varsel fra nettleseren.
// - Klar: pausen er over, og eleven starter neste økt selv.
// Bare for Premium – uten Premium vises ingenting.

const Pauseskjerm = dynamic(() => import("./Pauseskjerm").then((m) => m.Pauseskjerm));

function varsle(tittel: string, tekst: string) {
  try {
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification(tittel, { body: tekst, tag: "studer-pomodoro", icon: "/icon.svg" });
    }
  } catch {
    // Noen nettlesere (iOS) har ikke varsler i vanlige faner.
  }
}

function reager(overgang: Overgang, p: Pomodoro) {
  if (overgang === "fokus-ferdig") {
    if (p.lyd) lyd.fokusSlutt();
    const lang = p.okt % OKTER_PER_RUNDE === 0;
    const r = rytme(p.rytme);
    varsle("Pause!", `Økt ${p.okt} er ferdig. Ta ${lang ? r.langpause : r.pause} minutter pause.`);
  } else if (overgang === "pause-ferdig") {
    if (p.lyd) lyd.pauseSlutt();
    varsle("Pausen er over", `Klar for økt ${p.okt + 1}?`);
  }
}

export function Pomodorolag() {
  const p = usePomodoro();
  const { laster, premium } = useTilgang();
  const aktiv = !!p && !laster && premium;

  // Under økta spør vi før eleven går til sider som ikke er øving (profilen,
  // konkurransen …), og før tilbakeknappen på økta-siden viser temavalget.
  useOktvakt(
    aktiv
      ? { ...avsluttSporsmal, fri: erOvingsside, sti: "/metoder/pomodoro", grense: 2, avslutt: avsluttPomodoro }
      : null
  );

  // Flytt klokka fram når fasen er over – med et tidsur til slutten av fasen,
  // og når fanen blir synlig igjen (tidsur står stille i skjulte faner).
  useEffect(() => {
    if (!aktiv || !p || p.fase === "klar") return;
    const sjekk = () => {
      const overgang = steg();
      if (overgang) reager(overgang, p);
    };
    const t = window.setTimeout(sjekk, Math.max(0, p.slutt - Date.now()) + 30);
    document.addEventListener("visibilitychange", sjekk);
    window.addEventListener("focus", sjekk);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", sjekk);
      window.removeEventListener("focus", sjekk);
    };
  }, [aktiv, p]);

  // Lyd etter en ny innlasting: lås opp ved første trykk.
  useEffect(() => {
    if (!aktiv) return;
    // Last ned pausen mens eleven øver, før klokka ringer.
    void import("./Pauseskjerm").catch(() => {});
    const fjern = lyd.laasOppVedTrykk();
    return () => {
      window.removeEventListener("pointerdown", fjern);
      window.removeEventListener("keydown", fjern);
    };
  }, [aktiv]);

  if (!aktiv || !p) return null;
  if (erPause(p.fase) || p.fase === "klar") return <Pauseskjerm p={p} />;
  return <Fokusknapp p={p} />;
}

function Fokusknapp({ p }: { p: Pomodoro }) {
  const sti = usePathname();
  if (sti === "/metoder/pomodoro") return null;
  return (
    <Link
      href="/metoder/pomodoro"
      aria-label={`Pomodoro: fokus, økt ${p.okt}. Gå til økta.`}
      className="rise fixed z-50 left-4 bottom-[max(1rem,env(safe-area-inset-bottom))] inline-flex items-center gap-2 rounded-full bg-foreground text-background pl-3 pr-4 py-2 text-sm font-semibold shadow-lift hover:bg-primary transition-colors"
    >
      <span className="pomodoro-prikk size-2 rounded-full bg-merke" aria-hidden="true" />
      Fokus
      <span className="text-background/60 font-medium">· økt {p.okt}</span>
    </Link>
  );
}
