"use client";

// Små lyder til Pomodoro-klokka, laget med Web Audio – ingen lydfiler å laste
// ned. Nettlesere slipper bare lyd gjennom etter at eleven har trykket på noe,
// så laasOppLyd() kalles fra knappen som starter økta. Etter en ny innlasting
// prøver vi igjen ved neste trykk på siden.

let ctx: AudioContext | null = null;

function kontekst(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

export function laasOppLyd() {
  kontekst();
}

// Lås opp ved første trykk etter innlasting, hvis en økt allerede går.
export function laasOppVedTrykk() {
  const en = () => {
    kontekst();
    window.removeEventListener("pointerdown", en);
    window.removeEventListener("keydown", en);
  };
  window.addEventListener("pointerdown", en);
  window.addEventListener("keydown", en);
  return en;
}

function tone(frekvens: number, start: number, lengde: number, styrke: number, type: OscillatorType = "sine") {
  const c = kontekst();
  if (!c || c.state !== "running") return;
  const t = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frekvens, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(styrke, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + lengde);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + lengde + 0.05);
}

// Et kort tikk de siste sekundene av pausen. Høyere tone jo nærmere null.
export function tikk(sekunderIgjen: number) {
  const hoy = sekunderIgjen <= 3;
  tone(hoy ? 1320 : 880, 0, hoy ? 0.16 : 0.09, hoy ? 0.16 : 0.08, "triangle");
}

// Pausen er over: en stigende treklang.
export function pauseSlutt() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.9 - i * 0.1, 0.14));
}

// Fokusøkta er over: en rolig, fallende klokke.
export function fokusSlutt() {
  [880, 659.25, 523.25].forEach((f, i) => tone(f, i * 0.18, 1.4, 0.12));
  tone(1760, 0, 0.6, 0.03);
}

// Kort bekreftelse når en økt starter.
export function start() {
  tone(659.25, 0, 0.18, 0.1);
  tone(987.77, 0.09, 0.3, 0.1);
}
