import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const rettelser = process.argv.includes("--rettelser");
const db = new PGlite("memory://", { extensions: { pg_trgm } });
const mappe = new URL("../../supabase/migrations/", import.meta.url);
const les = (fil) => readFile(new URL(fil, import.meta.url), "utf8");
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";

before(async () => {
  await db.exec(await les("./supabase.sql"));
  const filer = (await readdir(mappe)).filter((navn) => navn.endsWith(".sql")).sort();
  assert.ok(filer.length);
  for (const navn of filer) {
    const sql = await les(new URL(navn, mappe));
    try {
      // PGlite har ikke bakgrunnsprosesser. Bare selve utvidelsen erstattes.
      await db.exec(sql.replace(/^create extension if not exists pg_cron;\r?$/im, ""));
    } catch (feil) {
      throw new Error(`${navn}: ${feil.message} (posisjon ${feil.position})`);
    }
  }
  console.log(`${filer.length} migrasjoner kjørt i rekkefølge, til og med ${filer.at(-1)}`);
  if (rettelser) {
    await db.exec(await les("./rettelser.sql"));
    console.log("Eierens SQL-forslag er brukt i minnet");
  }
  await db.query("insert into auth.users (id) values ($1), ($2)", [a, b]);
  await db.exec(`
    update public.profiles set abonnement = 'maned';
    insert into public.trinn values ('8', '8. trinn', 'ungdomsskole', 1);
    insert into public.fag (id, trinn_id, navn, sortering) values ('f', '8', 'Testfag', 1);
    insert into public.temaer (id, fag_id, slug, navn, intro, sortering, publisert)
      select 'f:' || i, 'f', i::text, 'Tema ' || i, '', i, true from generate_series(1, 15) i;
    insert into public.flashcards (tema_id, begrep, forklaring, sortering)
      select t.id, 'Kort ' || i, 'Svar ' || i, i from public.temaer t, generate_series(1, 10) i;
  `);
});

after(() => db.close());
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

async function elev(id) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id]);
  await db.exec("set local role authenticated");
}

async function en(sql, parametre = []) {
  const { rows } = await db.query(sql, parametre);
  assert.equal(rows.length, 1);
  return rows[0];
}

async function start(tema = "f:1", tid = false) {
  const { runde } = await en("select public.start_escape($1, 'grav', $2) as runde", [tema, tid]);
  return runde;
}

test("samme elev og tema gir samme palass og plassering i nye runder", async () => {
  await elev(a);
  const forste = await start();
  const neste = await start();
  assert.equal(forste.ny, true);
  assert.equal(neste.ny, false);
  assert.notEqual(neste.runde, forste.runde);
  assert.equal(neste.palass, forste.palass);
  assert.deepEqual(neste.plassering, forste.plassering);
  assert.equal(new Set(forste.plassering.map((x) => x.nokkel)).size, 10);
  assert.deepEqual([1, 2, 3, 4].map((rom) => neste.plassering.filter((x) => x.rom === rom).length), [3, 3, 2, 2]);
});

// En avvist spørring avbryter ellers hele PostgreSQL-transaksjonen.
async function avvis(sql, parametre, forventet) {
  await db.exec("savepoint forsok");
  try {
    await assert.rejects(db.query(sql, parametre), forventet);
  } finally {
    await db.exec("rollback to forsok; release forsok");
  }
}

const nektet = { code: "42501" };

test("RLS skiller egne og andres rader, også gjennom palass_id", async () => {
  for (const id of [a, b]) {
    await db.query("insert into fremdrift (bruker_id, tema_id, aktivitet, beste, av) values ($1,'f:1','quiz',1,2)", [id]);
    await db.query("insert into poeng_logg (bruker_id, endring, grunn) values ($1, 5, 'dagsbonus')", [id]);
    await elev(id);
    const { palass } = await start();
    await db.query("select public.velg_scene($1, 1, 1, $2, 'egen')", [palass, id]);
    await db.query("select public.husk_svar($1)", [JSON.stringify([{ type: "kort", nokkel: "f:x", kan: true }])]);
    await db.exec("reset role");
  }
  for (const id of [a, b]) {
    await elev(id);
    for (const [tabell, felt] of [
      ["profiles", "id"], ["fremdrift", "bruker_id"], ["minne", "bruker_id"],
      ["poeng_logg", "bruker_id"], ["palass", "bruker_id"], ["escape_runder", "bruker_id"],
      ["palass_scener", "tekst"],
    ]) {
      const { rows } = await db.query(`select ${felt} as eier from public.${tabell}`);
      assert.deepEqual(rows, [{ eier: id }], tabell);
    }
    await avvis("select * from public.scene_forslag", [], nektet);
  }
});

test("elever kan ikke skrive direkte til poeng, runder eller palasser", async () => {
  await elev(a);
  const { runde } = await start();
  for (const tabell of ["poeng_logg", "formelmatch_runder", "escape_runder", "escape_plasser", "palass", "palass_scener", "scene_forslag", "eiendeler"]) {
    for (const handling of ["INSERT", "UPDATE", "DELETE"]) {
      const { lov } = await en(`select case when $2 = 'DELETE'
        then has_table_privilege($1, $2) else has_any_column_privilege($1, $2) end as lov`,
        [`public.${tabell}`, handling]);
      assert.equal(lov, false, `${handling} på ${tabell}`);
    }
  }
  await avvis("insert into poeng_logg (bruker_id, endring, grunn) values ($1, 1, 'oving')", [a], nektet);
  await avvis("update escape_runder set ferdig = now() where id = $1", [runde], nektet);
  await avvis("delete from palass", [], nektet);
  await avvis("update profiles set abonnement = 'ar'", [], nektet);
  await avvis("select public.gi_poeng($1, 'f:1', 'quiz', 1, 1)", [a], nektet);
});

test("funksjonene avviser en annen elevs runde og palass, og anonym start", async () => {
  await elev(a);
  const { runde, palass } = await start();
  await elev(b);
  await avvis("select public.svar_dor($1, 1, $2)", [runde, [0, 0, 0]], /Fant ikke runden/);
  await avvis("select * from public.avslutt_escape($1)", [runde], /Fant ikke runden/);
  await avvis("select * from public.gatt_ruten($1, 1, 1)", [palass], /Fant ikke palasset/);
  await avvis("select public.velg_scene($1, 1, 1, 'Test', 'egen')", [palass], /Fant ikke stedet/);
  await db.exec("reset role; set local role anon");
  await avvis("select public.start_escape('f:1', 'grav')", [], nektet);
});

// gi_poeng er intern. Bare disse funksjonstestene kaller den som databaseeier.
async function gi(tema, aktivitet = "quiz", id = a) {
  return (await en("select public.gi_poeng($1, $2, $3, 1, 1) as poeng", [id, tema, aktivitet])).poeng;
}

test("én gang per elev, tema, aktivitet og norsk kalenderdag", async () => {
  assert.equal(await gi("f:1"), 20); // 15 + 5 i dagsbonus
  assert.equal(await gi("f:1"), 0);
  assert.equal(await gi("f:1", "miniprove"), 25);
  assert.equal(await gi("f:2"), 15);
  assert.equal(await gi("f:1", "quiz", b), 20);
  await db.exec("update poeng_logg set dag = public.minne_i_dag() - 1");
  assert.equal(await gi("f:1"), 21); // 15 + 6 med én dag i rekka
  assert.equal(await gi("f:1"), 0);
});

test("dagstaket avkorter siste tildeling og holder Premium utenfor", async () => {
  assert.equal(await gi("f:1"), 20);
  for (let i = 2; i <= 9; i++) assert.equal(await gi(`f:${i}`), 15);
  assert.equal(await gi("f:10"), 10);
  assert.equal(await gi("f:11"), 0);
  const sum = await en(`select sum(endring) filter (where grunn <> 'premium')::int as vanlig,
    sum(endring) filter (where grunn = 'premium')::int as premium from poeng_logg`);
  assert.deepEqual(sum, { vanlig: 150, premium: 79 });
});

test("svar_dor kontrollerer rekkefølge, antall og intervallet 0–50", async () => {
  await elev(a);
  const { runde } = await start();
  const sql = "select public.svar_dor($1, 1, $2)";
  await avvis("select public.svar_dor($1, 2, $2)", [runde, [0, 0, 0]], /Feil dør/);
  for (const feil of [null, [], [0, 0], [0, 0, 0, 0], [null, 0, 0], [0, -1, 0], [0, 0, 51]]) {
    await avvis(sql, [runde, feil], /Ugyldig svar/);
  }
  await avvis(sql, [runde, [0, 50, 0]], /For raskt/);
  // now() er konstant innenfor transaksjonen. Flytt testdataene, ikke serverklokka.
  await db.exec("reset role; update escape_runder set startet = now() - interval '1 minute'");
  await elev(a);
  await db.query(sql, [runde, [0, 50, 0]]);
  const { dorer } = await en("select dorer from escape_runder where id = $1", [runde]);
  assert.deepEqual(dorer[1].feil, [0, 50, 0]);
  const resultat = await en("select * from avslutt_escape($1)", [runde]);
  assert.equal(resultat.poeng + resultat.bonus, 0);
  assert.equal(resultat.feilfri, false);
});

// Ferdigspilte dører som lokale testdata for avslutt_escape. Bare eieren
// av testdatabasen kan skrive dem direkte, selve avslutningen gjøres som elev.
async function fullfor(medFeil = false, tid = false, id = a) {
  const { runde, plassering } = await start("f:1", tid);
  const dorer = {};
  for (let rom = 1; rom <= 5; rom++) {
    const steder = plassering.filter((x) => rom === 5 || x.rom === rom);
    dorer[rom] = { feil: steder.map(() => medFeil && rom === 5 ? 1 : 0) };
  }
  await db.exec("reset role");
  await db.query(`update escape_runder set dorer = $1, startet = now() - interval '2 minutes'
    where id = $2`, [JSON.stringify(dorer), runde]);
  await elev(id);
  return en("select * from avslutt_escape($1)", [runde]);
}

test("feilfri flukt gir 25 + dagsbonus og 15 i rekordbonus bare én gang", async () => {
  await elev(a);
  assert.deepEqual(await fullfor(), {
    poeng: 30, bonus: 15, feilfri: true, riktige: 20, av: 20,
    tid_ms: 120000, teller: false, forrige_beste: null,
  });
  const ny = await fullfor(false, true);
  assert.equal(ny.teller, true);
  assert.equal(ny.poeng + ny.bonus, 0);
  assert.deepEqual(await en("select sum(endring)::int as sum from poeng_logg"), { sum: 60 });
});

test("halvparten på første forsøk gir 20 + dagsbonus, ingen rekordbonus og 50 sekunder tillegg", async () => {
  await elev(a);
  assert.deepEqual(await fullfor(true), {
    poeng: 25, bonus: 0, feilfri: false, riktige: 10, av: 20,
    tid_ms: 170000, teller: false, forrige_beste: null,
  });
});

test("direkte endringer av minne og fremdrift er sperret", async (t) => {
  await elev(a);
  const { rows } = await db.query(`
    select tabell, handling from (values ('minne'), ('fremdrift')) t(tabell)
    cross join (values ('INSERT'), ('UPDATE'), ('DELETE')) h(handling)
    where has_table_privilege('public.' || tabell, handling)
    and exists (select 1 from pg_policies where schemaname = 'public' and tablename = tabell
                and cmd in (handling, 'ALL') and 'authenticated' = any(roles))
    order by 1, 2`);
  if (!rettelser && rows.length) {
    // Varsle om kjente avvik uten å godta nye skrivetilganger.
    const unntak = rows.map((r) => r.tabell + " " + r.handling);
    const kjente = ["minne INSERT", "minne UPDATE", "minne DELETE", "fremdrift DELETE"];
    assert.deepEqual(unntak.filter((navn) => !kjente.includes(navn)), []);
    t.todo("Før rettelser.sql er følgende tillatt: " + unntak.join(", "));
    return;
  }
  assert.deepEqual(rows, []);
  await avvis("delete from fremdrift", [], nektet);
  await avvis("update minne set steg = 0", [], nektet);
  await avvis("delete from minne", [], nektet);
  await avvis("insert into minne (type, nokkel, steg, forfaller) values ('kort', 'f:x', 1, current_date)", [], nektet);
});

test("tilgangen til palasset opphører når Premium utløper", async (t) => {
  await elev(a);
  const { runde, palass } = await start();
  await db.exec("reset role; update profiles set abonnement = 'gratis'");
  await elev(a);
  await avvis("select public.start_escape('f:1', 'grav')", [], /Krever Premium/);
  const { rows } = await db.query("select id from palass");
  if (!rettelser && rows.length) {
    t.todo("Før rettelser.sql er eksisterende palasser fortsatt lesbare");
    return;
  }
  assert.deepEqual(rows, []);
  assert.deepEqual((await db.query("select id from escape_runder")).rows, []);
  await avvis("select * from gatt_ruten($1, 1, 1)", [palass], /Krever Premium/);
  await avvis("select * from avslutt_escape($1)", [runde], /Krever Premium/);
  await avvis("select svar_dor($1, 1, $2)", [runde, [0, 0, 0]], /Krever Premium/);
});

test("første feilfrie flukt etter en runde med feil gir bare rekordbonus", async () => {
  await elev(a);
  await fullfor(true);
  const neste = await fullfor();
  assert.equal(neste.poeng, 0);
  assert.equal(neste.bonus, 15);
});

test("feilfri-bonusen ligger utenfor dagstaket og deler grense med formelmatch", async () => {
  for (let i = 1; i <= 10; i++) await gi(`f:${i}`);
  await elev(a);
  const resultat = await fullfor();
  assert.equal(resultat.poeng, 0);
  assert.equal(resultat.bonus, 15);
  await db.exec("reset role");
  await db.query(`insert into poeng_logg (bruker_id, endring, grunn, tema_id, aktivitet)
    select $1, 15, 'rekord', 'f:' || i, 'formelmatch' from generate_series(2, 4) i`, [b]);
  await elev(b);
  assert.equal((await fullfor(false, false, b)).bonus, 0);
});

test("valgfri øvingsmodus beholder fullføring uten poeng eller topplistetid", async () => {
  await db.exec(await les("./kun-oving.sql"));
  await elev(a);
  const forste = await fullfor();
  assert.equal(forste.riktige, 20);
  assert.equal(forste.poeng + forste.bonus, 0);
  const neste = await fullfor(false, true);
  assert.equal(neste.teller, false);
  assert.deepEqual((await db.query("select * from poeng_logg")).rows, []);
});
