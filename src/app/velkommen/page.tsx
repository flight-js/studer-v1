"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useId, useState } from "react";
import { Felt, Pulttittel, useNeste } from "@/components/AuthRamme";
import { ArrowRight, ChevronLeft } from "@/components/icons";
import { fornavnFra, Rangeringsvalg } from "@/components/konkurranse/Konkurranseprofil";
import { Skolevelger } from "@/components/konkurranse/Skolevelger";
import { Logo } from "@/components/Logo";
import { Temavelger } from "@/components/Temavelger";
import { KreverInnlogging, Laster } from "@/components/Tilstand";
import { useAuth } from "@/lib/auth";
import { kallenavnFeil } from "@/lib/kallenavn";
import { hentKonkurranseprofil, lagreKonkurranseprofil, lagreSkole, type Skole } from "@/lib/konkurranse";
import { hentKatalog } from "@/lib/pensum";
import { lagreNavn, lagreTrinn } from "@/lib/profil";
import { useHent } from "@/lib/useHent";

// Rett etter registreringen: fornavn (bare for kontoer laget med Google, der
// navnet er fylt ut fra Google-kontoen), trinn, skole og hvordan eleven vil ha det.
// Alt kan hoppes over og endres senere (trinn på startsiden, resten under Konto).
// Til slutt (når eleven ikke var på vei et bestemt sted) viser «klar» fagene
// på trinnet, så første øving er ett trykk unna.
export default function VelkommenPage() {
  return (
    <Suspense>
      <Velkommen />
    </Suspense>
  );
}

type Steg = "navn" | "trinn" | "skole" | "preferanser" | "klar";

function Velkommen() {
  const router = useRouter();
  const neste = useNeste();
  const { bruker, laster, profil, oppfriskProfil } = useAuth();
  const id = bruker?.id ?? null;
  const katalog = useHent("katalog", hentKatalog);
  const konkurranse = useHent(id && `konkurranseprofil:${id}`, () => hentKonkurranseprofil(id!));

  const [steg, setSteg] = useState<Steg>("trinn");
  // Fram glir inn fra høyre, tilbake fra venstre (.steg-fram/.steg-bak).
  const [retning, setRetning] = useState<"fram" | "bak">("fram");
  const gaTil = (s: Steg, r: "fram" | "bak") => {
    setRetning(r);
    setSteg(s);
  };
  const [trinn, setTrinn] = useState<string | null>(null);
  const [skole, setSkole] = useState<Skole | null | undefined>(undefined);
  const [skjul, setSkjul] = useState<boolean | undefined>(undefined);
  const [kallenavn, setKallenavn] = useState<string | undefined>(undefined);
  const [navn, setNavn] = useState<string | undefined>(undefined);
  const [lagrer, setLagrer] = useState(false);
  const [feil, setFeil] = useState<string | null>(null);
  const visId = useId();
  // Om eleven skal velge fornavn, bestemt én gang når profilen er hentet – ikke
  // på nytt etter at navnet er lagret, så stegene ikke forskyver seg.
  const [medNavn, setMedNavn] = useState<boolean | null>(null);
  if (medNavn === null && !laster && bruker && profil !== undefined) {
    const harNavn = !!(profil?.navn || bruker.user_metadata?.navn);
    setMedNavn(!harNavn);
    if (!harNavn) setSteg("navn");
  }

  if (laster || (bruker && medNavn === null)) return <Ramme neste={neste}><Laster /></Ramme>;
  if (!bruker) return <Ramme neste={neste}><KreverInnlogging tittel="Logg inn først" tekst="Så velger du trinn og kommer i gang." natt /></Ramme>;

  // Skole og rangering bare når konkurransen er satt opp (eller under utvikling).
  const k = konkurranse.data;
  const medKonkurranse = !!k && !(k.demo && process.env.NODE_ENV === "production");
  const stegene: Steg[] = [
    ...(medNavn ? (["navn"] as const) : []),
    ...(medKonkurranse ? (["trinn", "skole", "preferanser"] as const) : (["trinn", "preferanser"] as const)),
  ];
  const stegnavn: Record<Steg, string> = { navn: "Navn", trinn: "Trinn", skole: "Skole", preferanser: medKonkurranse ? "Profil" : "Utseende", klar: "Klar" };
  // «klar» er ikke et eget steg i fremdriften: da er alle strekene fylt.
  const nr = steg === "klar" ? stegene.length : stegene.indexOf(steg);
  const valgtTrinn = trinn ?? profil?.trinn ?? null;
  const valgtSkole = skole === undefined ? (k?.data.skole ?? null) : skole;
  const valgtSkjul = skjul ?? k?.data.skjulFornavn ?? true;
  const valgtKallenavn = kallenavn ?? k?.data.kallenavn ?? "";
  const ugyldigKallenavn = valgtSkjul && !!valgtKallenavn.trim() && !!kallenavnFeil(valgtKallenavn);
  const fornavn = fornavnFra(profil?.navn || (bruker.user_metadata?.navn as string | undefined));
  // Fornavnet fra Google står ferdig i feltet; eleven kan bytte det ut.
  const meta = bruker.user_metadata ?? {};
  const fraGoogle = String(meta.full_name ?? meta.name ?? "").trim().split(/\s+/)[0] ?? "";
  const valgtNavn = navn ?? fraGoogle;
  const trinnet = katalog.data?.find((t) => t.id === valgtTrinn) ?? null;

  async function videre() {
    setLagrer(true);
    setFeil(null);
    try {
      if (steg === "navn") {
        const nyttNavn = valgtNavn.trim().replace(/\s+/g, " ");
        if (nyttNavn !== profil?.navn) {
          await lagreNavn(bruker!.id, nyttNavn);
          await oppfriskProfil();
        }
      }
      if (steg === "trinn" && valgtTrinn && valgtTrinn !== profil?.trinn) {
        await lagreTrinn(bruker!.id, valgtTrinn);
        // Profilen i appen ble hentet før trinnet fantes – hent den på nytt,
        // ellers spør startsiden om trinnet en gang til.
        await oppfriskProfil();
      }
      // Skolen lagres med en gang, så den ikke går tapt hvis eleven hopper over resten.
      if (steg === "skole" && valgtSkole && !k!.demo && valgtSkole.id !== k!.data.skole?.id) await lagreSkole(bruker!.id, valgtSkole.id);
      if (steg === "preferanser" && medKonkurranse && !k!.demo) {
        await lagreKonkurranseprofil(bruker!.id, {
          skoleId: valgtSkole?.id ?? null,
          skjulFornavn: valgtSkjul,
          kallenavn: valgtKallenavn,
          forrige: k!.data.kallenavn,
        });
      }
      if (nr + 1 < stegene.length) gaTil(stegene[nr + 1], "fram");
      else if (neste === "/" && trinnet?.fag.length) gaTil("klar", "fram");
      else router.replace(neste);
    } catch (e) {
      setFeil((e as Error).message);
    } finally {
      setLagrer(false);
    }
  }

  return (
    <Ramme neste={neste} ferdig={steg === "klar"}>
      <main id="innhold" className="relative flex-1 flex flex-col">
        {/* Lampelyset bak spørsmålet, som på forsiden og startsiden. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-24 -z-0 size-[min(760px,120vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,217,140,0.13),rgba(255,217,140,0.04)_60%,transparent)]"
        />
        <div className="relative w-full max-w-xl mx-auto px-5 sm:px-8 pt-10 sm:pt-16 pb-16 flex-1 flex flex-col gap-10">
          {/* Fremdrift */}
          <ol
            className="flex gap-1.5"
            aria-label={steg === "klar" ? "Alle stegene er ferdige" : `Steg ${nr + 1} av ${stegene.length}`}
          >
            {stegene.map((s, i) => (
              <li key={s} aria-current={i === nr ? "step" : undefined} className="flex flex-1 flex-col gap-2">
                <span
                  aria-hidden="true"
                  className={`h-1.5 rounded-full transition-colors duration-300 ${i <= nr ? "bg-merke" : "bg-background/15"}`}
                />
                <span
                  className={`text-xs font-medium transition-colors duration-300 ${i === nr ? "text-background" : "text-background/45"}`}
                >
                  {stegnavn[s]}
                </span>
              </li>
            ))}
          </ol>

          <div key={steg} className={`${retning === "fram" ? "steg-fram" : "steg-bak"} flex flex-col gap-8`}>
            {steg === "navn" && (
              <form
                className="flex flex-col gap-8"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (valgtNavn.trim() && !lagrer) videre();
                }}
              >
                <Sporsmal
                  over="Velkommen til Studer!"
                  tittel="Hva heter du?"
                  tekst={
                    fraGoogle
                      ? "Vi har hentet fornavnet fra Google-kontoen din. Stemmer det ikke, sletter du det og skriver ditt eget."
                      : "Skriv fornavnet ditt. Studer bruker bare fornavnet."
                  }
                />
                <Felt
                  label="Fornavn"
                  name="navn"
                  autoComplete="given-name"
                  maxLength={30}
                  value={valgtNavn}
                  onChange={(e) => setNavn(e.target.value)}
                  autoFocus
                  required
                />
              </form>
            )}

            {steg === "trinn" && (
              <>
                <Sporsmal
                  over={fornavn ? (medNavn ? `Hei, ${fornavn}!` : `Velkommen, ${fornavn}!`) : "Velkommen til Studer!"}
                  tittel="Hvilket trinn går du på?"
                  tekst="Da viser vi fagene dine først. Du kan bytte når du vil."
                />
                {katalog.laster ? (
                  <span className="h-40 rounded-2xl bg-background/10 animate-pulse" aria-hidden="true" />
                ) : katalog.feil ? (
                  <p className="text-background/75">Fikk ikke hentet trinnene. Du kan velge trinn senere på startsiden.</p>
                ) : (
                  <div role="radiogroup" aria-label="Trinn" className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {katalog.data?.map((t) => {
                      const valgt = t.id === valgtTrinn;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={valgt}
                          onClick={() => setTrinn(t.id)}
                          className={`rounded-2xl border-[1.5px] px-4 py-4 text-left font-display text-xl font-semibold transition-[background-color,border-color,color,scale] duration-200 active:scale-[0.98] ${
                            valgt
                              ? "bg-merke border-merke text-pa-merke"
                              : "border-natt-linje hover:border-background/40 hover:bg-natt-hevet"
                          }`}
                        >
                          {t.navn}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {steg === "skole" && (
              <>
                <Sporsmal
                  tittel="Hvilken skole går du på?"
                  tekst="Poengene dine teller for skolen i skolekonkurransen. Den viser bare tall per skole, aldri hvem som er med."
                />
                <Skolevelger valgt={valgtSkole} onVelg={setSkole} etikett="" mork />
                {k?.demo && <p className="text-xs text-background/55">Eksempel: konkurransen er ikke slått på ennå, så skolen blir ikke lagret.</p>}
              </>
            )}

            {steg === "klar" && trinnet && (
              <>
                <Sporsmal
                  over="Alt er lagret"
                  tittel="Pulten din er klar."
                  tekst={`Hvor vil du begynne? Her er fagene på ${trinnet.navn}.`}
                />
                <ul className="grid gap-x-8 border-t border-natt-linje sm:grid-cols-2">
                  {trinnet.fag.map((f, i) => (
                    <li
                      key={f.id}
                      className="pult-inn border-b border-natt-linje"
                      style={{ "--i": Math.min(i, 10) } as React.CSSProperties}
                    >
                      <Link
                        href={`/fag?trinn=${trinnet.id}&fag=${f.id}`}
                        className="group flex items-center justify-between gap-3 rounded-lg py-3.5"
                      >
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span
                            lang="nb"
                            className="break-words font-display text-lg font-semibold leading-snug tracking-[-0.01em] hyphens-auto transition-colors duration-200 group-hover:text-merke"
                          >
                            {f.navn}
                          </span>
                          <span className="text-xs text-background/50 tabular-nums">
                            {f.antallTemaer ? `${f.antallTemaer} temaer` : "Kommer snart"}
                          </span>
                        </span>
                        <ArrowRight
                          size={16}
                          className="shrink-0 text-background/45 transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:text-merke"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {steg === "preferanser" && (
              <>
                <Sporsmal tittel="Sånn vil du ha det" tekst="Alt kan endres senere under Konto." />
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <span className="text-sm font-semibold">Utseende</span>
                    <div>
                      <Temavelger medTekst mork />
                    </div>
                  </div>
                  {medKonkurranse && (
                    <div className="border-t border-natt-linje pt-6">
                      <Rangeringsvalg
                        id={visId}
                        skjul={valgtSkjul}
                        onSkjul={setSkjul}
                        kallenavn={valgtKallenavn}
                        onKallenavn={setKallenavn}
                        fornavn={fornavn}
                        mork
                        aktivtValg
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="mt-auto flex flex-col gap-3">
            {feil && (
              <p role="alert" className="text-sm text-[#ffb4a8]">
                {feil}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              {nr > 0 && steg !== "klar" ? (
                <button
                  type="button"
                  onClick={() => gaTil(stegene[nr - 1], "bak")}
                  className="inline-flex items-center gap-1.5 -ml-2 px-2 py-2 rounded-lg text-sm font-semibold text-background/70 hover:text-background hover:bg-natt-hevet transition-colors duration-200"
                >
                  <ChevronLeft size={16} />
                  Tilbake
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={steg === "klar" ? () => router.replace("/") : videre}
                disabled={
                  lagrer ||
                  (steg === "navn" && !valgtNavn.trim()) ||
                  (steg === "trinn" && !valgtTrinn && !katalog.feil) ||
                  (steg === "preferanser" && medKonkurranse && ugyldigKallenavn)
                }
                className="group inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-6 py-3.5 text-sm font-semibold transition-[background-color,scale,opacity] duration-200 hover:bg-merke-dark active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {lagrer
                  ? "Lagrer …"
                  : steg === "klar"
                    ? "Til startsiden"
                    : nr + 1 < stegene.length
                    ? steg === "skole" && !valgtSkole
                      ? "Hopp over"
                      : "Neste"
                    : "Kom i gang"}
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </Ramme>
  );
}

function Ramme({ neste, ferdig = false, children }: { neste: string; ferdig?: boolean; children: React.ReactNode }) {
  return (
    <div className="fs-natt flex flex-col flex-1 min-h-svh bg-natt text-background">
      <header className="max-w-xl w-full mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Logo className="text-[26px]" />
        {!ferdig && (
          <Link
            href={neste}
            className="px-3 py-2 -mr-3 rounded-lg text-sm font-medium text-background/65 hover:text-background hover:bg-natt-hevet transition-colors duration-200"
          >
            Hopp over
          </Link>
        )}
      </header>
      {children}
    </div>
  );
}

function Sporsmal({ over, tittel, tekst }: { over?: string; tittel: string; tekst: string }) {
  return (
    <div className="flex flex-col gap-3">
      {over && <p className="text-sm font-medium text-merke">{over}</p>}
      <Pulttittel tekst={tittel} className="text-4xl sm:text-5xl" />
      <p className="pult-inn text-lg text-background/70 leading-relaxed max-w-[44ch]" style={{ "--i": 0 } as React.CSSProperties}>
        {tekst}
      </p>
    </div>
  );
}
