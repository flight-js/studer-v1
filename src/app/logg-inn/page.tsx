"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthRamme, Felt, Knapp, Melding, pultLenke, useNeste } from "@/components/AuthRamme";
import { Check } from "@/components/icons";
import { Kodesteg } from "@/components/Kodesteg";
import { feilmelding, useAuth } from "@/lib/auth";
import { huskInnlogging, supabase } from "@/lib/supabase";

export default function LoggInnPage() {
  return (
    <Suspense>
      <LoggInn />
    </Suspense>
  );
}

function LoggInn() {
  const router = useRouter();
  const neste = useNeste();
  const { bruker } = useAuth();
  const [feil, setFeil] = useState<string | null>(null);
  const [sender, setSender] = useState(false);
  const [epost, setEpost] = useState("");
  const [kodeTil, setKodeTil] = useState<string | null>(null);

  // Allerede innlogget (eller nettopp logget inn): videre dit man skulle.
  useEffect(() => {
    if (bruker) router.replace(neste);
  }, [bruker, neste, router]);

  async function loggInn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const adresse = String(form.get("epost")).trim();
    setEpost(adresse);
    setSender(true);
    setFeil(null);
    // Før innloggingen, så merket står klart når økten lagres.
    huskInnlogging(form.get("husk") === "on");
    const { error } = await supabase.auth.signInWithPassword({
      email: adresse,
      password: String(form.get("passord")),
    });
    if (error?.code === "email_not_confirmed") {
      // Kontoen finnes, men er ikke bekreftet: send en ny kode og la brukeren taste den inn her.
      const { error: sendFeil } = await supabase.auth.resend({ type: "signup", email: adresse });
      setSender(false);
      if (sendFeil) return setFeil(feilmelding(sendFeil));
      return setKodeTil(adresse);
    }
    setSender(false);
    if (error) setFeil(feilmelding(error));
  }

  if (kodeTil) {
    return (
      <Kodesteg
        epost={kodeTil}
        type="signup"
        tittel="Bekreft e-posten din først"
        onBekreftet={() => router.replace(neste)}
        onTilbake={() => setKodeTil(null)}
      />
    );
  }

  const q = neste !== "/" ? `?neste=${encodeURIComponent(neste)}` : "";

  return (
    <AuthRamme
      tittel="Logg inn"
      undertittel="Fortsett der du slapp."
      bunn={
        <>
          Har du ikke konto?{" "}
          <Link href={`/registrer${q}`} className={pultLenke}>
            Lag en her
          </Link>
        </>
      }
    >
      <form onSubmit={loggInn} className="flex flex-col gap-5">
        {feil && <Melding type="feil">{feil}</Melding>}
        <Felt label="E-post" name="epost" type="email" autoComplete="email" defaultValue={epost} required autoFocus />
        <Felt label="Passord" name="passord" type="password" autoComplete="current-password" required />
        <div className="-mt-1 flex items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer select-none items-center gap-2.5 py-1 text-sm font-medium text-background/75">
            <input type="checkbox" name="husk" defaultChecked className="peer sr-only" />
            <span
              aria-hidden="true"
              className="grid size-5 place-items-center rounded-md border-[1.5px] border-background/30 text-pa-merke transition-colors duration-150 peer-checked:border-merke peer-checked:bg-merke peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-merke [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
            >
              <Check size={13} />
            </span>
            Husk meg
          </label>
          <Link
            href="/glemt-passord"
            className="rounded-md text-sm font-medium text-background/60 transition-colors duration-200 hover:text-background"
          >
            Glemt passordet?
          </Link>
        </div>
        <Knapp laster={sender}>{sender ? "Logger inn …" : "Logg inn"}</Knapp>
      </form>
    </AuthRamme>
  );
}
