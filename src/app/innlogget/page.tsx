"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthRamme, Melding, pultLenke, useNeste } from "@/components/AuthRamme";
import { hentGoogleForsok, supabase } from "@/lib/supabase";

// Hit sender Google eleven etter «Fortsett med Google» (se loggInnMedGoogle i
// lib/supabase.ts). ID-tokenet står etter # i adressen. Det fjernes fra
// adressen med en gang, sjekkes mot forsøket som ble lagret før eleven gikk til
// Google, og gis til Supabase. Så går eleven videre: helt nye kontoer til
// velkomststegene, alle andre dit de skulle.
export default function InnloggetPage() {
  return (
    <Suspense>
      <Innlogget />
    </Suspense>
  );
}

const GIKK_IKKE = "Innloggingen med Google gikk ikke. Prøv igjen, eller logg inn med e-post.";
const tryggSti = (sti?: string) => (sti && sti.startsWith("/") && !sti.startsWith("//") ? sti : null);

function Innlogget() {
  const router = useRouter();
  const standard = useNeste();
  const [feil, setFeil] = useState<string | null>(null);
  const [neste, setNeste] = useState(standard);
  const startet = useRef(false);

  useEffect(() => {
    if (startet.current) return;
    startet.current = true;

    const svar = new URLSearchParams(location.hash.slice(1));
    const idToken = svar.get("id_token");
    const svarFeil = svar.get("error") ?? new URLSearchParams(location.search).get("error");
    const forsok = hentGoogleForsok();
    const mal = tryggSti(forsok?.neste) ?? standard;
    setNeste(mal);
    const q = mal !== "/" ? `?neste=${encodeURIComponent(mal)}` : "";
    // Ikke la tokenet bli liggende i adressen (historikk, deling, skjermbilder).
    history.replaceState(history.state, "", location.pathname);

    (async () => {
      if (svarFeil) return setFeil(svarFeil === "access_denied" ? "Du avbrøt innloggingen hos Google." : GIKK_IKKE);

      let bruker;
      if (idToken) {
        // Tokenet må høre til forsøket som startet i denne fanen.
        if (!forsok || svar.get("state") !== forsok.state) return setFeil(GIKK_IKKE);
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: idToken,
          nonce: forsok.nonce,
        });
        if (error || !data.user) return setFeil(GIKK_IKKE);
        bruker = data.user;
      } else {
        // Ingen token i adressen (siden lastet på nytt, eller åpnet direkte).
        const { data } = await supabase.auth.getSession();
        if (!data.session) return router.replace(`/logg-inn${q}`);
        bruker = data.session.user;
      }

      // Helt ny konto: laget i samme øyeblikk som denne innloggingen.
      const laget = Date.parse(bruker.created_at);
      const sist = Date.parse(bruker.last_sign_in_at ?? bruker.created_at);
      const ny = Math.abs(sist - laget) < 60_000;

      // Nye kontoer velger fornavnet selv i velkomststegene (fylt ut fra
      // Google). Hoppet eleven over dem, får kontoen fornavnet fra Google nå:
      // første ord av hele navnet, siden Studer bare bruker fornavnet.
      const meta = bruker.user_metadata ?? {};
      if (!ny && !meta.navn) {
        const fornavn = String(meta.full_name ?? meta.name ?? "").trim().split(/\s+/)[0];
        if (fornavn) {
          await Promise.all([
            supabase.auth.updateUser({ data: { navn: fornavn } }),
            supabase.from("profiles").update({ navn: fornavn }).eq("id", bruker.id).is("navn", null),
          ]);
        }
      }
      router.replace(ny ? `/velkommen${q}` : mal);
    })();
  }, [standard, router]);

  if (feil) {
    return (
      <AuthRamme
        tittel="Det gikk ikke"
        bunn={
          <Link href={neste !== "/" ? `/logg-inn?neste=${encodeURIComponent(neste)}` : "/logg-inn"} className={pultLenke}>
            Tilbake til innloggingen
          </Link>
        }
      >
        <Melding type="feil">{feil}</Melding>
      </AuthRamme>
    );
  }

  return (
    <AuthRamme tittel="Logger inn" undertittel="Et øyeblikk, så er du inne.">
      <div role="status" className="flex items-center gap-3 text-sm text-background/60">
        <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-background/20 border-t-merke" />
        Henter kontoen din …
      </div>
    </AuthRamme>
  );
}
