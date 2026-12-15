"use client";

import { useEffect, useRef, useState } from "react";
import { AuthRamme, Knapp, Melding, pultLenke } from "@/components/AuthRamme";
import { Robotsjekk, type Robot } from "@/components/Robotsjekk";
import { feilmelding } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// Må stemme med «Email OTP Length» i Supabase (standard er 6).
const KODELENGDE = 6;
// Supabase tillater ny e-post til samme adresse først etter 60 sekunder.
const VENT_SEKUNDER = 60;

/**
 * Andre steg i registrering, glemt passord og bytte av e-post: brukeren taster
 * inn koden fra e-posten. verifyOtp() logger brukeren inn direkte i
 * nettleseren, så det trengs ingen lenke eller serverside.
 *
 * Ved bytte av e-post sender Supabase én kode til hver adresse. Da gir den
 * første koden ingen økt (ferdig er false), og siden ber om den andre.
 */
export function Kodesteg({
  epost,
  type,
  tittel = "Sjekk e-posten din",
  undertittel,
  bunn,
  sendNy,
  onBekreftet,
  onTilbake,
}: {
  epost: string;
  type: "signup" | "recovery" | "email_change";
  tittel?: string;
  undertittel?: React.ReactNode;
  bunn?: React.ReactNode;
  // Egen måte å sende koden på nytt (bytte av e-post). Gir feilen, eller null.
  sendNy?: () => Promise<{ code?: string; message: string } | null>;
  onBekreftet: (ferdig: boolean) => void;
  onTilbake: () => void;
}) {
  const [kode, setKode] = useState("");
  const [feil, setFeil] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [sjekker, setSjekker] = useState(false);
  const [vent, setVent] = useState(VENT_SEKUNDER);
  const [sender, setSender] = useState(false);
  const sendt = useRef(false);
  const robot = useRef<Robot>(null);

  useEffect(() => {
    if (vent <= 0) return;
    const t = setTimeout(() => setVent((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [vent]);

  async function bekreft(verdi: string) {
    if (sendt.current || verdi.length < KODELENGDE) return;
    sendt.current = true;
    setSjekker(true);
    setFeil(null);
    setMelding(null);
    const { data, error } = await supabase.auth.verifyOtp({ email: epost, token: verdi, type });
    setSjekker(false);
    sendt.current = false;
    if (error) {
      setFeil(feilmelding(error));
      setKode("");
      return;
    }
    onBekreftet(!!data.session);
  }

  async function sendPaNytt() {
    setFeil(null);
    setMelding(null);
    setSender(true);
    let error: { code?: string; message: string } | null;
    if (sendNy) error = await sendNy();
    else {
      const captchaToken = await robot.current?.hent();
      ({ error } =
        type === "signup"
          ? await supabase.auth.resend({ type: "signup", email: epost, options: { captchaToken } })
          : await supabase.auth.resetPasswordForEmail(epost, { captchaToken }));
    }
    setSender(false);
    if (error) return setFeil(feilmelding(error));
    setMelding("Ny kode er sendt.");
    setVent(VENT_SEKUNDER);
  }

  return (
    <AuthRamme
      tittel={tittel}
      undertittel={undertittel ?? (
        <>
          Vi har sendt en kode på {KODELENGDE} sifre til{" "}
          <strong className="font-semibold text-background break-all">{epost}</strong>. Den er gyldig i
          10 minutter.
        </>
      )}
      bunn={bunn ?? (
        <>
          Feil adresse?{" "}
          <button type="button" onClick={onTilbake} className={pultLenke}>
            Gå tilbake
          </button>
        </>
      )}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          bekreft(kode);
        }}
        className="flex flex-col gap-5"
      >
        {feil && <Melding type="feil">{feil}</Melding>}
        {melding && <Melding type="ok">{melding}</Melding>}
        <div className="flex flex-col gap-2">
          <label htmlFor="kode" className="text-sm font-semibold text-background/85">
            Kode
          </label>
          {/* Ett ekte felt (autoutfylling fra SMS/e-post og liming virker som
              vanlig) ligger usynlig over boksene, som bare viser sifrene.
              Markeringen følger fokus med focus-within, også når nettleseren
              har satt fokus (autofocus) før React har startet. */}
          <div className="group relative">
            <div aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-2.5">
              {Array.from({ length: KODELENGDE }, (_, i) => {
                const aktiv = i === Math.min(kode.length, KODELENGDE - 1);
                return (
                  <span
                    key={i}
                    className={`grid aspect-[4/5] place-items-center rounded-xl border-[1.5px] bg-natt-hevet font-display text-3xl font-semibold tabular-nums transition-[border-color,box-shadow] duration-150 ${
                      kode[i] ? "border-background/30" : "border-natt-linje"
                    } ${
                      aktiv ? "group-focus-within:border-merke group-focus-within:shadow-[0_0_0_4px_rgb(246_224_94/0.1)]" : ""
                    }`}
                  >
                    {kode[i] ??
                      (aktiv && !sjekker ? (
                        <span className="kode-mark hidden h-8 w-0.5 rounded-full bg-merke group-focus-within:block" />
                      ) : null)}
                  </span>
                );
              })}
            </div>
          <input
            id="kode"
            name="kode"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={KODELENGDE}
            autoFocus
            required
            value={kode}
            onChange={(e) => {
              const verdi = e.target.value.replace(/\D/g, "").slice(0, KODELENGDE);
              setKode(verdi);
              // Send automatisk når alle sifrene er tastet inn eller limt inn.
              if (verdi.length === KODELENGDE) bekreft(verdi);
            }}
            className="absolute inset-0 h-full w-full cursor-text text-base text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
          />
          </div>
        </div>
        <Knapp laster={sjekker} deaktivert={kode.length < KODELENGDE}>{sjekker ? "Sjekker koden …" : "Bekreft"}</Knapp>
        {!sendNy && <Robotsjekk ref={robot} vedBehov />}
        <p className="text-sm text-background/60 text-center">
          Fikk du ingen kode? Sjekk søppelposten, eller{" "}
          {sender ? (
            <span>sender en ny …</span>
          ) : vent > 0 ? (
            <span className="tabular-nums">send en ny om {vent} s.</span>
          ) : (
            <button type="button" onClick={sendPaNytt} className={pultLenke}>
              send en ny kode
            </button>
          )}
        </p>
      </form>
    </AuthRamme>
  );
}
