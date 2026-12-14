"use client";

import Link from "next/link";
import { samtaleutdrag, type Melding } from "../../supabase/functions/_shared/samtale";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Chat, Close, Lock } from "@/components/icons";
import { useAuth, useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { gullKnapp, PremiumMerke, useTilPremium } from "@/components/Las";
import { temaHref } from "@/lib/pensum";
import { gratisTil, PRIS, premiumKnapp } from "@/lib/priser";
import { supabase, supabaseKey, supabaseUrl } from "@/lib/supabase";
import { voksMedInnhold } from "@/lib/voksefelt";

// Chat med AI-hjelpen i et tema. Svaret strømmes fra edge-funksjonen «chat»
// (supabase/functions/chat), som har API-nøkkelen og holder bruksgrensene.
// Grensene er skjult: eleven får aldri se tall, bare en vennlig melding.
// Samtalen finnes bare her i nettleseren og forsvinner når siden lukkes.

const FORSLAG = ["Forklar temaet kort", "Hva er de viktigste begrepene?", "Gi meg en øvingsoppgave"];

const HENDELSE = "studer:spor-ai";

// Åpner AI-hjelpen og sender et spørsmål, f.eks. fra «Forklar»-knappen i quizen.
// Virker på sider som har <SporAi />.
export function sporAi(tekst: string) {
  window.dispatchEvent(new CustomEvent<string>(HENDELSE, { detail: tekst }));
}

type AiHandle = { send: (tekst: string) => void };

// Den flytende «Spør AI»-knappen med chatpanelet. Brukes i temasiden,
// flashcards, sammendrag og quiz. skjultTilBruk: knappen vises først når
// AI-hjelpen er åpnet med sporAi() – i quizen skal den ikke være en snarvei
// til svaret.
export function SporAi({
  temaId,
  temaNavn,
  fagNavn,
  skjultTilBruk = false,
}: {
  temaId: string;
  temaNavn: string;
  fagNavn: string;
  skjultTilBruk?: boolean;
}) {
  const [apen, setApen] = useState(false);
  const [brukt, setBrukt] = useState(false);
  const ai = useRef<AiHandle>(null);
  const { laster, innlogget, premium } = useTilgang();
  const laast = !laster && innlogget && !premium;
  // Uten Premium går «Spør AI» og «Forklar med AI» rett til prissiden.
  const tilPremium = useTilPremium();
  const laastRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    laastRef.current = laast ? () => tilPremium() : null;
  });

  useEffect(() => {
    if (!apen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setApen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [apen]);

  useEffect(() => {
    const onSpor = (e: Event) => {
      if (laastRef.current) return laastRef.current();
      setApen(true);
      setBrukt(true);
      ai.current?.send((e as CustomEvent<string>).detail);
    };
    window.addEventListener(HENDELSE, onSpor);
    return () => window.removeEventListener(HENDELSE, onSpor);
  }, []);

  return (
    <div className="fixed bottom-6 right-5 sm:right-8 z-50 flex flex-col items-end gap-3">
      <AiHjelp ref={ai} temaId={temaId} temaNavn={temaNavn} fagNavn={fagNavn} apen={apen} onLukk={() => setApen(false)} />
      {(!skjultTilBruk || brukt) && (
        <button
          onClick={() => (laast ? tilPremium() : setApen((v) => !v))}
          aria-expanded={apen}
          aria-controls="ai-panel"
          className={`flex items-center gap-2.5 h-13 pl-4 pr-5 rounded-2xl font-semibold text-sm shadow-lift transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
            laast && !apen ? "gull" : "bg-foreground text-background"
          }`}
        >
          {apen ? <Close size={20} /> : laast ? <Lock size={18} /> : <Chat size={20} />}
          {apen ? "Lukk" : "Spør AI"}
        </button>
      )}
    </div>
  );
}

function AiHjelp({
  ref,
  temaId,
  temaNavn,
  fagNavn,
  apen,
  onLukk,
}: {
  ref?: React.Ref<AiHandle>;
  temaId: string;
  temaNavn: string;
  fagNavn: string;
  apen: boolean;
  onLukk: () => void;
}) {
  const { bruker, laster } = useAuth();
  const { laster: tilgangLaster, premium, kanProve } = useTilgang();
  const [meldinger, setMeldinger] = useState<Melding[]>([]);
  const [utkast, setUtkast] = useState("");
  const [skriver, setSkriver] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);
  const liste = useRef<HTMLDivElement>(null);
  const felt = useRef<HTMLTextAreaElement>(null);
  // Innlogget uten Premium: hele panelet i gull, med et tilbud i stedet for samtalen.
  const iGull = !!bruker && !tilgangLaster && !premium;
  const avbryt = useRef<AbortController | null>(null);

  useEffect(() => () => avbryt.current?.abort(), []);

  // sporAi() sender via denne. Uten innlogging eller Premium åpnes bare
  // panelet, som da forklarer hva som trengs.
  const sendUtenfra = useRef<(tekst: string) => void>(() => {});
  useEffect(() => {
    sendUtenfra.current = (tekst) => {
      if (bruker && premium) send(tekst);
    };
  });
  useImperativeHandle(ref, () => ({ send: (tekst) => sendUtenfra.current(tekst) }), []);

  useEffect(() => {
    if (apen) felt.current?.focus();
  }, [apen]);

  // Feltet vokser med spørsmålet og krymper igjen når det er sendt.
  useLayoutEffect(() => voksMedInnhold(felt.current), [utkast, apen]);

  useEffect(() => {
    liste.current?.scrollTo({ top: liste.current.scrollHeight });
  }, [meldinger]);

  async function send(tekst: string) {
    const sporsmal = tekst.trim();
    if (!sporsmal || skriver) return;
    const samtale: Melding[] = [...meldinger, { rolle: "bruker", tekst: sporsmal }];
    setMeldinger([...samtale, { rolle: "assistent", tekst: "" }]);
    setUtkast("");
    setFeil(null);
    setSkriver(true);

    const kontroller = new AbortController();
    avbryt.current = kontroller;
    let svar = "";
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Chatfeil("Du må logge inn på nytt for å bruke AI-hjelpen.");

      const res = await fetch(`${supabaseUrl}/functions/v1/chat`, {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        // Send bare samtaledelen som chat-funksjonen bruker. Hele samtalen vises fortsatt lokalt.
        body: JSON.stringify({
          temaId,
          meldinger: samtaleutdrag(samtale),
        }),
        signal: kontroller.signal,
      });
      if (!res.ok || !res.body) throw new Chatfeil(await feiltekst(res));


      const leser = res.body.getReader();
      const dekoder = new TextDecoder();
      for (;;) {
        const { done, value } = await leser.read();
        if (done) break;
        svar += dekoder.decode(value, { stream: true });
        const delsvar = svar;
        setMeldinger([...samtale, { rolle: "assistent", tekst: delsvar }]);
      }
      if (!svar.trim()) throw new Chatfeil("Fikk ikke noe svar. Prøv å spørre på en annen måte.");
    } catch (e) {
      if (kontroller.signal.aborted) return;
      if (svar.trim()) {
        // Svaret ble brutt underveis – behold det som kom.
        setFeil("Svaret ble avbrutt. Spør gjerne igjen.");
      } else {
        // Ingenting kom fram: ta spørsmålet tilbake i feltet.
        setMeldinger(meldinger);
        setUtkast(sporsmal);
        setFeil(
          e instanceof Chatfeil
            ? e.message
            : e instanceof TypeError
              ? "Fikk ikke kontakt med serveren. Sjekk nettet."
              : "AI-hjelpen svarer ikke akkurat nå. Prøv igjen om litt."
        );
      }
    } finally {
      if (avbryt.current === kontroller) avbryt.current = null;
      setSkriver(false);
    }
  }

  return (
    <div
      id="ai-panel"
      role="dialog"
      aria-label="AI-hjelp"
      hidden={!apen}
      className={`w-[min(24rem,calc(100vw-2.5rem))] border rounded-3xl shadow-lift flex flex-col ai-panel ${
        iGull ? "gull border-transparent" : "bg-surface border-border"
      }`}
    >
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          AI-hjelp
          {iGull && <PremiumMerke pa="gull" />}
        </span>
        <button
          onClick={onLukk}
          aria-label="Lukk AI-hjelp"
          className={`p-1.5 -m-1.5 rounded-lg transition-colors ${
            iGull ? "text-gull-blekk/60 hover:text-gull-blekk hover:bg-white/35" : "text-muted hover:text-foreground hover:bg-sunken"
          }`}
        >
          <Close size={18} />
        </button>
      </div>

      {!bruker ? (
        <div className="px-5 pb-5 flex flex-col gap-4">
          <p className="bg-sunken rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed text-ink-soft">
            Logg inn for å stille spørsmål om {temaNavn}.
          </p>
          {!laster && (
            <Link
              href={`/logg-inn?neste=${encodeURIComponent(temaHref("/tema", temaId))}`}
              className="text-center px-4 py-3 rounded-xl bg-foreground text-background text-sm font-semibold active:scale-[0.98] transition-transform"
            >
              Logg inn
            </Link>
          )}
        </div>
      ) : !tilgangLaster && !premium ? (
        <AiGulltilbud
          temaNavn={temaNavn}
          fagNavn={fagNavn}
          href={abonnementHref(temaHref("/tema", temaId))}
          kanProve={kanProve}
        />
      ) : (
        <>
          <div
            ref={liste}
            aria-live="polite"
            aria-busy={skriver}
            className="px-5 flex flex-col gap-3 max-h-[min(26rem,55vh)] overflow-y-auto overscroll-contain"
          >
            <p className="self-start max-w-[92%] bg-sunken rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed text-ink-soft">
              Hva lurer du på i {temaNavn}? Jeg svarer på spørsmål om {fagNavn}, ut fra pensumet.
            </p>
            {meldinger.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {FORSLAG.map((f) => (
                  <button
                    key={f}
                    onClick={() => send(f)}
                    className="text-xs font-medium px-3 py-1.5 rounded-full border border-border text-ink-soft hover:border-primary/50 hover:text-foreground transition-colors"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
            {meldinger.map((m, i) =>
              m.rolle === "bruker" ? (
                <p
                  key={i}
                  className="self-end max-w-[85%] bg-primary text-white rounded-2xl rounded-br-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words"
                >
                  {m.tekst}
                </p>
              ) : (
                <div
                  key={i}
                  className="self-start max-w-[92%] bg-sunken rounded-2xl rounded-bl-md px-4 py-3 text-sm leading-relaxed text-ink-soft break-words"
                >
                  {m.tekst ? <Svartekst tekst={m.tekst} /> : <Prikker />}
                </div>
              )
            )}
          </div>

          <div className="px-5 pt-3 pb-4 flex flex-col gap-2">
            {feil && (
              <p role="alert" className="text-xs font-medium text-danger-ink bg-danger-tint rounded-lg px-3 py-2">
                {feil}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(utkast);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="ai-input" className="sr-only">
                Skriv et spørsmål
              </label>
              <textarea
                id="ai-input"
                ref={felt}
                rows={1}
                value={utkast}
                maxLength={1500}
                onChange={(e) => setUtkast(e.target.value)}
                onKeyDown={(e) => {
                  // Enter som velger et tegn i pinyin eller japansk skal ikke
                  // sende. Safari avslutter komposisjonen før keydown, så der
                  // er bare keyCode 229 igjen å kjenne den på.
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(utkast);
                  }
                }}
                placeholder="Skriv et spørsmål"
                className="flex-1 min-w-0 resize-none max-h-32 field-sizing-content bg-background border border-border rounded-xl px-3.5 py-2.5 text-base sm:text-sm placeholder:text-faint"
              />
              <button
                type="submit"
                disabled={skriver || !utkast.trim()}
                aria-label="Send"
                className="shrink-0 w-10.5 h-10.5 rounded-xl bg-foreground text-background flex items-center justify-center disabled:opacity-40 active:scale-[0.95] transition-[opacity,translate,scale]"
              >
                <ArrowUp size={18} />
              </button>
            </form>
            <p className="text-[11px] leading-snug text-faint">
              AI kan ta feil – sjekk viktige ting i sammendraget. Ikke del personlige opplysninger.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

// Det eleven uten Premium ser i AI-hjelpen: en boble fra AI-en, spørsmålene
// den kunne svart på (låst), og knappen til prøveperioden – alt på gull.
export function AiGulltilbud({
  temaNavn,
  fagNavn,
  href,
  kanProve,
}: {
  temaNavn: string;
  fagNavn: string;
  href: string;
  kanProve: boolean;
}) {
  return (
    <div className="px-5 pb-5 flex flex-col gap-4">
      <div className="flex items-end gap-2.5">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-gull-blekk text-[#f6dc8a]">
          <Chat size={16} />
        </span>
        <div className="rounded-2xl rounded-bl-md bg-white/55 px-4 py-3 text-sm leading-relaxed ring-1 ring-white/60 shadow-[0_10px_24px_-16px_rgb(90_60_5/0.7)]">
          <p className="font-semibold">Står du fast i {temaNavn}?</p>
          <p className="mt-1 text-gull-blekk/80">
            Med Premium kan du spørre meg om alt i {fagNavn}, få forklart det du svarte feil på, og få nye
            øvingsoppgaver.
          </p>
        </div>
      </div>
      <ul aria-label="Dette kan du spørre om" className="flex flex-wrap gap-2 pl-[2.625rem]">
        {FORSLAG.map((f) => (
          <li
            key={f}
            className="inline-flex items-center gap-1.5 rounded-full bg-gull-blekk/[0.07] px-3 py-1.5 text-xs font-medium ring-1 ring-gull-blekk/15"
          >
            <Lock size={11} />
            {f}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <Link href={href} className={`${gullKnapp} rounded-xl px-4 py-3.5 text-sm`}>
          {premiumKnapp(kanProve)}
          <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
        <p className="text-center text-xs font-medium text-gull-blekk/65">
          {kanProve ? `Gratis til ${gratisTil()}. Avslutt når du vil.` : `Fra ${PRIS.maned} kr i måneden.`}
        </p>
      </div>
    </div>
  );
}

class Chatfeil extends Error {}

async function feiltekst(res: Response): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as { feil?: string; grunn?: string };
  if (res.status === 401) return "Du må logge inn på nytt for å bruke AI-hjelpen.";
  if (body.feil === "abonnement") return "AI-hjelpen er med i Premium. Last inn siden på nytt hvis du nettopp har fått Premium.";
  if (res.status === 429) {
    if (body.grunn === "minutt") return "Du sender spørsmål veldig raskt. Vent litt før du spør igjen.";
    if (body.grunn === "global") return "AI-hjelpen har mye pågang akkurat nå. Prøv igjen senere.";
    return "Du har brukt AI-hjelpen mye i dag. Ta en pause og prøv igjen i morgen.";
  }
  if (body.feil === "ikke-satt-opp") return "AI-hjelpen er ikke slått på ennå. Prøv igjen senere.";
  if (res.status === 404) return "Fant ikke temaet. Last inn siden på nytt.";
  return "AI-hjelpen svarer ikke akkurat nå. Prøv igjen om litt.";
}

function Prikker() {
  return (
    <span className="flex gap-1 py-1.5" aria-label="Skriver">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-border-strong animate-pulse"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}

// Svarene bruker enkel Markdown: avsnitt, «- » og «1. »-lister og **fet**.
function Svartekst({ tekst }: { tekst: string }) {
  const blokker: React.ReactNode[] = [];
  let linjer: string[] = [];
  let liste = null as { nummerert: boolean; punkter: string[] } | null;

  const tomAvsnitt = () => {
    if (linjer.length) {
      const l = linjer;
      blokker.push(
        <p key={blokker.length}>
          {l.map((linje, i) => (
            <span key={i}>
              {i > 0 && <br />}
              <Fet tekst={linje} />
            </span>
          ))}
        </p>
      );
      linjer = [];
    }
  };
  const tomListe = () => {
    if (liste) {
      const { nummerert, punkter } = liste;
      const Tag = nummerert ? "ol" : "ul";
      blokker.push(
        <Tag key={blokker.length} className={`pl-5 flex flex-col gap-1 ${nummerert ? "list-decimal" : "list-disc"}`}>
          {punkter.map((p, i) => (
            <li key={i}>
              <Fet tekst={p} />
            </li>
          ))}
        </Tag>
      );
      liste = null;
    }
  };

  for (const rad of tekst.split("\n")) {
    const l = rad.trim();
    const punkt = /^[-*•]\s+(.*)/.exec(l);
    const nummer = /^\d+[.)]\s+(.*)/.exec(l);
    if (!l) {
      tomAvsnitt();
      tomListe();
    } else if (punkt || nummer) {
      tomAvsnitt();
      const nummerert = !!nummer;
      if (liste && liste.nummerert !== nummerert) tomListe();
      liste ??= { nummerert, punkter: [] };
      liste.punkter.push((punkt ?? nummer)![1]);
    } else {
      tomListe();
      linjer.push(l.replace(/^#+\s+/, ""));
    }
  }
  tomAvsnitt();
  tomListe();

  return <div className="flex flex-col gap-2.5">{blokker}</div>;
}

function Fet({ tekst }: { tekst: string }) {
  return (
    <>
      {tekst.split(/(\*\*[^*]+\*\*)/g).map((del, i) =>
        del.startsWith("**") && del.endsWith("**") && del.length > 4 ? (
          <strong key={i} className="font-semibold text-foreground">
            {del.slice(2, -2)}
          </strong>
        ) : (
          del
        )
      )}
    </>
  );
}
