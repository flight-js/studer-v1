"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// «Nytt i Studer»: det som er laget i november og desember 2026, vist én gang
// for elever som hadde konto før endringene kom – for nye elever er alt nytt.
// At meldingen er vist, lagres i brukerens metadata (følger kontoen til alle
// enheter) og i localStorage (virker med en gang, også uten nett). Neste gang:
// bytt VERSJON og FRA, og skriv en ny liste.
const VERSJON = "2026-12";
const FRA = Date.parse("2026-12-10T00:00:00+01:00"); // kontoer laget før dette
const NOKKEL = "studer:nyheter-sett";
// Bare på oversiktssidene – ikke midt i en øving, ved innlogging eller betaling.
const SIDER = new Set(["/", "/fag", "/tema", "/konto", "/konkurranse", "/belonninger", "/repeter", "/notater", "/metoder", "/hjelp"]);

export function Nyheter() {
  const { bruker } = useAuth();
  const sti = usePathname();
  const [Dialog, setDialog] = useState<typeof import("./NyheterDialog").NyheterDialog | null>(null);
  const aktuell =
    !!bruker &&
    Date.parse(bruker.created_at) < FRA &&
    bruker.user_metadata?.nyheter_sett !== VERSJON &&
    SIDER.has(sti);

  useEffect(() => {
    if (!aktuell) return;
    try {
      if (localStorage.getItem(NOKKEL) === VERSJON) return;
    } catch {}
    // Litt etter at siden har kommet på plass.
    let aktiv = true;
    const t = setTimeout(async () => {
      const modul = await import("./NyheterDialog").catch(() => null);
      if (!aktiv || !modul) return;
      setDialog(() => modul.NyheterDialog);
      // Vises bare én gang: merkes som sett med en gang den åpnes.
      try {
        localStorage.setItem(NOKKEL, VERSJON);
      } catch {}
      supabase.auth.updateUser({ data: { nyheter_sett: VERSJON } }).catch(() => {});
    }, 900);
    return () => {
      aktiv = false;
      clearTimeout(t);
    };
  }, [aktuell]);

  return Dialog ? <Dialog onLukk={() => setDialog(null)} /> : null;
}
