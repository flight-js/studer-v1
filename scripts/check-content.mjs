// Validerer alt studieinnhold i content/ og skriver en gjennomgangsrapport.
//
//   npm run content:check            – valider, skriv rapport
//   npm run content:check -- vg2     – bare ett trinn (eller vg2/kjemi1 for ett fag)
//
// Avslutter med kode 1 hvis noe bryter kravene, slik at feil stopper en build.

import { readFileSync, readdirSync, existsSync, writeFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { erSymbolformel, harGeneriskVenstreside, kortForklaringFeil } from "./lib/pensum-rader.mjs";

const ROOT = fileURLToPath(new URL("../content/", import.meta.url));
const REPORT = join(ROOT, "GJENNOMGANG.md");
const filter = process.argv[2] ?? "";

const LIMITS = {
  sammendragOrd: [300, 600],
  sammendragOrdRepetisjon: [450, 1800], // repetisjonstemaet samler hele faget (npm run content:repetisjon); påbygg samler to års pensum
  flashcards: [8, 25],
  kjernebegreper: 8, // advarsel under dette (se nivåsjekken)
  quiz: [10, 15],
  miniprove: [15, 20],
  skriv: [6, 30], // alle nivåene til sammen
  skrivRepetisjon: [12, 20], // repetisjonsprøven trekker 10 (middels og vanskelig samles ved importen)
  // Minst så mange oppgaver på et nivå før det kan velges (src/lib/miniprove.ts).
  skrivNiva: { enkel: 5, middels: 5, vanskelig: 4 },
  mindmapGreiner: 3,
};

const errors = [];
const warnings = [];
const report = [];
let temaCount = 0;

const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const words = (s) =>
  s.replace(/[#*_`>-]/g, " ").split(/\s+/).filter(Boolean).length;
const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    err(relative(ROOT, file), `ugyldig JSON (${e.message})`);
    return null;
  }
};
const dirs = (p) =>
  existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()) : [];
const inRange = (n, [min, max]) => n >= min && n <= max;
const nonEmpty = (s) => typeof s === "string" && s.trim().length > 0;
// niva mangler = kjerne (se content/types.ts)
const NIVAER = ["eksempel", "over-niva"];
const checkNiva = (where, x, navn) => {
  if (x.niva !== undefined && !NIVAER.includes(x.niva)) err(where, `${navn}: ukjent niva «${x.niva}»`);
};

function checkQuestion(where, q, { needsId = true } = {}) {
  if (needsId && !nonEmpty(q.id)) err(where, "spørsmål mangler id");
  checkNiva(where, q, q.id);
  if (!nonEmpty(q.text)) err(where, `${q.id}: mangler tekst`);
  if (!nonEmpty(q.explain)) err(where, `${q.id}: mangler forklaring`);
  if (/^riktig\b/i.test(q.explain ?? "")) err(where, `${q.id}: forklaringen skal ikke starte med «Riktig»`);
  if (q.type === "sant-usant") {
    if (typeof q.correct !== "boolean") err(where, `${q.id}: sant-usant må ha correct: true/false`);
    return;
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    err(where, `${q.id}: må ha nøyaktig 4 svaralternativer`);
    return;
  }
  // Store og små bokstaver skilles: «CO» og «Co» er ulike svar.
  if (new Set(q.options.map((o) => o.trim())).size !== 4)
    err(where, `${q.id}: to svaralternativer er like`);
  if (q.options.some((o) => !nonEmpty(o))) err(where, `${q.id}: tomt svaralternativ`);
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3)
    err(where, `${q.id}: correct må være 0–3`);
}

function countNodes(node, depth = 0) {
  if (!node || !nonEmpty(node.label)) return { n: 0, depth };
  const kids = node.children ?? [];
  let n = 1;
  let max = depth;
  for (const c of kids) {
    const r = countNodes(c, depth + 1);
    n += r.n;
    max = Math.max(max, r.depth);
  }
  return { n, depth: max };
}

function checkTema(file, tema, fag) {
  const where = relative(ROOT, file).replace(/\\/g, "/");
  temaCount++;
  for (const key of ["id", "fagId", "trinnId", "name", "intro", "sammendrag"])
    if (!nonEmpty(tema[key])) err(where, `mangler «${key}»`);
  if (tema.fagId !== fag.id) err(where, `fagId «${tema.fagId}» ≠ «${fag.id}»`);
  if (tema.trinnId !== fag.trinnId) err(where, `trinnId «${tema.trinnId}» ≠ «${fag.trinnId}»`);

  const kmNr = new Set(fag.lareplan.kompetansemaal.map((k) => k.nr));
  for (const k of fag.lareplan.kompetansemaal)
    if (!nonEmpty(k.tekst)) warn(where, `kompetansemål ${k.nr} mangler tekst fra læreplanen`);
  if (!Array.isArray(tema.kompetansemaal) || tema.kompetansemaal.length === 0)
    err(where, "mangler kompetansemål");
  else for (const nr of tema.kompetansemaal) if (!kmNr.has(nr)) err(where, `ukjent kompetansemål ${nr}`);

  const ord = words(tema.sammendrag ?? "");
  const ordKrav = tema.id === "repetisjon" ? LIMITS.sammendragOrdRepetisjon : LIMITS.sammendragOrd;
  if (!inRange(ord, ordKrav)) err(where, `sammendraget har ${ord} ord (krav ${ordKrav.join("–")})`);

  const cards = tema.flashcards ?? [];
  if (!inRange(cards.length, LIMITS.flashcards)) err(where, `${cards.length} flashcards (krav ${LIMITS.flashcards.join("–")})`);
  const terms = new Set();
  for (const c of cards) {
    if (!nonEmpty(c.term) || !nonEmpty(c.def)) err(where, `flashcard mangler begrep eller definisjon`);
    const k = c.term?.trim().toLowerCase();
    if (terms.has(k)) err(where, `flashcard «${c.term}» finnes to ganger`);
    terms.add(k);
    checkNiva(where, c, c.term);
  }
  const kjerne = cards.filter((c) => !c.niva).length;
  if (tema.kvalitet?.nivasjekk && kjerne < LIMITS.kjernebegreper)
    warn(where, `bare ${kjerne} kjernebegreper (ønsket minst ${LIMITS.kjernebegreper})`);

  const quiz = tema.quiz ?? [];
  if (!inRange(quiz.length, LIMITS.quiz)) err(where, `${quiz.length} quizspørsmål (krav ${LIMITS.quiz.join("–")})`);
  const ids = new Set();
  const texts = new Set();
  for (const q of quiz) {
    checkQuestion(where, q);
    if (ids.has(q.id)) err(where, `quiz-id «${q.id}» finnes to ganger`);
    ids.add(q.id);
    texts.add(q.text?.trim().toLowerCase());
  }
  // Riktig svar bør ikke nesten alltid stå på samme plass.
  if (quiz.length >= 8) {
    const pos = [0, 0, 0, 0];
    quiz.forEach((q) => pos[q.correct]++);
    if (Math.max(...pos) / quiz.length > 0.45)
      warn(where, `riktig svar står skjevt fordelt på plass A–D: ${pos.join("/")}`);
  }

  const mp = tema.miniprove;
  let mpTotal = 0;
  if (!mp) err(where, "mangler miniprøve");
  else {
    if (!(mp.minutter > 0)) err(where, "miniprøven mangler minutter");
    const refs = mp.quizRefs ?? [];
    for (const r of refs) if (!ids.has(r)) err(where, `miniprøven viser til ukjent quiz-id «${r}»`);
    if (new Set(refs).size !== refs.length) err(where, "miniprøven viser til samme quizspørsmål to ganger");
    for (const q of mp.ekstra ?? []) {
      if (q.type !== "flervalg" && q.type !== "sant-usant") err(where, `${q.id}: ukjent type «${q.type}»`);
      checkQuestion(where, q);
      if (ids.has(q.id)) err(where, `id «${q.id}» brukes både i quiz og miniprøve`);
      ids.add(q.id);
      if (texts.has(q.text?.trim().toLowerCase())) warn(where, `${q.id}: samme tekst som et quizspørsmål`);
    }
    mpTotal = refs.length + (mp.ekstra?.length ?? 0);
    if (!inRange(mpTotal, LIMITS.miniprove)) err(where, `miniprøven har ${mpTotal} spørsmål (krav ${LIMITS.miniprove.join("–")})`);
    // Skriveoppgavene er valgfrie til de er laget (npm run content:skriv).
    if (mp.skriv) {
      const skrivKrav = tema.id === "repetisjon" ? LIMITS.skrivRepetisjon : LIMITS.skriv;
      if (!inRange(mp.skriv.length, skrivKrav)) err(where, `${mp.skriv.length} skriveoppgaver (krav ${skrivKrav.join("–")})`);
      for (const s of mp.skriv) {
        if (!nonEmpty(s.id) || !nonEmpty(s.text) || !nonEmpty(s.fasit)) err(where, `skriveoppgave ${s.id ?? "?"} mangler id, tekst eller fasit`);
        // Vanskelighet: enkel (sikter mot 2–3, standard), middels (4–5) eller vanskelig (5–6).
        if (s.vanskelighet !== undefined && !(s.vanskelighet in LIMITS.skrivNiva))
          err(where, `${s.id}: ukjent vanskelighet «${s.vanskelighet}» (enkel, middels eller vanskelig)`);
        const maksKriterier = s.vanskelighet === "vanskelig" ? 4 : 3;
        if (!Array.isArray(s.kriterier) || !inRange(s.kriterier.length, [1, maksKriterier]) || !s.kriterier.every(nonEmpty))
          err(where, `${s.id}: skriveoppgaven må ha 1–${maksKriterier} kriterier`);
        // Repetisjonen: temaene oppgaven bygger på (slugs, se merk-repetisjon-skriv.mjs).
        if (s.temaer !== undefined && (tema.id !== "repetisjon" || !Array.isArray(s.temaer) || !inRange(s.temaer.length, [1, 3]) || !s.temaer.every(nonEmpty)))
          err(where, `${s.id}: temaer må være 1–3 temaer, og bare i repetisjonstemaet`);
        else if (s.temaer?.some((x) => x === "repetisjon" || !fag.temaer.includes(x)))
          err(where, `${s.id}: ukjent tema i temaer (${s.temaer.join(", ")})`);
        if (ids.has(s.id)) err(where, `id «${s.id}» finnes to ganger`);
        checkNiva(where, s, s.id);
        ids.add(s.id);
      }
      // Et nivå med noen få oppgaver kan ikke velges i appen ennå.
      for (const [niva, minst] of Object.entries(LIMITS.skrivNiva)) {
        const n = mp.skriv.filter((s) => (s.vanskelighet ?? "enkel") === niva).length;
        if (n > 0 && n < minst && tema.id !== "repetisjon") warn(where, `bare ${n} skriveoppgaver på nivå ${niva} (minst ${minst} før nivået kan velges)`);
      }
    }
  }

  // Formlene til formelmatchen (valgfritt, se scripts/lag-formler.mjs). Repetisjonstemaet
  // får sine ved importen.
  if (tema.formler !== undefined) {
    if (!Array.isArray(tema.formler) || tema.id === "repetisjon") err(where, "formler må være en liste, og ikke i repetisjonstemaet");
    else {
      const formler = new Set();
      for (const f of tema.formler) {
        if (![f.venstre, f.hoyre, f.navn].every(nonEmpty)) err(where, "en formel mangler venstre, høyre eller navn");
        else if (!erSymbolformel(f)) err(where, `formelen «${f.venstre} = ${f.hoyre}» er skrevet med ord`);
        else if (harGeneriskVenstreside(f)) err(where, `formelen «${f.venstre} = ${f.hoyre}» har bare et funksjonsnavn til venstre`);
        const k = `${f.venstre}=${f.hoyre}`.replace(/\s/g, "");
        if (formler.has(k)) err(where, `formelen «${f.venstre} = ${f.hoyre}» finnes to ganger`);
        formler.add(k);
      }
    }
  }

  // Begrepene til begrepmatchen (valgfritt, se scripts/lag-begreper.mjs): bare
  // begreper fra flashcardene, med en kort forklaring som ikke røper begrepet.
  if (tema.begreper !== undefined) {
    if (!Array.isArray(tema.begreper) || tema.id === "repetisjon") err(where, "begreper må være en liste, og ikke i repetisjonstemaet");
    else {
      const kortTermer = new Set(cards.map((c) => c.term?.trim().toLowerCase()));
      const sett = new Set();
      const forklaringer = new Set();
      for (const b of tema.begreper) {
        if (![b.begrep, b.kort].every(nonEmpty)) {
          err(where, "et begrep i begrepmatchen mangler begrep eller kort forklaring");
          continue;
        }
        const k = b.begrep.trim().toLowerCase();
        const f = b.kort.trim().toLowerCase();
        const feil = kortForklaringFeil(b.begrep, b.kort);
        if (!kortTermer.has(k)) err(where, `begrepet «${b.begrep}» i begrepmatchen er ikke et flashcard`);
        if (feil) err(where, `den korte forklaringen til «${b.begrep}» er ugyldig (${feil})`);
        if (sett.has(k)) err(where, `begrepet «${b.begrep}» står to ganger i begrepmatchen`);
        if (forklaringer.has(f)) err(where, `forklaringen «${b.kort}» står to ganger i begrepmatchen`);
        sett.add(k);
        forklaringer.add(f);
      }
    }
  }

  const mm = countNodes(tema.mindmap);
  if ((tema.mindmap?.children?.length ?? 0) < LIMITS.mindmapGreiner)
    err(where, `tankekartet har under ${LIMITS.mindmapGreiner} greiner`);
  if (mm.depth < 2) err(where, "tankekartet må ha minst to nivåer under roten");

  const kv = tema.kvalitet;
  if (!kv || !["utkast", "sjekkes", "godkjent"].includes(kv.status)) err(where, "ugyldig kvalitet.status");
  else if (kv.status === "sjekkes" && !(kv.merknader?.length > 0))
    err(where, "status «sjekkes» krever minst én merknad");
  if (kv?.nivasjekk !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(kv.nivasjekk))
    err(where, "kvalitet.nivasjekk må være en dato (ÅÅÅÅ-MM-DD)");

  return {
    tema,
    stats: `${ord} ord · ${cards.length} kort (${kjerne} kjerne) · ${quiz.length} quiz · ${mpTotal} i miniprøve · ${mm.n} noder i tankekart`,
  };
}

// katalog.json: alle trinn og fag. Hver fagmappe må finnes der.
const katalog = readJson(join(ROOT, "katalog.json")) ?? { trinn: [] };
const katalogFag = new Map();
for (const t of katalog.trinn)
  for (const fg of t.fag) {
    if (katalogFag.has(fg.id)) err("katalog.json", `fag-id «${fg.id}» finnes to ganger`);
    katalogFag.set(fg.id, { trinn: t.id, navn: fg.navn });
  }

for (const trinn of dirs(ROOT)) {
  for (const fagDir of dirs(join(ROOT, trinn))) {
    const key = `${trinn}/${fagDir}`;
    if (filter && !key.startsWith(filter)) continue;
    const dir = join(ROOT, trinn, fagDir);
    const fagFile = join(dir, "_fag.json");
    if (!existsSync(fagFile)) {
      err(key, "mangler _fag.json");
      continue;
    }
    const fag = readJson(fagFile);
    if (!fag) continue;
    if (fag.id !== fagDir) err(key, `mappenavn ≠ fag.id «${fag.id}»`);
    if (fag.trinnId !== trinn) err(key, `mappe-trinn ≠ trinnId «${fag.trinnId}»`);
    const iKatalog = katalogFag.get(fag.id);
    if (!iKatalog) err(key, "faget finnes ikke i katalog.json");
    else {
      if (iKatalog.trinn !== trinn) err(key, `katalog.json har faget på trinn «${iKatalog.trinn}»`);
      if (iKatalog.navn !== fag.name) err(key, `navnet «${fag.name}» ≠ «${iKatalog.navn}» i katalog.json`);
    }

    const files = readdirSync(dir).filter((f) => /^\d{2}-.+\.json$/.test(f)).sort();
    const byId = new Map();
    for (const f of files) {
      const tema = readJson(join(dir, f));
      if (!tema) continue;
      const expected = f.replace(/^\d{2}-/, "").replace(/\.json$/, "");
      if (tema.id !== expected) err(`${key}/${f}`, `id «${tema.id}» stemmer ikke med filnavnet`);
      byId.set(tema.id, checkTema(join(dir, f), tema, fag));
    }

    const done = fag.temaer.filter((id) => byId.has(id)).length;
    report.push(`## ${fag.name} (${trinn}) – ${done} av ${fag.temaer.length} temaer ferdig\n`);
    report.push(`Læreplan: [${fag.lareplan.kode}](${fag.lareplan.url})\n`);
    for (const id of fag.temaer) {
      const r = byId.get(id);
      if (!r) {
        report.push(`- ⬜ **${id}** – ikke skrevet ennå`);
        continue;
      }
      const { tema, stats } = r;
      const icon = { utkast: "🟡", sjekkes: "🔴", godkjent: "🟢" }[tema.kvalitet?.status] ?? "❔";
      report.push(`- ${icon} **${tema.name}** – ${tema.kvalitet?.status} (${stats})`);
      for (const m of tema.kvalitet?.merknader ?? []) report.push(`  - Sjekk: ${m}`);
    }
    for (const id of byId.keys()) if (!fag.temaer.includes(id)) err(key, `temaet «${id}» mangler i _fag.json`);
    report.push("");
  }
}

const header = [
  "# Gjennomgang av studieinnhold",
  "",
  "Generert av `npm run content:check`. Ikke rediger for hånd.",
  "",
  "🟡 utkast – ikke gjennomgått av et menneske · 🔴 sjekkes – har påstander som må dobbeltsjekkes · 🟢 godkjent",
  "",
  "Alt innhold er skrevet med egne ord ut fra LK20-læreplanene. Før publisering bør en lærer lese gjennom hvert tema og sette status til «godkjent».",
  "",
];
if (!filter) writeFileSync(REPORT, header.concat(report).join("\n") + "\n");

for (const w of warnings) console.warn(`⚠  ${w}`);
for (const e of errors) console.error(`✗  ${e}`);
console.log(
  `\n${temaCount} temaer sjekket · ${errors.length} feil · ${warnings.length} advarsler` +
    (filter ? "" : ` · rapport: ${relative(process.cwd(), REPORT)}`)
);
process.exit(errors.length ? 1 : 0);
