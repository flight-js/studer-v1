// Huskekoblingene i escape room: ett bilde av betydningen per kort og formel.
// Rører bare public/escape/husk/ – aldri content/ og aldri databasen.
//
//   npm run content:huske                     sjekk alt (feiler ved mangler)
//   npm run content:huske -- status           hvor mye som er skrevet per fag
//   npm run content:huske -- liste norsk-8    kort i faget som mangler bilde
//   npm run content:huske -- inn norsk-8      les linjer fra stdin: «12 l en rev på jakt»
//
// «12 =» godtar forslaget i lista (samme begrep fra et annet fag).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KART } from "../src/lib/escape/kart.ts";
import { huskenokkel, huskesetning } from "../src/lib/escape/huskesteder.ts";
import { pensumRader } from "./lib/pensum-rader.mjs";

const ROT = fileURLToPath(new URL("../public/escape/husk/", import.meta.url));
const MAKS_ORD = 12;
const MAKS_MOTIV = 8;
const steder = Object.values(KART).flatMap((k) => k.rom.flatMap((r) => r.steder.map((s) => s.navn)));
const ord = (s) => s.trim().split(/\s+/).length;
const fil = (temaId) => join(ROT, ...temaId.split(":")) + ".json";
const les = (temaId) => (existsSync(fil(temaId)) ? JSON.parse(readFileSync(fil(temaId), "utf8")) : {});

// Samme kort og formler som start_escape kan trekke (ikke repetisjon av faget).
const fag = new Map();
for (const { fagId, temaer } of pensumRader().innhold) {
  const liste = [];
  for (const { tema, innhold, flashcards } of temaer) {
    if (tema.slug === "repetisjon") continue;
    const definert = new Map(
      innhold.begreper.filter((b) => b.hoyre.trim()).map((b) => [huskenokkel(b.venstre), b.hoyre.trim()])
    );
    const kort = new Map();
    for (const k of flashcards) {
      const n = huskenokkel(k.begrep);
      if (!kort.has(n)) kort.set(n, { begrep: k.begrep.trim(), betydning: definert.get(n) ?? k.forklaring.trim() });
    }
    for (const f of innhold.formler) {
      const n = huskenokkel(f.navn ?? "");
      if (n && f.venstre.trim() && f.hoyre.trim() && !kort.has(n)) {
        kort.set(n, { begrep: f.navn.trim(), betydning: `${f.venstre.trim()} = ${f.hoyre.trim()}` });
      }
    }
    liste.push({ id: tema.id, navn: tema.slug, kort });
  }
  fag.set(fagId, liste);
}

// Hva som alt er skrevet, for gjenbruk når samme begrep dukker opp flere steder.
function skrevet() {
  const likt = new Map();
  const navn = new Map();
  for (const liste of fag.values()) for (const t of liste) {
    const data = les(t.id);
    for (const [n, k] of t.kort) if (data[n]) {
      likt.set(n + "|" + huskenokkel(k.betydning), data[n]);
      navn.set(n, { bilde: data[n], betydning: k.betydning });
    }
  }
  return { likt, navn };
}

function feilI(begrep, linje) {
  const [, slag, tekst] = /^([tlvfsa]) (.+)$/.exec(linje) ?? [];
  if (!slag) return "mangler slag (t l v f s a)";
  if (tekst !== tekst.trim() || /[.!]$/.test(tekst)) return "skal ikke slutte med punktum";
  if (/^(den|det|de) /i.test(tekst)) return "må stå i ubestemt form";
  // «… ligger det alle lovene» og «… løper det Luther» er ikke norsk. «viser …» og «Se for deg …» tåler det.
  if (!"sa".includes(slag) && /^(alle|alt|hver|samme|bare|[A-ZÆØÅ][a-zæøå]+)\b/.test(tekst)) return "må stå i ubestemt form";
  if (ord(tekst) > MAKS_MOTIV) return `over ${MAKS_MOTIV} ord`;
  const n = huskenokkel(begrep);
  if (n.length > 3 && huskenokkel(tekst) === n) return "gjentar bare begrepet";
  return null;
}

function nummerert(liste) {
  const ut = [];
  for (const t of liste) for (const [n, k] of t.kort) ut.push({ tema: t, n, ...k });
  return ut;
}

const [kommando = "sjekk", fagId, ...valg] = process.argv.slice(2);

if (kommando === "status") {
  let alt = 0;
  let ferdig = 0;
  for (const [id, liste] of fag) {
    const alle = nummerert(liste);
    const har = alle.filter((k) => les(k.tema.id)[k.n]).length;
    alt += alle.length;
    ferdig += har;
    console.log(`${har === alle.length ? "✓" : har ? "…" : " "} ${id} ${har}/${alle.length}`);
  }
  console.log(`Totalt ${ferdig}/${alt}`);
} else if (kommando === "liste" || kommando === "inn") {
  const liste = fag.get(fagId);
  if (!liste) throw new Error("Ukjent fag: " + fagId);
  const alle = nummerert(liste);
  const { likt, navn } = skrevet();
  const nye = new Map();
  const sett = (k, bilde) => {
    if (!nye.has(k.tema.id)) nye.set(k.tema.id, les(k.tema.id));
    nye.get(k.tema.id)[k.n] = bilde;
  };
  const har = (k) => (nye.get(k.tema.id) ?? les(k.tema.id))[k.n];

  if (kommando === "inn") {
    const feil = [];
    for (const rad of readFileSync(0, "utf8").split(/\r?\n/)) {
      if (!rad.trim() || rad.startsWith("#")) continue;
      const [, nr, resten] = /^(\d+) (.+)$/.exec(rad.trim()) ?? [];
      const k = alle[nr - 1];
      const bilde = resten === "=" ? navn.get(k?.n)?.bilde : resten;
      const f = !k ? "ukjent nummer" : !bilde ? "har ikke noe forslag" : feilI(k.begrep, bilde);
      if (f) feil.push(`${rad} → ${f}`);
      else {
        sett(k, bilde);
        likt.set(k.n + "|" + huskenokkel(k.betydning), bilde);
      }
    }
    if (feil.length) console.log("IKKE LAGT INN:\n" + feil.join("\n"));
  }
  // Samme begrep med samme betydning får samme bilde overalt.
  for (const k of alle) if (!har(k)) {
    const samme = likt.get(k.n + "|" + huskenokkel(k.betydning));
    if (samme) sett(k, samme);
  }
  for (const [id, data] of nye) {
    const t = liste.find((x) => x.id === id);
    const sortert = Object.fromEntries([...t.kort.keys()].filter((n) => data[n]).map((n) => [n, data[n]]));
    mkdirSync(dirname(fil(id)), { recursive: true });
    writeFileSync(fil(id), JSON.stringify(sortert, null, 1) + "\n");
  }
  const mangler = alle.map((k, i) => ({ ...k, nr: i + 1 })).filter((k) => !har(k));
  if (kommando === "inn") console.log(`${fagId}: ${alle.length - mangler.length}/${alle.length}`);
  else {
    const fra = Number(valg[0] ?? 0);
    let tema = "";
    for (const k of mangler.slice(fra, fra + Number(valg[1] ?? 400))) {
      if (k.tema.navn !== tema) console.log("# " + (tema = k.tema.navn));
      const forslag = navn.get(k.n);
      console.log(`${k.nr} ${k.begrep} → ${k.betydning}${forslag ? `  [= ${forslag.bilde}]` : ""}`);
    }
  }
} else if (kommando === "sjekk") {
  const feil = [];
  let antall = 0;
  let lengst = 0;
  for (const liste of fag.values()) for (const t of liste) {
    const data = les(t.id);
    const brukt = new Map();
    for (const [n, k] of t.kort) {
      antall++;
      const sted = `${t.id} «${k.begrep}»`;
      const bilde = data[n];
      if (!bilde) {
        feil.push(sted + ": mangler");
        continue;
      }
      const f = feilI(k.begrep, bilde);
      if (f) feil.push(`${sted}: ${f}`);
      if (brukt.has(bilde)) feil.push(`${sted}: samme bilde som «${brukt.get(bilde)}»`);
      brukt.set(bilde, k.begrep);
      for (const s of steder) {
        const setning = huskesetning(s, bilde);
        lengst = Math.max(lengst, ord(setning ?? ""));
        if (!setning || ord(setning) > MAKS_ORD) feil.push(`${sted}: passer ikke på ${s}`);
      }
    }
    for (const n of Object.keys(data)) if (!t.kort.has(n)) feil.push(`${t.id}: ukjent begrep «${n}»`);
  }
  console.log(`${antall} kort og formler, ${steder.length} steder, lengste setning ${lengst} ord.`);
  if (feil.length) {
    console.log(feil.slice(0, 60).join("\n"));
    console.log(`${feil.length} feil`);
    process.exitCode = 1;
  } else console.log("Alt er på plass.");
} else throw new Error("Ukjent kommando: " + kommando);
