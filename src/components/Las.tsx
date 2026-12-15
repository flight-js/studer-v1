"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, Check, Lock } from "@/components/icons";
import { Laster } from "@/components/Tilstand";
import { useTilgang } from "@/lib/auth";
import { abonnementHref } from "@/lib/betaling";
import { FORDELER, PRIS, PROVEDAGER, gratisTil, premiumKnapp, prisPerDag } from "@/lib/priser";

// Det eleven ser når noe er med i Premium. Gratisplanen har flashcards, quiz,
// sammendrag, formelmatch, begrepmatch og konkurransen. Premium låser opp
// miniprøvene og det KI gjør (retting, AI-hjelp, egne notater),
// repetisjonen av hele faget og tankekartene. Selve låsen sitter i databasen
// og serverfunksjonene (public.har_tilgang) – dette er bare det eleven ser.

const neste = () => (typeof window === "undefined" ? undefined : window.location.pathname + window.location.search);

// Gratisbrukere som trykker på noe som er med i Premium, sendes rett til
// prissiden (/abonnement, der de velger plan – ikke rett til Stripe). «til»:
// siden de kommer tilbake til etterpå (standard: der de er nå).
export function useTilPremium() {
  const router = useRouter();
  return (til?: string) => router.push(abonnementHref(til ?? neste()));
}

// font-body: merket står ofte inne i en overskrift, og h2/h3 har Fraunces –
// uten den ble «PREMIUM» seriffer i versaler noen steder. På gull (pa="gull")
// er merket mørkt med gull skrift.
export function PremiumMerke({ className = "", pa }: { className?: string; pa?: "gull" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-1 font-body text-[11px] font-bold uppercase tracking-[0.06em] leading-none ${
        pa === "gull" ? "bg-gull-blekk text-[#f6dc8a]" : "bg-merke text-pa-merke"
      } ${className}`}
    >
      Premium
    </span>
  );
}

// Knappen på gull: mørkt blekk med gull skrift og en glans over når pekeren er der.
export const gullKnapp =
  "glans group inline-flex items-center justify-center gap-2 bg-gull-blekk font-semibold text-[#fbe7a6] shadow-[0_14px_30px_-14px_rgb(43_31_6/0.7)] transition-[translate,scale,box-shadow] duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]";

export function PremiumFordeler({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-col gap-2.5 ${className}`}>
      {FORDELER.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-[15px] leading-snug">
          <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-success-tint text-success-ink flex items-center justify-center" aria-hidden="true">
            <Check size={13} />
          </span>
          {f}
        </li>
      ))}
    </ul>
  );
}

export function PremiumLenke({ til, kanProve, lys }: { til?: string; kanProve: boolean; lys?: boolean }) {
  return (
    <Link
      href={abonnementHref(til ?? neste())}
      className={`group trykk inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold ${
        lys ? "bg-background text-foreground hover:bg-surface" : "trykk-blaa bg-primary text-white hover:bg-primary-dark"
      }`}
    >
      {premiumKnapp(kanProve)}
      <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}

const provetekst = `Du betaler ingenting de første ${PROVEDAGER} dagene, og kan avslutte når du vil.`;

// Hel side når en Premium-øving åpnes direkte (repetisjonen av hele faget,
// egne notater).
export function KreverPremium({
  tittel = "Dette er med i Premium",
  tekst,
  tilbake,
  tilbakeTekst = "Tilbake til temaet",
}: {
  tittel?: string;
  tekst: string;
  tilbake?: string;
  tilbakeTekst?: string;
}) {
  const { laster, innlogget, premium, kanProve } = useTilgang();
  const router = useRouter();
  // Innlogget uten Premium: rett til prissiden. Siden under vises bare et
  // øyeblikk (og uten JavaScript).
  const send = !laster && innlogget && !premium;
  useEffect(() => {
    if (send) router.replace(abonnementHref(neste()));
  }, [send, router]);
  if (laster || send) return <Laster />;
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-5 px-5 py-20 text-center rise">
      <PremiumMerke />
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] max-w-[22ch]">{tittel}</h1>
      <p className="text-lg text-ink-soft max-w-[46ch]">{tekst}</p>
      <div className="w-full max-w-sm text-left bg-surface border border-border rounded-2xl p-5 flex flex-col gap-3">
        <span className="text-sm font-semibold text-muted">Med Premium får du</span>
        <PremiumFordeler />
      </div>
      <div className="flex flex-wrap justify-center gap-3 mt-1">
        <PremiumLenke kanProve={kanProve} />
        {tilbake && (
          <Link
            href={tilbake}
            className="inline-flex items-center border-[1.5px] border-border-strong px-5 py-3.5 rounded-xl text-sm font-semibold hover:border-foreground transition-[color,background-color,border-color,scale] active:scale-[0.98]"
          >
            {tilbakeTekst}
          </Link>
        )}
      </div>
      <p className="text-sm text-muted max-w-[44ch]">
        {kanProve ? provetekst : `Fra ${PRIS.maned} kr i måneden. Avslutt når du vil.`}
      </p>
    </div>
  );
}

// Et tilbud midt i en øving, der Premium gir mer (tankekartet i sammendraget).
// Vises bare for innloggede uten Premium.
export function PremiumTilbud({
  tittel,
  tekst,
  til,
  children,
}: {
  tittel: string;
  tekst: React.ReactNode;
  til?: string;
  children?: React.ReactNode;
}) {
  const { laster, innlogget, premium, kanProve } = useTilgang();
  if (laster || !innlogget || premium) return null;
  return (
    <div className="w-full rounded-3xl border border-border bg-surface p-5 sm:p-7 flex flex-col gap-4 text-left rise">
      <div className="flex flex-col gap-2 items-start">
        <PremiumMerke />
        <h2 className="font-display text-2xl font-semibold tracking-[-0.015em]">{tittel}</h2>
        <p className="text-ink-soft leading-relaxed max-w-[56ch]">{tekst}</p>
      </div>
      {children}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <PremiumLenke til={til} kanProve={kanProve} />
        <span className="text-sm text-muted">
          {kanProve ? `${PROVEDAGER} dager gratis, avslutt når du vil.` : `Fra ${PRIS.maned} kr i måneden.`}
        </span>
      </div>
    </div>
  );
}

const LAAST = ["Miniprøver", "Spør AI", "Egne notater", "Studiemetoder", "Escape room", "Repetisjon av hele faget", "Tankekart"];

// Kortet på startsiden, i fagoversikten og i temaet, i gull. Vises bare for
// innloggede uten Premium. På startsiden står elevens svakeste tema (quiz og
// miniprøver de siste 90 dagene) i kortet – ekte tall, ingen påfunn.
export function Premiumkort({
  neste: til,
  svakest,
}: {
  neste?: string;
  svakest?: { navn: string; prosent: number } | null;
}) {
  const { laster, innlogget, premium, kanProve } = useTilgang();
  if (laster || !innlogget || premium) return null;
  return <PremiumkortInnhold til={til} svakest={svakest} kanProve={kanProve} />;
}

export function PremiumkortInnhold({
  til,
  svakest,
  kanProve,
}: {
  til?: string;
  svakest?: { navn: string; prosent: number } | null;
  kanProve: boolean;
}) {
  return (
    <div className="gull rounded-3xl px-6 py-7 sm:px-9 sm:py-9 rise">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12">
        <div className="flex flex-col items-start gap-4">
          <span className="flex flex-wrap items-center gap-2.5">
            <PremiumMerke pa="gull" />
            {kanProve && <span className="text-xs font-semibold text-gull-blekk/70">{PROVEDAGER} dager gratis</span>}
          </span>
          <p className="font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.025em] sm:text-[2.6rem]">
            Ta prøven før prøven.
          </p>
          <p className="max-w-[54ch] text-[15px] leading-relaxed text-gull-blekk/80">
            Miniprøver på tid med skriveoppgaver rettet av KI, og AI som forklarer det du står fast på. I alle fag.
          </p>
          {svakest && (
            <p className="max-w-[54ch] rounded-2xl bg-white/40 px-4 py-3 text-sm leading-snug ring-1 ring-white/60">
              Du har <strong className="font-semibold">{svakest.prosent} % riktig</strong> i {svakest.navn}. En miniprøve
              viser deg hva som mangler.
            </p>
          )}
          <ul aria-label="Med i Premium" className="flex flex-wrap gap-2">
            {LAAST.map((f) => (
              <li
                key={f}
                className="inline-flex items-center gap-1.5 rounded-full bg-gull-blekk/[0.07] px-3 py-1.5 text-[13px] font-semibold ring-1 ring-gull-blekk/15"
              >
                <Lock size={12} />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2.5 lg:items-end">
          <Link href={abonnementHref(til ?? neste())} className={`${gullKnapp} rounded-2xl px-6 py-4 text-base`}>
            {kanProve ? "Start gratis i dag" : "Få Premium"}
            <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <span className="text-sm font-medium text-gull-blekk/70">
            {kanProve ? `Gratis til ${gratisTil()}. Avslutt når du vil.` : `Fra ${prisPerDag} kr om dagen med årsplan.`}
          </span>
        </div>
      </div>
    </div>
  );
}
