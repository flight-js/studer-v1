"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthRamme, Felt, GoogleKnapp, Knapp, Melding, pultLenke, Skille, useNeste } from "@/components/AuthRamme";
import { Check } from "@/components/icons";
import { Kodesteg } from "@/components/Kodesteg";
import { Robotsjekk, type Robot } from "@/components/Robotsjekk";
import { feilmelding, useAuth } from "@/lib/auth";
import { ALDERSGRENSE } from "@/lib/juridisk";
import { huskInnlogging, supabase } from "@/lib/supabase";

export default function RegistrerPage() {
  return (
    <Suspense>
      <Registrer />
    </Suspense>
  );
}

// To steg: først navn, e-post og passord, deretter koden som sendes på e-post.
function Registrer() {
  const router = useRouter();
  const neste = useNeste();
  const { bruker } = useAuth();
  const [feil, setFeil] = useState<string | null>(null);
  const [sender, setSender] = useState(false);
  const [skjema, setSkjema] = useState({ navn: "", epost: "" });
  const [kodeTil, setKodeTil] = useState<string | null>(null);
  const [lengde, setLengde] = useState(0);
  const robot = useRef<Robot>(null);
  // Settes før signUp, så en helt ny konto går til velkomststegene (trinn, skole
  // og preferanser) – også når innloggingen skjer før signUp har svart.
  const nyKonto = useRef(false);
  const velkommen = `/velkommen${neste !== "/" ? `?neste=${encodeURIComponent(neste)}` : ""}`;

  // Innlogget (også rett etter at koden er bekreftet): videre dit man skulle.
  useEffect(() => {
    if (bruker) router.replace(nyKonto.current ? velkommen : neste);
  }, [bruker, neste, router, velkommen]);

  async function registrer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const navn = String(form.get("navn")).trim();
    const epost = String(form.get("epost")).trim();
    const passord = String(form.get("passord"));
    setSkjema({ navn, epost });
    if (passord.length < 8) return setFeil("Passordet må ha minst 8 tegn.");

    setSender(true);
    setFeil(null);
    nyKonto.current = true;
    huskInnlogging(true);
    const { data, error } = await supabase.auth.signUp({
      email: epost,
      password: passord,
      options: { data: { navn }, captchaToken: await robot.current?.hent() },
    });
    setSender(false);
    if (error) {
      nyKonto.current = false;
      return setFeil(feilmelding(error));
    }
    // Når e-posten allerede har en bekreftet konto, svarer Supabase med en
    // bruker uten identiteter og sender ingen kode.
    if (data.user && data.user.identities?.length === 0) {
      nyKonto.current = false;
      return setFeil(feilmelding({ code: "user_already_exists", message: "" }));
    }
    // Er e-postbekreftelse slått av, er man logget inn med en gang (effekten over sender videre).
    if (!data.session) setKodeTil(epost);
  }

  if (kodeTil) {
    return (
      <Kodesteg
        epost={kodeTil}
        type="signup"
        tittel="Bekreft e-posten din"
        onBekreftet={() => router.replace(velkommen)}
        onTilbake={() => setKodeTil(null)}
      />
    );
  }

  const q = neste !== "/" ? `?neste=${encodeURIComponent(neste)}` : "";

  return (
    <AuthRamme
      tittel="Lag konto"
      undertittel="Gratis å opprette, og det tar under ett minutt."
      bunn={
        <>
          Har du allerede konto?{" "}
          <Link href={`/logg-inn${q}`} className={pultLenke}>
            Logg inn
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
      <GoogleKnapp neste={neste} forSending={() => huskInnlogging(true)} />
      <Skille tekst="eller med e-post" />
      <form onSubmit={registrer} className="flex flex-col gap-5">
        {feil && <Melding type="feil">{feil}</Melding>}
        <Felt label="Fornavn" name="navn" autoComplete="given-name" defaultValue={skjema.navn} required autoFocus />
        <Felt label="E-post" name="epost" type="email" autoComplete="email" defaultValue={skjema.epost} required />
        <Felt
          label="Passord"
          name="passord"
          type="password"
          autoComplete="new-password"
          minLength={8}
          onChange={(e) => setLengde(e.target.value.length)}
          hjelp={
            <span className={`inline-flex items-center gap-1.5 transition-colors duration-200 ${lengde >= 8 ? "text-[#a6e3c0]" : ""}`}>
              {lengde >= 8 && <Check size={13} />}
              Minst 8 tegn
            </span>
          }
          required
        />
        <Robotsjekk ref={robot} />
        <Knapp laster={sender}>{sender ? "Lager konto …" : "Lag konto"}</Knapp>
        <p className="text-xs text-background/55 leading-relaxed">
          Ved å lage konto, med Google eller e-post, bekrefter du at du er minst {ALDERSGRENSE} år og godtar{" "}
          <Link href="/vilkar" className="font-semibold text-background/85 underline underline-offset-2 hover:text-background">
            bruksvilkårene
          </Link>
          . Les hvordan vi behandler opplysningene dine i{" "}
          <Link href="/personvern" className="font-semibold text-background/85 underline underline-offset-2 hover:text-background">
            personvernerklæringen
          </Link>
          .
        </p>
      </form>
      </div>
    </AuthRamme>
  );
}
