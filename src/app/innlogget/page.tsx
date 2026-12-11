"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthRamme, Melding, pultLenke, useNeste } from "@/components/AuthRamme";
import { supabase } from "@/lib/supabase";

// Hit sender Supabase eleven etter «Fortsett med Google» (se loggInnMed i
// lib/supabase.ts). Økten står etter # i adressen. Den lagres her, fjernes fra
// adressen med en gang, og så går eleven videre: helt nye kontoer til
// velkomststegene, alle andre dit de skulle.
export default function InnloggetPage() {
  return (
    <Suspense>
      <Innlogget />
    </Suspense>
  );
}

const GIKK_IKKE = "Innloggingen med Google gikk ikke. Prøv igjen, eller logg inn med e-post.";

function Innlogget() {
  const router = useRouter();
  const neste = useNeste();
  const [feil, setFeil] = useState<string | null>(null);
  const startet = useRef(false);

  useEffect(() => {
    if (startet.current) return;
    startet.current = true;

    const hash = new URLSearchParams(location.hash.slice(1));
    const sok = new URLSearchParams(location.search);
    const tilgang = hash.get("access_token");
    const fornying = hash.get("refresh_token");
    const svarFeil = hash.get("error") ?? sok.get("error");
    const q = neste !== "/" ? `?neste=${encodeURIComponent(neste)}` : "";
    // Ikke la økten bli liggende i adressen (historikk, deling, skjermbilder).
    history.replaceState(history.state, "", `${location.pathname}${q}`);

    (async () => {
      if (svarFeil) return setFeil(svarFeil === "access_denied" ? "Du avbrøt innloggingen hos Google." : GIKK_IKKE);

      let bruker;
      if (tilgang && fornying) {
        const { data, error } = await supabase.auth.setSession({ access_token: tilgang, refresh_token: fornying });
        if (error || !data.user) return setFeil(GIKK_IKKE);
        bruker = data.user;
      } else {
        // Ingen økt i adressen (siden lastet på nytt, eller åpnet direkte).
        const { data } = await supabase.auth.getSession();
        if (!data.session) return router.replace(`/logg-inn${q}`);
        bruker = data.session.user;
      }

      // Studer bruker bare fornavnet. Google gir hele navnet; ta første ord
      // inn i kontoen og profilen når de ikke har et navn fra før.
      const meta = bruker.user_metadata ?? {};
      if (!meta.navn) {
        const fornavn = String(meta.full_name ?? meta.name ?? "").trim().split(/\s+/)[0];
        if (fornavn) {
          await Promise.all([
            supabase.auth.updateUser({ data: { navn: fornavn } }),
            supabase.from("profiles").update({ navn: fornavn }).eq("id", bruker.id).is("navn", null),
          ]);
        }
      }

      // Helt ny konto: laget i samme øyeblikk som denne innloggingen.
      const laget = Date.parse(bruker.created_at);
      const sist = Date.parse(bruker.last_sign_in_at ?? bruker.created_at);
      const ny = Math.abs(sist - laget) < 60_000;
      router.replace(ny ? `/velkommen${q}` : neste);
    })();
  }, [neste, router]);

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
