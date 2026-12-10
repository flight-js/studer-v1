// De åpne pensumsidene (/pensum): leser innholdet i content/ når nettsiden
// bygges, så hvert fag og hvert tema får en egen side Google kan finne. Kjører
// bare på byggeserveren (node:fs) – appen henter fortsatt pensum fra Supabase.
//
// Med: intro, kompetansemål, hele sammendraget, begreper (flashcardene) og
// formler. Ikke med: quiz, miniprøver og fasiter – de er i øvingene.
// Temaer med kvalitet «sjekkes» har påstander som ikke er dobbeltsjekket, og
// vises ikke før de er godkjent. Repetisjonen av hele faget lages ved importen
// og har ikke et eget sammendrag.

import fs from "node:fs";
import path from "node:path";
import type { FagContent, Katalog, TemaContent } from "../../content/types";

export type PensumTema = {
  id: string; // slug, unik innen faget
  fagId: string;
  navn: string;
  intro: string;
  sammendrag: string;
  kort: { term: string; def: string }[]; // kjernebegrepene først
  antallKort: number;
  antallQuiz: number;
  formler: { venstre: string; hoyre: string; navn: string }[];
  kompetansemaal: string[];
};

export type PensumFag = {
  id: string;
  navn: string; // som i appen, f.eks. «Norsk»
  fulltNavn: string; // med trinnet når navnet finnes på flere trinn: «Norsk 10. trinn»
  trinnId: string;
  trinnNavn: string;
  lareplan: { kode: string; url: string };
  temaer: PensumTema[];
};

export type PensumTrinn = { id: string; navn: string; fag: PensumFag[] };

const ROT = path.join(process.env.STUDER_PROSJEKT || process.cwd(), "content");
const les = <T>(fil: string): T => JSON.parse(fs.readFileSync(fil, "utf8")) as T;

let lagret: PensumTrinn[] | null = null;

export function pensum(): PensumTrinn[] {
  if (lagret) return lagret;
  const katalog = les<Katalog>(path.join(ROT, "katalog.json"));
  const trinnPerNavn = new Map<string, number>();
  for (const t of katalog.trinn) for (const f of t.fag) trinnPerNavn.set(f.navn, (trinnPerNavn.get(f.navn) ?? 0) + 1);
  lagret = katalog.trinn.map((t) => ({
    id: t.id,
    navn: t.navn,
    fag: t.fag
      .map((f) => {
        const fulltNavn = (trinnPerNavn.get(f.navn) ?? 0) > 1 ? `${f.navn} ${trinnord(t.navn)}` : f.navn;
        return lesFag(t.id, t.navn, f.id, fulltNavn);
      })
      .filter((f): f is PensumFag => !!f && f.temaer.length > 0),
  }));
  return lagret;
}

// «8. trinn» og «Vg1» står som de er; «Påbygg» blir «påbygg» midt i et navn.
const trinnord = (navn: string) => (/^\d|^Vg/.test(navn) ? navn : navn.toLowerCase());

function lesFag(trinnId: string, trinnNavn: string, fagId: string, fulltNavn: string): PensumFag | null {
  const mappe = path.join(ROT, trinnId, fagId);
  const fagfil = path.join(mappe, "_fag.json");
  if (!fs.existsSync(fagfil)) return null;
  const fag = les<FagContent>(fagfil);
  const filer = new Map(
    fs
      .readdirSync(mappe)
      .filter((f) => /^\d\d-.+\.json$/.test(f))
      .map((f) => {
        const tema = les<TemaContent>(path.join(mappe, f));
        return [tema.id, tema] as const;
      })
  );
  const maal = new Map(fag.lareplan.kompetansemaal.map((k) => [k.nr, k.tekst]));
  const temaer = fag.temaer
    .map((id) => filer.get(id))
    .filter((t): t is TemaContent => !!t && t.id !== "repetisjon" && t.kvalitet?.status !== "sjekkes")
    .map(
      (t): PensumTema => ({
        id: t.id,
        fagId,
        navn: t.name,
        intro: t.intro,
        sammendrag: t.sammendrag,
        kort: [...t.flashcards.filter((k) => !k.niva), ...t.flashcards.filter((k) => k.niva)].map(({ term, def }) => ({
          term,
          def,
        })),
        antallKort: t.flashcards.length,
        antallQuiz: t.quiz.length,
        formler: t.formler ?? [],
        kompetansemaal: t.kompetansemaal.map((nr) => maal.get(nr)).filter((k): k is string => !!k),
      })
    );
  return {
    id: fagId,
    navn: fag.name,
    fulltNavn,
    trinnId,
    trinnNavn,
    lareplan: { kode: fag.lareplan.kode, url: fag.lareplan.url },
    temaer,
  };
}

export const alleFag = () => pensum().flatMap((t) => t.fag);
export const finnFag = (fagId: string) => alleFag().find((f) => f.id === fagId) ?? null;

export const fagSti = (fagId: string) => `/pensum/${fagId}`;
export const temaSti = (fagId: string, temaId: string) => `/pensum/${fagId}/${temaId}`;

// Samme sted i appen (som temaHref og Fagkatalog). lib/pensum.ts importeres
// ikke her, siden den henter fra Supabase i nettleseren.
export const appTema = (fagId: string, temaId: string) =>
  `/tema?fag=${encodeURIComponent(fagId)}&tema=${encodeURIComponent(temaId)}`;
export const appFag = (f: PensumFag) => `/fag?trinn=${encodeURIComponent(f.trinnId)}&fag=${encodeURIComponent(f.id)}`;

// Beskrivelsen i søkeresultatet: Google viser rundt 155 tegn.
export function beskrivelse(tekst: string, tillegg: string) {
  const hel = `${tekst} ${tillegg}`;
  if (hel.length <= 158) return hel;
  if (tekst.length <= 158) return tekst;
  return `${tekst.slice(0, 155).replace(/\s+\S*$/, "")} …`;
}
