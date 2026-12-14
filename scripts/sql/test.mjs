import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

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
