"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { ArrowRight, Bilde, Close, Dokument, Kamera, Mikrofon, Pen } from "@/components/icons";
import { Lydopptak, MAKS_LYD_MIN, type Lyd } from "@/components/notater/Lydopptak";
import { lagEgetTema, notatfeiltekst, type Notatkilde } from "@/lib/egne";
import { Filfeil, filtype, krympBilde, lesFil, MAKS_BILDER, MAKS_FIL_MB, MAKS_TEKST, type Filtype, type LestFil } from "@/lib/notatfiler";
import { temaHref } from "@/lib/pensum";

// Skjemaet for et nytt tema fra egne notater (app/notater/ny): ta bilde
// (kameraet på mobilen), velg bilder fra kamerarullen, last opp en fil (PDF,
// Word, PowerPoint, OpenDocument, tekst), spill inn lyd eller skriv/lim inn tekst. Bildene
// krympes og filene leses her i nettleseren (lib/notatfiler.ts); så sendes alt
// til serverfunksjonen «notater», og eleven går til temasiden, som viser
// fremdriften.

type Del =
  | { id: number; type: "bilde"; fra: "kamera" | "bilde"; data: string; navn: string }
  | { id: number; type: "fil"; fil: LestFil }
  | { id: number; type: "leser"; navn: string };

let neste = 1;

export function Notatskjema() {
  const router = useRouter();
  const [deler, setDeler] = useState<Del[]>([]);
  const [tekst, setTekst] = useState("");
  const [skriver, setSkriver] = useState(false);
  const [opptar, setOpptar] = useState(false);
  const [lyd, setLyd] = useState<Lyd | null>(null);
  const [navn, setNavn] = useState("");
  const [fag, setFag] = useState("");
  const [feil, setFeil] = useState<string | null>(null);
  const [sender, setSender] = useState(false);
  const tekstfelt = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const bilder = deler.filter((d): d is Extract<Del, { type: "bilde" }> => d.type === "bilde");
  const filer = deler.filter((d): d is Extract<Del, { type: "fil" }> => d.type === "fil");
  const leser = deler.some((d) => d.type === "leser");
  const pdfer = filer.filter((f) => f.fil.type === "pdf");
  const harNoe = bilder.length > 0 || filer.length > 0 || tekst.trim().length > 0 || !!lyd;

  // Leser valgte filer: bilder krympes, dokumenter blir tekst. Hver fil får en
  // plass i lista med en gang («Leser …»), så rekkefølgen beholdes.
  async function legg(liste: FileList | null, fra: "kamera" | "bilde" | "fil") {
    if (!liste?.length) return;
    setFeil(null);
    const nye = Array.from(liste);
    const ledig = MAKS_BILDER - bilder.length;
    let antallBilder = 0;
    const plasser = nye.map((fil) => ({ fil, id: neste++, type: filtype(fil) }));
    const godtatt = plasser.filter((p) => {
      if (p.type === "bilde") {
        antallBilder++;
        return antallBilder <= ledig;
      }
      return true;
    });
    if (antallBilder > ledig) setFeil(`Du kan ha høyst ${MAKS_BILDER} bilder i ett tema.`);
    setDeler((d) => [...d, ...godtatt.map((p) => ({ id: p.id, type: "leser" as const, navn: p.fil.name }))]);
    // Én PDF om gangen (den sendes som den er).
    let harPdf = pdfer.length > 0;
    for (const p of godtatt) {
      try {
        let ny: Del;
        if (p.type === "bilde") {
          ny = { id: p.id, type: "bilde", fra: fra === "kamera" ? "kamera" : "bilde", data: await krympBilde(p.fil), navn: p.fil.name };
        } else {
          if (p.type === "pdf" && harPdf) throw new Filfeil("Du kan ha én PDF om gangen.");
          const lest = await lesFil(p.fil);
          if (lest.type === "pdf") harPdf = true;
          ny = { id: p.id, type: "fil", fil: lest };
        }
        setDeler((d) => d.map((x) => (x.id === p.id ? ny : x)));
      } catch (e) {
        setDeler((d) => d.filter((x) => x.id !== p.id));
        setFeil(e instanceof Filfeil ? e.message : `Kunne ikke lese «${p.fil.name}».`);
      }
    }
  }

  const fjern = (id: number) => setDeler((d) => d.filter((x) => x.id !== id));

  async function send() {
    if (!harNoe || leser || sender) return;
    setFeil(null);
    const tekster = [
      ...filer.flatMap((f) => (f.fil.type === "pdf" ? [] : [`Fra «${f.fil.navn}»:\n${f.fil.tekst}`])),
      ...(tekst.trim() ? [tekst.trim()] : []),
    ];
    const samlet = tekster.join("\n\n");
    const pdf = filer.find((f) => f.fil.type === "pdf");
    const filtyper: Filtype[] = [
      ...bilder.map((b) => b.fra),
      ...filer.map((f) => f.fil.type as Filtype),
      ...(tekst.trim() ? (["limt-inn"] as const) : []),
      ...(lyd ? ([lyd.navn === "Lydopptak" ? "lyd" : "lydfil"] as const) : []),
    ];
    const kilde: Notatkilde = {
      navn: navn.trim() || undefined,
      fag: fag.trim() || undefined,
      tekst: samlet.slice(0, MAKS_TEKST) || undefined,
      bilder: bilder.map((b) => b.data),
      pdf: pdf && pdf.fil.type === "pdf" ? { navn: pdf.fil.navn, data: pdf.fil.data } : null,
      lyd: lyd ? { data: lyd.data, type: lyd.type, sekunder: lyd.sekunder } : null,
      filtyper: [...new Set(filtyper)],
    };
    const storrelse =
      (kilde.tekst?.length ?? 0) +
      kilde.bilder!.reduce((n, b) => n + b.length, 0) +
      (kilde.pdf?.data.length ?? 0) +
      (kilde.lyd?.data.length ?? 0);
    // En PDF på 10 MB blir ca. 13,4 MB som tekst, pluss bildene (krympet).
    if (storrelse > 16_000_000) {
      setFeil("Det er for mye på én gang. Fjern noen bilder eller bruk en mindre fil.");
      return;
    }
    setSender(true);
    try {
      const temaId = await lagEgetTema(kilde);
      router.push(temaHref("/tema", temaId));
    } catch (e) {
      setFeil(notatfeiltekst(e));
      setSender(false);
    }
  }

  return (
    <main id="innhold" className="flex-1 px-5 sm:px-8 pt-12 sm:pt-16 pb-28 max-w-3xl w-full mx-auto flex flex-col gap-10">
      <div className="flex flex-col gap-4 rise">
        <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
          Lag øvinger fra notatene dine
        </h1>
        <p className="text-lg text-ink-soft max-w-[52ch]">
          Ta bilde av notatene, et utdrag fra boka eller tavla, last opp et dokument – eller spill inn deg selv mens du
          forklarer. Studer lager flashcards, sammendrag, tankekart, quiz og miniprøve av det.
        </p>
      </div>

      {/* Kildene. Filvelgerne er skjult bak etikettene; på mobil åpner «Ta bilde» kameraet. */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Kilde id={`${id}-kamera`} ikon={<Kamera size={24} />} tittel="Ta bilde" tekst="Med kameraet" nr={0}>
          <input
            id={`${id}-kamera`}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={sender}
            onChange={(e) => {
              void legg(e.target.files, "kamera");
              e.target.value = "";
            }}
          />
        </Kilde>
        <Kilde id={`${id}-bilder`} ikon={<Bilde size={24} />} tittel="Velg bilder" tekst={`Opptil ${MAKS_BILDER} sider`} nr={1}>
          <input
            id={`${id}-bilder`}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={sender}
            onChange={(e) => {
              void legg(e.target.files, "bilde");
              e.target.value = "";
            }}
          />
        </Kilde>
        <Kilde id={`${id}-fil`} ikon={<Dokument size={24} />} tittel="Last opp fil" tekst="PDF, Word, PowerPoint" nr={2}>
          <input
            id={`${id}-fil`}
            type="file"
            accept=".pdf,.docx,.pptx,.odt,.odp,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain"
            multiple
            className="sr-only"
            disabled={sender}
            onChange={(e) => {
              void legg(e.target.files, "fil");
              e.target.value = "";
            }}
          />
        </Kilde>
        <button
          type="button"
          disabled={sender}
          onClick={() => setOpptar(true)}
          className="kilde rise trykk relative"
          style={{ animationDelay: "270ms" }}
          aria-expanded={opptar || !!lyd}
        >
          <span className="absolute right-2.5 top-2.5 rounded-md bg-merke text-pa-merke px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]">
            Nytt
          </span>
          <span className="kilde-ikon" aria-hidden="true">
            <Mikrofon size={24} />
          </span>
          <span className="font-semibold">Spill inn</span>
          <span className="text-xs text-muted">Les opp eller forklar</span>
        </button>
        <button
          type="button"
          disabled={sender}
          onClick={() => {
            setSkriver(true);
            window.setTimeout(() => tekstfelt.current?.focus(), 0);
          }}
          className="kilde rise trykk col-span-2 sm:col-span-1"
          style={{ animationDelay: "340ms" }}
          aria-expanded={skriver}
        >
          <span className="kilde-ikon" aria-hidden="true">
            <Pen size={24} />
          </span>
          <span className="font-semibold">Skriv inn</span>
          <span className="text-xs text-muted">Eller lim inn tekst</span>
        </button>
      </div>

      <p className="-mt-6 text-xs text-muted">
        Maks {MAKS_FIL_MB} MB per fil, {MAKS_BILDER} bilder og {MAKS_LYD_MIN} minutter lyd. Store bilder krympes automatisk.
      </p>

      {(deler.length > 0 || skriver || opptar || lyd) && (
        <section aria-labelledby={`${id}-lagt-til`} className="flex flex-col gap-4 rise-rask">
          <h2 id={`${id}-lagt-til`} className="text-sm font-medium text-muted">
            Det du har lagt til
          </h2>
          {bilder.length > 0 && (
            <ul className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {bilder.map((b, i) => (
                <li key={b.id} className="relative aspect-[3/4] rounded-xl overflow-hidden border border-border bg-sunken">
                  {/* eslint-disable-next-line @next/next/no-img-element -- forhåndsvisning av elevens eget bilde (data-URL) */}
                  <img src={b.data} alt={`Side ${i + 1}`} className="size-full object-cover" />
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-foreground/80 text-background px-1.5 py-0.5 text-xs font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <Fjern navn={`side ${i + 1}`} onFjern={() => fjern(b.id)} disabled={sender} />
                </li>
              ))}
            </ul>
          )}
          {deler.some((d) => d.type === "fil" || d.type === "leser") && (
            <ul className="flex flex-col gap-2">
              {deler.map((d) =>
                d.type === "leser" ? (
                  <li key={d.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
                    <span className="size-2 rounded-full bg-primary notat-puls" aria-hidden="true" />
                    Leser {d.navn} …
                  </li>
                ) : d.type === "fil" ? (
                  <li key={d.id} className="relative flex items-center gap-3 rounded-xl border border-border bg-surface pl-4 pr-12 py-3">
                    <Dokument size={20} className="shrink-0 text-primary" />
                    <span className="min-w-0 flex flex-col">
                      <span className="text-sm font-semibold truncate">{d.fil.navn}</span>
                      <span className="text-xs text-muted">
                        {d.fil.type === "pdf"
                          ? `PDF · ${(d.fil.storrelse / 1024 / 1024).toFixed(1).replace(".", ",")} MB`
                          : `${d.fil.tekst.length.toLocaleString("nb-NO")} tegn lest`}
                      </span>
                    </span>
                    <Fjern navn={d.fil.navn} onFjern={() => fjern(d.id)} disabled={sender} />
                  </li>
                ) : null
              )}
            </ul>
          )}
          {(opptar || lyd) && <Lydopptak lyd={lyd} onEndre={setLyd} disabled={sender} />}
          {skriver && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-tekst`} className="text-sm font-semibold">
                Notatene dine
              </label>
              <textarea
                ref={tekstfelt}
                id={`${id}-tekst`}
                value={tekst}
                onChange={(e) => setTekst(e.target.value)}
                rows={8}
                maxLength={MAKS_TEKST}
                disabled={sender}
                placeholder="Skriv eller lim inn notatene her."
                className="rounded-xl border-[1.5px] border-border-strong bg-background px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-primary placeholder:text-faint resize-y"
              />
              <span className="text-xs text-muted tabular-nums text-right">
                {tekst.length.toLocaleString("nb-NO")} / {MAKS_TEKST.toLocaleString("nb-NO")}
              </span>
            </div>
          )}
        </section>
      )}

      <details className="group rounded-2xl border border-border bg-surface">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-5 py-4 text-sm font-semibold flex items-center justify-between gap-3">
          Navn og fag (valgfritt)
          <span className="text-muted text-xs font-medium group-open:hidden">Studer foreslår selv</span>
        </summary>
        <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
          <Felt id={`${id}-navn`} etikett="Navn på temaet" verdi={navn} onEndre={setNavn} maks={120} hint="For eksempel «Fotosyntese»" />
          <Felt id={`${id}-fag`} etikett="Fag" verdi={fag} onEndre={setFag} maks={80} hint="For eksempel «Naturfag»" />
        </div>
      </details>

      <div className="flex flex-col gap-3">
        {feil && (
          <p role="alert" className="text-sm text-danger-ink">
            {feil}
          </p>
        )}
        <button
          type="button"
          onClick={send}
          disabled={!harNoe || leser || sender}
          className="trykk trykk-blaa group w-full sm:w-fit inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-white px-6 py-4 text-base font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:pointer-events-none"
        >
          {sender ? "Sender notatene …" : leser ? "Leser filene …" : "Lag øvinger"}
          {!sender && !leser && <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />}
        </button>
        <p className="text-xs text-muted max-w-[60ch]">
          Notatene sendes til KI-tjenesten vi bruker for å lese dem. Bildene, filene og lyden lagres ikke – bare teksten og
          øvingene, til du sletter temaet. Notatene må handle om et skolefag. Last bare opp det du har lov til å bruke, og
          ikke personopplysninger om andre.
        </p>
      </div>
    </main>
  );
}

function Kilde({
  id,
  ikon,
  tittel,
  tekst,
  nr,
  children,
}: {
  id: string;
  ikon: React.ReactNode;
  tittel: string;
  tekst: string;
  nr: number;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={id} className="kilde rise trykk" style={{ animationDelay: `${60 + nr * 70}ms` }}>
      {children}
      <span className="kilde-ikon" aria-hidden="true">
        {ikon}
      </span>
      <span className="font-semibold">{tittel}</span>
      <span className="text-xs text-muted">{tekst}</span>
    </label>
  );
}

function Fjern({ navn, onFjern, disabled }: { navn: string; onFjern: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onFjern}
      disabled={disabled}
      aria-label={`Fjern ${navn}`}
      className="absolute right-1.5 top-1.5 size-8 rounded-full bg-foreground/80 text-background inline-flex items-center justify-center hover:bg-foreground disabled:opacity-50"
    >
      <Close size={16} />
    </button>
  );
}

function Felt({
  id,
  etikett,
  verdi,
  onEndre,
  maks,
  hint,
}: {
  id: string;
  etikett: string;
  verdi: string;
  onEndre: (v: string) => void;
  maks: number;
  hint: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {etikett}
      </label>
      <input
        id={id}
        value={verdi}
        onChange={(e) => onEndre(e.target.value)}
        maxLength={maks}
        placeholder={hint}
        className="rounded-xl border-[1.5px] border-border-strong bg-background px-4 py-3 text-[15px] outline-none focus:border-primary placeholder:text-faint"
      />
    </div>
  );
}
