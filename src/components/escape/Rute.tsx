"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Close } from "@/components/icons";
import { GRAV, storForbokstav, type Kart } from "@/lib/escape/kart";
import { nokkel, type EscapeApi, type Rute as Rutedata, type Ruteresultat, type Ting } from "@/lib/escape/palass";
import { Huskebilde, useHuskekoblinger } from "./Huskebilde";
import { Plan, SCENE, type Stedstatus } from "./Plan";

// «Gå ruten»: repetisjonen av et huskepalass. Eleven går stedene i rekkefølge,
// prøver å huske hva som lå der, og sier selv om det satt (som flashcards).
// Kortene lagres i repetisjonen (husk_svar), og palasset får sin egen plan:
// 1 dag, 1 uke og 1 måned (lagre_palassrute).

type Fase = { t: "laster" } | { t: "ingen" } | { t: "feil" } | { t: "gar" } | { t: "lagrer" } | { t: "ferdig"; r: Ruteresultat };

const datoTekst = (iso: string) => {
  const dato = new Date(`${iso}T12:00:00`);
  const idag = new Date();
  idag.setHours(12, 0, 0, 0);
  const dager = Math.round((dato.getTime() - idag.getTime()) / 86_400_000);
  if (dager <= 1) return "i morgen";
  return dato.toLocaleDateString("nb-NO", { weekday: "long", day: "numeric", month: "long" });
};

export function Rute({
  api,
  temaId,
  temaNavn,
  tilbake,
  kart = GRAV,
}: {
  api: EscapeApi;
  temaId: string;
  temaNavn: string;
  tilbake: string;
  kart?: Kart;
}) {
  const koblinger = useHuskekoblinger(temaId);
  const [fase, setFase] = useState<Fase>({ t: "laster" });
  const [rute, setRute] = useState<Rutedata | null>(null);
  const [i, setI] = useState(0);
  const lagrer = useRef(false);
  const [vist, setVist] = useState(false);
  const [svar, setSvar] = useState<{ ting: Ting; husket: boolean }[]>([]);

  useEffect(() => {
    let aktiv = true;
    api
      .hentRute(temaId, kart.id)
      .then((r) => {
        if (!aktiv) return;
        setRute(r);
        setFase(r ? { t: "gar" } : { t: "ingen" });
      })
      .catch(() => aktiv && setFase({ t: "feil" }));
    return () => {
      aktiv = false;
    };
  }, [api, temaId, kart.id]);

  const ting = useMemo(
    () => [...(rute?.plassering ?? [])].sort((a, b) => a.rom - b.rom || a.plass - b.plass),
    [rute]
  );
  const t = ting[i];

  async function lagre(alle: { ting: Ting; husket: boolean }[]) {
    if (!rute || lagrer.current) return;
    lagrer.current = true;
    setFase({ t: "lagrer" });
    try {
      setFase({ t: "ferdig", r: await api.gattRuten(rute.palass, alle, rute.forfaller) });
    } catch {
      lagrer.current = false;
      setFase({ t: "feil" });
    }
  }

  function svarte(husket: boolean) {
    if (!vist || lagrer.current) return;
    const alle = [...svar, { ting: t, husket }];
    setSvar(alle);
    setVist(false);
    if (i + 1 < ting.length) setI(i + 1);
    else void lagre(alle);
  }

  const status: Record<string, Stedstatus> = Object.fromEntries([
    ...svar.map((s) => [nokkel(s.ting.rom, s.ting.plass), s.husket ? "riktig" : "feil"]),
    ...(t && fase.t === "gar" ? [[nokkel(t.rom, t.plass), "aktiv"]] : []),
  ]);
  const sted = t ? kart.rom[t.rom - 1].steder.find((s) => s.plass === t.plass) : null;
  const husket = svar.filter((s) => s.husket).length;

  return (
    <div className="fs-natt flex-1 flex flex-col bg-natt text-background">
      <header className="sticky top-0 z-40 bg-natt/90 backdrop-blur-md border-b border-natt-linje">
        <div className={`${SCENE.bredde} mx-auto flex items-center gap-4 px-5 sm:px-8 h-16`}>
          <Link
            href={tilbake}
            aria-label="Avslutt ruten"
            className="p-2 -ml-2 rounded-lg text-background/60 hover:text-background hover:bg-natt-hevet transition-colors"
          >
            <Close size={20} />
          </Link>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-xs text-background/55 truncate">Gå ruten · {temaNavn}</span>
            <span className="font-display italic text-[15px] text-lampe truncate">{kart.navn}</span>
          </div>
          {fase.t === "gar" && (
            <span className="text-sm font-semibold text-background/60 tabular-nums">
              {i + 1} av {ting.length}
            </span>
          )}
        </div>
      </header>

      <main id="innhold" className={SCENE.main}>
        <div className={`${SCENE.plan} ${fase.t === "gar" ? SCENE.fast : ""}`}>
          <Plan
            kart={kart}
            rom={fase.t === "gar" && t ? t.rom : null}
            steder={ting.map((u) => ({ rom: u.rom, plass: u.plass }))}
            status={status}
            lampe={fase.t === "gar" && t ? { rom: t.rom, plass: t.plass } : fase.t === "ferdig" ? "ut" : null}
            etikett={fase.t === "gar" && sted ? sted.navn : null}
            modus={fase.t === "ferdig" ? "fri" : "spill"}
            inngang
            beskrivelse={
              t && fase.t === "gar"
                ? `Plan over ${kart.rom[t.rom - 1].navn.toLowerCase()}. Fakkelen står ved ${sted?.navn}.`
                : `Plan over ${kart.navn}.`
            }
          />
        </div>

        <div className={SCENE.panel}>
          {fase.t === "laster" && <p className="text-background/60 py-8">Henter palasset ditt …</p>}

          {fase.t === "feil" && (
            <div role="alert" className="flex flex-col gap-4 py-4">
              <h1 className="font-display text-3xl font-semibold">Noe gikk galt</h1>
              <p className="text-background/70">{rute ? "Fikk ikke lagret ruten. Svarene dine ligger klare her." : "Fikk ikke hentet ruten."}</p>
              {rute && (
                <button type="button" onClick={() => void lagre(svar)} className="trykk trykk-gul self-start rounded-xl bg-merke text-pa-merke hover:bg-merke-dark px-5 py-3 font-semibold">
                  Prøv igjen
                </button>
              )}
              <Link href={tilbake} className="self-start text-sm font-semibold text-lampe underline underline-offset-4">
                Tilbake
              </Link>
            </div>
          )}

          {fase.t === "ingen" && (
            <div className="flex flex-col gap-4 py-4">
              <h1 className="font-display text-3xl font-semibold">Ingen rute å gå ennå</h1>
              <p className="text-background/70">Du må komme deg ut av {kart.bestemt} én gang før du kan gå ruten.</p>
              <Link href={tilbake} className="self-start text-sm font-semibold text-lampe underline underline-offset-4">
                Tilbake
              </Link>
            </div>
          )}

          {fase.t === "gar" && t && sted && (
            <section key={i} aria-labelledby="rute-sporsmal" className="flex flex-col gap-5 rise-rask">
              <div className="flex flex-col gap-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-lampe/85">{kart.rom[t.rom - 1].navn}</p>
                <h1 id="rute-sporsmal" className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-tight">
                  Hva lå {sted.hvor}?
                </h1>
                {!vist && <p className="text-background/65">Se for deg stedet før du ser svaret.</p>}
              </div>

              {vist ? (
                <>
                  <div className="rounded-2xl border border-lampe/25 bg-lampe/[0.06] px-5 py-4 flex flex-col gap-1">
                    <span className="text-2xl font-semibold text-lampe hyphens-auto" lang="nb">
                      {t.begrep}
                    </span>
                    <span className="text-[15px] text-background/80">{t.betydning}</span>
                    <Huskebilde sted={sted} ting={t} koblinger={koblinger} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => svarte(false)}
                      className="trykk rounded-xl border border-natt-linje bg-natt-hevet px-4 py-3.5 text-sm font-semibold hover:border-[#d65252]/60"
                    >
                      Glemte det
                    </button>
                    <button
                      type="button"
                      onClick={() => svarte(true)}
                      className="trykk trykk-gul rounded-xl bg-merke text-pa-merke px-4 py-3.5 text-sm font-semibold hover:bg-merke-dark"
                    >
                      Husket det
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setVist(true)}
                  className="group self-start trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
                >
                  Vis svaret
                  <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              )}
            </section>
          )}

          {fase.t === "lagrer" && <p className="text-background/60 py-8">Lagrer …</p>}

          {fase.t === "ferdig" && (
            <section aria-labelledby="rute-ferdig" className="flex flex-col gap-5 rise">
              <h1 id="rute-ferdig" className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.02]">
                Du husket {husket} av {ting.length}
              </h1>
              <p className="text-[17px] text-background/80">
                {fase.r.neste === null && fase.r.nyttSteg >= 3
                  ? "Palasset sitter. Du er ferdig med å repetere det – men du kan gå inn igjen når du vil."
                  : fase.r.neste
                    ? `Neste gang du går ruten: ${datoTekst(fase.r.neste)}.`
                    : "Bra jobba."}
              </p>
              {svar.some((s) => !s.husket) && (
                <ul className="flex flex-col border-t border-natt-linje">
                  {svar
                    .filter((s) => !s.husket)
                    .map(({ ting: u }) => {
                      const st = kart.rom[u.rom - 1].steder.find((s) => s.plass === u.plass)!;
                      return (
                        <li key={nokkel(u.rom, u.plass)} className="border-b border-natt-linje py-3 text-sm">
                          <span className="text-background/60">{storForbokstav(st.hvor)}:</span>{" "}
                          <span className="font-semibold text-lampe">{u.begrep}</span>
                          <span className="text-background/70"> – {u.betydning}</span>
                        </li>
                      );
                    })}
                </ul>
              )}
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/"
                  className="trykk trykk-gul inline-flex items-center gap-2 rounded-xl bg-merke text-pa-merke px-5 py-3 text-sm font-semibold hover:bg-merke-dark"
                >
                  Til startsiden
                </Link>
                <Link
                  href={tilbake}
                  className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-natt-linje px-5 py-3 text-sm font-semibold hover:border-lampe/60"
                >
                  Til temaet
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
