// Lager de korte forklaringene til begrepmatchen («begreper» i temafilen).
//
// Begrepmatch er formelmatch med begreper: eleven kobler et begrep med en kort
// forklaring. KI skriver for hvert flashcard i temaet et synonym eller et kort
// sammendrag av forklaringen (så få ord som mulig). Bare begreper som står i
// temaets flashcards blir med, og forklaringer som røper begrepet, er for
// lange eller er like en annen, forkastes. De forkastede sendes tilbake én gang
// med grunnen, så KI kan prøve igjen. Repetisjonstemaet får begrepene fra
// alle temaene i faget ved importen (se scripts/lib/pensum-rader.mjs).
//
//   npm run content:begreper -- geografi-vg1           – bare disse fagene
//   npm run content:begreper -- --pa-nytt geografi-vg1 – lag på nytt også der det finnes
//
// Leser AI_API_KEY (og ev. AI_BASE_URL, AI_MODELL_INNHOLD, AI_RESONNERING_INNHOLD)
// fra .env.local. Etterpå: npm run content:import -- --publiser-utkast <fag …>

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { kortForklaringFeil } from "./lib/pensum-rader.mjs";

const ROOT = fileURLToPath(new URL("../content/", import.meta.url));
const ENV = fileURLToPath(new URL("../.env.local", import.meta.url));
const env = existsSync(ENV)
  ? Object.fromEntries(
      readFileSync(ENV, "utf8")
        .split(/\r?\n/)
        .filter((l) => /^[A-Z0-9_]+=/.test(l))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()])
    )
  : {};

const API_NOKKEL = env.AI_API_KEY;
const BASE_URL = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
const MODELL = env.AI_MODELL_INNHOLD || env.AI_MODELL || "gpt-6-luna";
const RESONNERING = env.AI_RESONNERING_INNHOLD || "medium";
const ER_OPENAI = new URL(BASE_URL).hostname.endsWith("openai.com");
// Dollar per million tokens (inn, ut) – oppdater ved modellbytte.
const PRIS = { inn: 0.1, ut: 0.5 };

if (!API_NOKKEL) {
  console.error("Legg AI_API_KEY=… i .env.local først (filen ignoreres av git).");
  process.exit(1);
}

const args = process.argv.slice(2);
const paNytt = args.includes("--pa-nytt");
const bareFag = args.filter((a) => !a.startsWith("--"));
if (!bareFag.length) {
  console.error("Skriv hvilke fag, for eksempel: npm run content:begreper -- geografi-vg1");
  process.exit(1);
}

const TRINN = { 8: "8. trinn", 9: "9. trinn", 10: "10. trinn", vg1: "Vg1", vg2: "Vg2", vg3: "Vg3", pabygg: "påbygg" };
const dirs = (p) => readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory());
const lesJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const skrivJson = (p, data) => writeFileSync(p, JSON.stringify(data, null, 2) + "\n");

// Temaene som skal ha begreper -----------------------------------------------------

const jobber = [];
for (const trinn of dirs(ROOT)) {
  for (const fag of dirs(join(ROOT, trinn))) {
    const dir = join(ROOT, trinn, fag);
    if (!bareFag.includes(fag) || !existsSync(join(dir, "_fag.json"))) continue;
    const meta = lesJson(join(dir, "_fag.json"));
    for (const fil of readdirSync(dir).filter((f) => /^\d{2}-.+\.json$/.test(f))) {
      const t = lesJson(join(dir, fil));
      if (t.id === "repetisjon" || (!paNytt && t.begreper)) continue;
      jobber.push({ sti: join(dir, fil), navn: `${fag}/${t.id}`, fag: meta.name, trinn: TRINN[trinn] ?? trinn });
    }
  }
}
const ukjente = bareFag.filter((f) => !dirs(ROOT).some((tr) => existsSync(join(ROOT, tr, f, "_fag.json"))));
if (ukjente.length) {
  console.error(`Fant ikke faget: ${ukjente.join(", ")}`);
  process.exit(1);
}
console.log(`Modell: ${MODELL} · resonnering: ${ER_OPENAI ? RESONNERING : "–"} · ${jobber.length} temaer`);

// Rydding --------------------------------------------------------------------------

const enkel = (s) => (s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

// fra: begreper som allerede er godtatt (fra første runde).
// forkastet: { begrep, kort, grunn } – begrep er null når det ikke er et flashcard.
function rens(liste, kort, fra = []) {
  const termer = new Map(kort.map((c) => [enkel(c.term), c.term]));
  const brukt = new Set(fra.map((b) => enkel(b.begrep)));
  const forklaringer = new Set(fra.map((b) => enkel(b.kort)));
  const ut = [...fra];
  const forkastet = [];
  for (const b of liste ?? []) {
    const begrep = termer.get(enkel(b.begrep));
    const forklaring = (b.kort ?? "").trim().replace(/[.;:]+$/, "");
    if (!begrep) {
      if (b.begrep) forkastet.push({ begrep: null, kort: b.begrep, grunn: "ikke et flashcard i temaet" });
      continue;
    }
    if (!forklaring || brukt.has(enkel(begrep))) continue;
    const feil = kortForklaringFeil(begrep, forklaring);
    if (feil) forkastet.push({ begrep, kort: forklaring, grunn: feil });
    else if (forklaringer.has(enkel(forklaring)))
      forkastet.push({ begrep, kort: forklaring, grunn: "samme som et annet begrep" });
    else {
      brukt.add(enkel(begrep));
      forklaringer.add(enkel(forklaring));
      ut.push({ begrep, kort: forklaring });
    }
  }
  return { begreper: ut, forkastet };
}

const system = (jobb) => `Du hjelper øveappen Studer for norske elever på ${jobb.trinn} i faget ${jobb.fag}. Appen har en begrepmatch: eleven ser begrepene i et tema og korte forklaringer som løse brikker på tid, og skal koble hvert begrep med forklaringen som hører til.

Skriv en kort forklaring til hvert begrep i flashcardene under:
- Så få ord som mulig: helst 1–4 ord, aldri over 6. Ikke hele setninger, ingen punktum.
- Finnes det et godt synonym eller et kjent ord med samme betydning, bruk det (for eksempel «Demokrati» → «folkestyre», «Erosjon» → «nedbryting og transport av løsmasser»).
- Ellers et kort sammendrag av forklaringen i flashcardet, med det som skiller begrepet fra de andre i temaet. Bare det som står i forklaringen – ikke legg til nye fakta.
- Skriv slik en god lærer ville sagt det til eleven: vanlige ord og gjerne verb («formet av elv», «går fra hverandre», «informasjon du har samlet inn selv»). Unngå tunge substantiver og byråkratspråk («egeninnsamlet informasjon», «regelverk for arealdisponering og oppføring», «nedbrytende og flyttende naturkrefter»).
- Står det et kjent eksempel i flashcardet, kan du ta det med etter «som» når det gjør begrepet lett å kjenne igjen («tar aldri slutt, som sol», «begrenset mengde, som olje»).
- Konkret og kort slår fullstendig: «formet av isbre» er bedre enn «bred, avrundet fordypning etter isbre».
- Forklaringen kan ikke inneholde begrepet selv, en del av det eller et ord med samme stamme («Kartprojeksjon» → ikke «projeksjon av jorda»). Da blir det for lett.
- Hver forklaring må være ulik de andre, så bare ett begrep passer. Pass på begreper som ligner (som «Stor målestokk» og «Liten målestokk»), og bruk ikke de samme ordene i forklaringene til to begreper som lett blandes (som en prosess og kraften bak den).
- Samme språk som flashcardet (bokmål, nynorsk eller engelsk), liten forbokstav med mindre ordet er et navn eller en forkortelse.
- begrep skrives nøyaktig som i flashcardet.
- Hopp over begreper der en kort forklaring ville blitt misvisende, eller der begrepet bare er et tall, et eksempel eller en utregning (som «Målestokk 1 : 50 000»).`;

const FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "begreper",
    strict: true,
    schema: {
      type: "object",
      properties: {
        begreper: {
          type: "array",
          items: {
            type: "object",
            properties: { begrep: { type: "string" }, kort: { type: "string" } },
            required: ["begrep", "kort"],
            additionalProperties: false,
          },
        },
      },
      required: ["begreper"],
      additionalProperties: false,
    },
  },
};

// Kall og lagring ------------------------------------------------------------------

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const KREDITTFEIL = ["insufficient_quota", "credit_balance_exhausted"];

async function kall(body) {
  for (let forsok = 1; forsok <= 4; forsok++) {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${API_NOKKEL}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });
    const data = await res.json();
    if (res.ok) return data;
    if (KREDITTFEIL.includes(data.error?.code)) throw new Error("tom for kreditt hos OpenAI");
    if (res.status === 429 || res.status >= 500) {
      await vent(5000 * forsok);
      continue;
    }
    throw new Error(`${res.status}: ${JSON.stringify(data.error ?? data).slice(0, 300)}`);
  }
  throw new Error("ga opp etter fire forsøk");
}

// «begreper» legges rett etter formlene (eller quizen) i temafilen.
function medBegreper(t, begreper) {
  const ut = {};
  const etter = t.formler ? "formler" : "quiz";
  for (const [k, v] of Object.entries(t)) {
    if (k === "begreper") continue;
    ut[k] = v;
    if (k === etter) ut.begreper = begreper;
  }
  return ut;
}

const pris = (data) =>
  (((data.usage?.prompt_tokens ?? 0) * PRIS.inn + (data.usage?.completion_tokens ?? 0) * PRIS.ut) / 1e6);
const svar = (data) => data.choices?.[0]?.message?.content ?? "{}";

async function lag(jobb) {
  const t = lesJson(jobb.sti);
  const kort = t.flashcards ?? [];
  const body = {
    model: MODELL,
    messages: [
      { role: "system", content: system(jobb) },
      { role: "user", content: `### ${t.name}\n\n${kort.map((c) => `${c.term}: ${c.def}`).join("\n")}` },
    ],
  };
  if (ER_OPENAI) Object.assign(body, { response_format: FORMAT, store: false, reasoning_effort: RESONNERING });
  const data = await kall(body);
  let kostnad = pris(data);
  let { begreper, forkastet } = rens(JSON.parse(svar(data)).begreper, kort);

  // Én runde til for det som ble forkastet, med grunnen.
  const igjen = forkastet.filter((f) => f.begrep);
  if (igjen.length) {
    const data2 = await kall({
      ...body,
      messages: [
        ...body.messages,
        { role: "assistant", content: svar(data) },
        {
          role: "user",
          content: `Disse forklaringene ble forkastet:\n${igjen
            .map((f) => `- ${f.begrep}: «${f.kort}» (${f.grunn})`)
            .join("\n")}\n\nSkriv nye forklaringer bare for disse begrepene. Høyst seks ord, ingen ord fra begrepet (heller ikke en del av et sammensatt ord), og ulik forklaringene til de andre begrepene. Hopp over et begrep hvis det ikke går.`,
        },
      ],
    });
    kostnad += pris(data2);
    const andre = rens(JSON.parse(svar(data2)).begreper, kort, begreper);
    const fikset = new Set(andre.begreper.map((b) => b.begrep));
    begreper = andre.begreper;
    forkastet = [...forkastet.filter((f) => !f.begrep || !fikset.has(f.begrep)), ...andre.forkastet];
  }

  // Samme rekkefølge som flashcardene.
  const rekkefolge = new Map(kort.map((c, i) => [c.term, i]));
  begreper.sort((a, b) => rekkefolge.get(a.begrep) - rekkefolge.get(b.begrep));
  skrivJson(jobb.sti, medBegreper(lesJson(jobb.sti), begreper));
  console.log(`✓ ${jobb.navn}: ${begreper.length} av ${kort.length} begreper`);
  for (const b of begreper) console.log(`    ${b.begrep} = ${b.kort}`);
  for (const f of forkastet) console.log(`    ✗ ${f.begrep ?? f.kort}${f.begrep ? ` = ${f.kort}` : ""} (${f.grunn})`);
  return kostnad;
}

let kostnad = 0;
const ko = [...jobber];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (ko.length) {
      const jobb = ko.shift();
      try {
        kostnad += await lag(jobb);
      } catch (e) {
        console.log(`✗ ${jobb.navn}: ${e.message}`);
        if (e.message.includes("kreditt")) ko.length = 0;
      }
    }
  })
);
console.log(`\nFerdig · ${(kostnad * 100).toFixed(2)} cent`);
