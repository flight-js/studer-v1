"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthRamme, Felt, Knapp, Melding, pultLenke } from "@/components/AuthRamme";
import { Kodesteg } from "@/components/Kodesteg";
import { Laster } from "@/components/Tilstand";
import { feilmelding, useAuth } from "@/lib/auth";
import { KONTAKT_EPOST } from "@/lib/juridisk";
import { harAbonnement } from "@/lib/profil";
import { supabase } from "@/lib/supabase";

// Bytt e-post (fra Konto): ny adresse → koden fra den nye → koden fra den gamle.
// Den gamle må bekrefte, så ingen kan ta over kontoen fra en PC som står åpen.
// Er «Secure email change» av i Supabase, holder det med koden fra den nye.
type Bytte = { fra: string; til: string; steg: "ny" | "gammel" | "ferdig"; paNytt?: boolean };

export default function NyEpostPage() {
  const { bruker, laster, profil } = useAuth();
  const [bytte, setBytte] = useState<Bytte | null>(null);
  const [feil, setFeil] = useState<string | null>(null);
  const [sender, setSender] = useState(false);
  const [skrevet, setSkrevet] = useState("");

  // Sender én kode til hver adresse. Nye koder gjør de gamle ugyldige.
  const sendKoder = async (til: string) => (await supabase.auth.updateUser({ email: til })).error;

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fra = bruker!.email ?? "";
    const til = String(new FormData(e.currentTarget).get("epost")).trim().toLowerCase();
    setSkrevet(til);
    if (til === fra.toLowerCase()) return setFeil("Det er den adressen du har nå.");
    setSender(true);
    setFeil(null);
    const error = await sendKoder(til);
    setSender(false);
    if (error) {
      return setFeil(error.code === "email_exists" ? "Adressen er i bruk på en annen Studer-konto." : feilmelding(error));
    }
    setBytte({ fra, til, steg: "ny" });
  }

  function ferdig() {
    setBytte((b) => b && { ...b, steg: "ferdig" });
    // Kvitteringene fra Stripe skal til den nye adressen. Går det galt, er
    // e-posten byttet likevel.
    if (harAbonnement(profil)) supabase.functions.invoke("betaling", { body: { handling: "epost" } }).catch(() => {});
  }

  if (laster) return <Laster tekst="Sjekker innloggingen" />;

  if (!bruker) {
    return (
      <AuthRamme
        tittel="Du er ikke logget inn"
        undertittel="Logg inn for å bytte e-posten på kontoen din."
        bunn={
          <Link href="/logg-inn?neste=%2Fny-epost" className={pultLenke}>
            Logg inn
          </Link>
        }
      />
    );
  }

  const google = bruker.identities?.some((i) => i.provider === "google");

  if (bytte?.steg === "ferdig") {
    return (
      <AuthRamme
        tittel="E-posten er byttet"
        undertittel={
          <>
            Nå hører kontoen til <strong className="font-semibold text-background break-all">{bytte.til}</strong>.
            {google
              ? " Du logger fortsatt inn med den samme Google-kontoen som før."
              : " Bruk den nye adressen neste gang du logger inn. Passordet er det samme."}
          </>
        }
        bunn={
          <Link href="/konto" className={pultLenke}>
            Tilbake til kontoen
          </Link>
        }
      />
    );
  }

  if (bytte?.steg === "ny") {
    return (
      <Kodesteg
        key="ny"
        epost={bytte.til}
        type="email_change"
        tittel="Sjekk den nye e-posten"
        undertittel={
          <>
            {bytte.paNytt ? "Vi har sendt nye koder. Skriv inn den som kom til " : "Vi har sendt en kode på 6 sifre til "}
            <strong className="font-semibold text-background break-all">{bytte.til}</strong>. Den er gyldig i 10 minutter.
          </>
        }
        sendNy={() => sendKoder(bytte.til)}
        onBekreftet={(alt) => (alt ? ferdig() : setBytte({ ...bytte, steg: "gammel" }))}
        onTilbake={() => setBytte(null)}
      />
    );
  }

  if (bytte?.steg === "gammel") {
    return (
      <Kodesteg
        key="gammel"
        epost={bytte.fra}
        type="email_change"
        tittel="Én kode til"
        undertittel={
          <>
            Vi har også sendt en kode til den gamle adressen,{" "}
            <strong className="font-semibold text-background break-all">{bytte.fra}</strong>. Den viser at det er du som
            bytter.
          </>
        }
        bunn={
          <>
            Kommer du ikke inn på den gamle e-posten? Skriv til{" "}
            <a href={`mailto:${KONTAKT_EPOST}`} className={pultLenke}>
              {KONTAKT_EPOST}
            </a>
            .
          </>
        }
        sendNy={async () => {
          const error = await sendKoder(bytte.til);
          // Nye koder til begge, så den nye adressen må bekreftes en gang til.
          if (!error) setBytte({ ...bytte, steg: "ny", paNytt: true });
          return error;
        }}
        onBekreftet={(alt) => alt && ferdig()}
        onTilbake={() => setBytte(null)}
      />
    );
  }

  return (
    <AuthRamme
      tittel="Bytt e-post"
      undertittel={
        <>
          Nå bruker du <strong className="font-semibold text-background break-all">{bruker.email}</strong>. Vi sender en kode
          til den nye og den gamle adressen.
        </>
      }
      bunn={
        <Link href="/konto" className={pultLenke}>
          Avbryt
        </Link>
      }
    >
      <form onSubmit={start} className="flex flex-col gap-5">
        {feil && <Melding type="feil">{feil}</Melding>}
        <Felt label="Ny e-post" name="epost" type="email" autoComplete="email" defaultValue={skrevet} required autoFocus />
        <Knapp laster={sender}>{sender ? "Sender kodene …" : "Send koder"}</Knapp>
      </form>
    </AuthRamme>
  );
}
