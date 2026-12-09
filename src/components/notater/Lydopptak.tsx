"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Close, Mikrofon, Stopp } from "@/components/icons";

// Lydopptak til «Øv med egne notater»: eleven leser opp eller forklarer
// notatene, eller laster opp en lydfil (talememo). Opptaket blir en data-URL
// som sendes til serverfunksjonen «notater», som gjør talen om til tekst.
// Lyden lagres ikke – bare teksten. Opptil 15 minutter.

export type Lyd = { data: string; type: string; sekunder: number; navn: string };

export const MAKS_LYD_MIN = 15;
const MAKS_LYD_MB = 10;
const STOLPER = 28;

// Formatene serveren tar imot (se LYDTYPER i supabase/functions/notater).
const TYPER: Record<string, string> = {
  webm: "audio/webm",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
};
const GODTATT = new Set(["audio/webm", "audio/ogg", "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave", "audio/flac"]);

const ingen = () => () => {};
const kanTaOpp = () =>
  typeof window !== "undefined" && typeof window.MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

function velgFormat(): string | undefined {
  for (const t of ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"]) {
    if (MediaRecorder.isTypeSupported?.(t)) return t;
  }
  return undefined;
}

const lesDataUrl = (blob: Blob) =>
  new Promise<string>((ok, feil) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => feil(r.error);
    r.readAsDataURL(blob);
  });

type Opptak = { recorder: MediaRecorder; strom: MediaStream; ctx: AudioContext | null; raf: number; tid: number; start: number };

// Slår av mikrofonen, målingen og klokka.
function avsluttOpptak(ref: { current: Opptak | null }) {
  const o = ref.current;
  if (!o) return;
  cancelAnimationFrame(o.raf);
  window.clearInterval(o.tid);
  o.strom.getTracks().forEach((t) => t.stop());
  void o.ctx?.close().catch(() => {});
  ref.current = null;
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Lydopptak({
  lyd,
  onEndre,
  disabled,
}: {
  lyd: Lyd | null;
  onEndre: (lyd: Lyd | null) => void;
  disabled?: boolean;
}) {
  const stotter = useSyncExternalStore(ingen, kanTaOpp, () => false);
  const [tilstand, setTilstand] = useState<"klar" | "tar-opp" | "behandler">("klar");
  const [sekunder, setSekunder] = useState(0);
  const [feil, setFeil] = useState<string | null>(null);
  const opptak = useRef<Opptak | null>(null);
  const stolper = useRef<HTMLDivElement>(null);
  const filvelger = useRef<HTMLInputElement>(null);
  // Forhåndsvisning av lyden (en blob-URL, ryddes når lyden byttes).
  const [url, setUrl] = useState<string | null>(null);

  const rydd = () => avsluttOpptak(opptak);
  useEffect(() => () => avsluttOpptak(opptak), []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function ferdig(blob: Blob, varighet: number, navn: string) {
    setTilstand("behandler");
    try {
      if (blob.size > MAKS_LYD_MB * 1024 * 1024) {
        setFeil(`Lyden er for stor (over ${MAKS_LYD_MB} MB). Ta opp en kortere bit.`);
        setTilstand("klar");
        return;
      }
      const data = await lesDataUrl(blob);
      const type = (blob.type || "audio/webm").split(";")[0].toLowerCase();
      setUrl(URL.createObjectURL(blob));
      onEndre({ data, type, sekunder: Math.round(varighet), navn });
    } catch {
      setFeil("Kunne ikke lese opptaket. Prøv igjen.");
    }
    setTilstand("klar");
  }

  async function start() {
    setFeil(null);
    let strom: MediaStream;
    try {
      strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setFeil("Fikk ikke tilgang til mikrofonen. Tillat mikrofonen for Studer i nettleseren, og prøv igjen.");
      return;
    }
    const format = velgFormat();
    const recorder = new MediaRecorder(strom, { mimeType: format, audioBitsPerSecond: 48_000 });
    const biter: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && biter.push(e.data);
    recorder.onstop = () => {
      const varighet = (Date.now() - (opptak.current?.start ?? Date.now())) / 1000;
      rydd();
      void ferdig(new Blob(biter, { type: recorder.mimeType || format || "audio/webm" }), varighet, "Lydopptak");
    };

    // Lydnivået som stolper som ruller fra høyre mot venstre (rett i DOM-en,
    // ikke i React-state): et nytt nivå omtrent hvert 70. millisekund.
    let ctx: AudioContext | null = null;
    let raf = 0;
    try {
      ctx = new AudioContext();
      const analyse = ctx.createAnalyser();
      analyse.fftSize = 1024;
      ctx.createMediaStreamSource(strom).connect(analyse);
      const verdier = new Uint8Array(analyse.fftSize);
      const nivaer = new Array<number>(STOLPER).fill(0);
      let sist = 0;
      const tegn = (t: number) => {
        if (t - sist > 70) {
          sist = t;
          analyse.getByteTimeDomainData(verdier);
          let sum = 0;
          for (let i = 0; i < verdier.length; i++) sum += ((verdier[i] - 128) / 128) ** 2;
          nivaer.shift();
          nivaer.push(Math.min(1, Math.sqrt(sum / verdier.length) * 3.2));
          const el = stolper.current;
          if (el) {
            for (let i = 0; i < el.children.length; i++) {
              (el.children[i] as HTMLElement).style.transform = `scaleY(${0.1 + nivaer[i] * 0.9})`;
            }
          }
        }
        raf = requestAnimationFrame(tegn);
        if (opptak.current) opptak.current.raf = raf;
      };
      raf = requestAnimationFrame(tegn);
    } catch {
      ctx = null;
    }

    const startTid = Date.now();
    const tid = window.setInterval(() => {
      const s = (Date.now() - startTid) / 1000;
      setSekunder(s);
      if (s >= MAKS_LYD_MIN * 60 && recorder.state === "recording") recorder.stop();
    }, 250);
    opptak.current = { recorder, strom, ctx, raf, tid, start: startTid };
    setSekunder(0);
    recorder.start(1000);
    setTilstand("tar-opp");
  }

  function stopp() {
    const o = opptak.current;
    if (o && o.recorder.state !== "inactive") o.recorder.stop();
  }

  function lastOpp(fil: File | undefined) {
    if (!fil) return;
    setFeil(null);
    const ending = fil.name.toLowerCase().split(".").pop() ?? "";
    const type = GODTATT.has(fil.type) ? fil.type : TYPER[ending];
    if (!type) {
      setFeil("Den lydfilen kan ikke brukes. Bruk m4a, mp3, wav, ogg eller webm.");
      return;
    }
    const blob = fil.type === type ? fil : new Blob([fil], { type });
    // Lengden leses fra filen; serveren trenger den bare til loggen.
    const a = new Audio();
    const u = URL.createObjectURL(fil);
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      URL.revokeObjectURL(u);
      void ferdig(blob, Number.isFinite(a.duration) ? a.duration : 0, fil.name);
    };
    a.onerror = () => {
      URL.revokeObjectURL(u);
      void ferdig(blob, 0, fil.name);
    };
    a.src = u;
  }

  const fjern = () => {
    setUrl(null);
    onEndre(null);
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      {lyd ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="stempel-pop grid place-items-center size-10 shrink-0 rounded-full bg-success text-white">
              <Check size={18} />
            </span>
            <span className="flex flex-col min-w-0 flex-1">
              <span className="font-semibold truncate">{lyd.navn}</span>
              <span className="text-sm text-muted tabular-nums">
                {lyd.sekunder ? `${mmss(lyd.sekunder)} · ` : ""}gjøres om til tekst når du lager øvingene
              </span>
            </span>
            <button
              type="button"
              onClick={fjern}
              disabled={disabled}
              aria-label="Fjern lydopptaket"
              className="size-9 shrink-0 rounded-full text-muted hover:text-foreground hover:bg-sunken inline-flex items-center justify-center disabled:opacity-50"
            >
              <Close size={18} />
            </button>
          </div>
          {url && <audio src={url} controls className="w-full h-10" />}
        </div>
      ) : tilstand === "tar-opp" ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <span className="relative grid place-items-center size-12 shrink-0">
              <span className="opptak-puls absolute inset-0 rounded-full bg-danger/30" aria-hidden="true" />
              <span className="relative size-4 rounded-full bg-danger" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="font-semibold">Tar opp …</span>
              <span className="text-sm text-muted tabular-nums" aria-live="off">
                {mmss(sekunder)} av {MAKS_LYD_MIN}:00
              </span>
            </span>
            <button
              type="button"
              onClick={stopp}
              className="trykk trykk-blekk ml-auto inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-4 py-3 text-sm font-semibold"
            >
              <Stopp size={16} />
              Stopp
            </button>
          </div>
          <div ref={stolper} className="flex items-center gap-1 h-12" aria-hidden="true">
            {Array.from({ length: STOLPER }, (_, i) => (
              <span key={i} className="flex-1 h-full rounded-full bg-primary origin-center [transform:scaleY(0.12)] transition-transform duration-75" />
            ))}
          </div>
          <span className="h-1 rounded-full bg-sunken overflow-hidden" aria-hidden="true">
            <span className="block h-full bg-danger" style={{ width: `${Math.min(100, (sekunder / (MAKS_LYD_MIN * 60)) * 100)}%` }} />
          </span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {stotter && (
            <button
              type="button"
              onClick={() => void start()}
              disabled={disabled || tilstand === "behandler"}
              className="trykk group inline-flex items-center gap-3 self-start rounded-full bg-danger text-white pl-2 pr-5 py-2 text-base font-semibold hover:brightness-110 disabled:opacity-50 [--kant:color-mix(in_oklab,var(--danger)_60%,black)]"
            >
              <span className="grid place-items-center size-10 rounded-full bg-white/15 transition-transform duration-200 group-hover:scale-110">
                <Mikrofon size={20} />
              </span>
              {tilstand === "behandler" ? "Gjør klar …" : "Start opptak"}
            </button>
          )}
          <span className="text-sm text-muted leading-snug">
            {stotter ? "Les opp notatene eller forklar stoffet med egne ord. " : ""}
            Opptil {MAKS_LYD_MIN} minutter.{" "}
            <button
              type="button"
              onClick={() => filvelger.current?.click()}
              disabled={disabled}
              className="font-semibold text-foreground underline decoration-border-strong decoration-2 underline-offset-4 hover:decoration-foreground"
            >
              {stotter ? "Eller last opp en lydfil" : "Last opp en lydfil"}
            </button>
          </span>
          <input
            ref={filvelger}
            type="file"
            accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm,.flac"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              lastOpp(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      )}
      {feil && (
        <p role="alert" className="text-sm text-danger-ink">
          {feil}
        </p>
      )}
    </div>
  );
}
