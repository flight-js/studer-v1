-- Øv med egne notater: eleven tar bilde av notatene, et bokutdrag eller tavla,
-- eller laster opp et dokument, og Studer lager et eget tema av det med
-- flashcards, sammendrag, tankekart, quiz, miniprøve og formler (når det er
-- formler i notatene). Serverfunksjonen «notater» leser og lager innholdet.
--
-- - Egne temaer er private: bare eieren kan lese, gi nytt navn og slette dem.
--   Innholdet skrives bare av serverfunksjonen (secret-nøkkelen).
-- - Bildene og filene lagres ikke – bare teksten som ble lest av dem (for
--   KI-hjelpen og rettingen) og øvingene.
-- - Egne temaer gir ingen konkurransepoeng og er ikke med på rangeringene, så
--   ingen kan lage lette temaer for å få poeng. Fremdriften lagres i raden.
-- - Grensene (per dag og per måned) telles i egne_notater_bruk, som ikke
--   tømmes når eleven sletter et tema.

create table public.egne_temaer (
  id uuid primary key default gen_random_uuid(),
  bruker_id uuid not null references auth.users (id) on delete cascade,
  -- lager: serverfunksjonen jobber. klar: kan øves på. feil: noe gikk galt
  -- (feil har en kort forklaring eleven kan se).
  status text not null default 'lager' check (status in ('lager', 'klar', 'feil')),
  feil text check (char_length(feil) <= 300),
  navn text not null default 'Mine notater' check (char_length(navn) between 1 and 120),
  fag text check (char_length(fag) <= 80),
  intro text not null default '' check (char_length(intro) <= 400),
  -- { sammendrag, tankekart, formler, flashcards: [{ begrep, forklaring }],
  --   sporsmal: [{ nokkel, type, tekst, alternativer, riktig, forklaring, i_quiz, i_miniprove }],
  --   skriv: [{ nokkel, tekst, fasit, kriterier }], minutter }
  innhold jsonb,
  -- Teksten som ble lest av notatene (bruker KI-hjelpen og rettingen).
  tekst text check (char_length(tekst) <= 60000),
  -- Hva eleven lastet opp, uten innholdet: { bilder, filer: [type], tegn }.
  kilde jsonb not null default '{}',
  -- { flashcards|quiz|miniprove: { beste, av, sistOvd } }
  fremdrift jsonb not null default '{}',
  opprettet timestamptz not null default now(),
  endret timestamptz not null default now()
);

create index egne_temaer_bruker on public.egne_temaer (bruker_id, opprettet desc);
create index egne_temaer_lager on public.egne_temaer (opprettet) where status = 'lager';

alter table public.egne_temaer enable row level security;
revoke all on public.egne_temaer from anon, authenticated;
grant select, delete on public.egne_temaer to authenticated;
grant update (navn) on public.egne_temaer to authenticated;

create policy "Elever leser egne temaer" on public.egne_temaer
  for select to authenticated using ((select auth.uid()) = bruker_id);
create policy "Elever gir egne temaer nytt navn" on public.egne_temaer
  for update to authenticated
  using ((select auth.uid()) = bruker_id)
  with check ((select auth.uid()) = bruker_id);
create policy "Elever sletter egne temaer" on public.egne_temaer
  for delete to authenticated using ((select auth.uid()) = bruker_id);

-- Hver gang notater sendes til KI-en (for grensene). Overlever sletting av temaet.
create table public.egne_notater_bruk (
  id bigint generated always as identity primary key,
  bruker_id uuid not null references auth.users (id) on delete cascade,
  tidspunkt timestamptz not null default now()
);

create index egne_notater_bruk_bruker on public.egne_notater_bruk (bruker_id, tidspunkt);
create index egne_notater_bruk_tid on public.egne_notater_bruk (tidspunkt);

alter table public.egne_notater_bruk enable row level security;
revoke all on public.egne_notater_bruk from anon, authenticated;

-- Starter en ny jobb for serverfunksjonen: sjekker grensene, teller bruken og
-- lager raden. Én jobb om gangen per elev (en som har stått i over 5 minutter,
-- regnes som død). Gir utfallet ('ok', 'pagar', 'dag', 'maned', 'totalt',
-- 'fullt'), id-en til temaet og til bruksraden (så bruken kan gis tilbake hvis
-- KI-en feiler).
create function public.egne_notater_start(
  p_bruker uuid,
  p_navn text,
  p_fag text,
  p_kilde jsonb,
  p_per_dag int,
  p_per_maned int,
  p_totalt int,
  p_maks_temaer int
)
returns table (utfall text, tema_id uuid, bruk_id bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tema uuid;
  v_bruk bigint;
begin
  perform pg_advisory_xact_lock(hashtext('egne_notater:' || p_bruker::text));
  if exists (
    select 1 from public.egne_temaer
    where bruker_id = p_bruker and status = 'lager' and opprettet > now() - interval '5 minutes'
  ) then
    return query select 'pagar'::text, null::uuid, null::bigint;
    return;
  end if;
  if (select count(*) from public.egne_notater_bruk
      where bruker_id = p_bruker and tidspunkt > now() - interval '1 day') >= p_per_dag then
    return query select 'dag'::text, null::uuid, null::bigint;
    return;
  end if;
  if (select count(*) from public.egne_notater_bruk
      where bruker_id = p_bruker and tidspunkt > now() - interval '30 days') >= p_per_maned then
    return query select 'maned'::text, null::uuid, null::bigint;
    return;
  end if;
  if (select count(*) from public.egne_notater_bruk where tidspunkt > now() - interval '1 day') >= p_totalt then
    return query select 'totalt'::text, null::uuid, null::bigint;
    return;
  end if;
  if (select count(*) from public.egne_temaer where bruker_id = p_bruker) >= p_maks_temaer then
    return query select 'fullt'::text, null::uuid, null::bigint;
    return;
  end if;

  insert into public.egne_notater_bruk (bruker_id) values (p_bruker) returning id into v_bruk;
  insert into public.egne_temaer (bruker_id, navn, fag, kilde)
  values (
    p_bruker,
    coalesce(nullif(left(btrim(coalesce(p_navn, '')), 120), ''), 'Mine notater'),
    nullif(left(btrim(coalesce(p_fag, '')), 80), ''),
    coalesce(p_kilde, '{}'::jsonb)
  )
  returning id into v_tema;
  return query select 'ok'::text, v_tema, v_bruk;
end;
$$;

revoke execute on function public.egne_notater_start(uuid, text, text, jsonb, int, int, int, int) from public, anon, authenticated;

-- Lagrer resultatet av en øving i et eget tema (som lagre_resultat, men uten
-- poeng og merker). Samme regel for beste: nytt antall oppgaver gir ny start.
create function public.lagre_eget_resultat(p_id uuid, p_aktivitet text, p_resultat numeric, p_av int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_forrige jsonb;
  v_beste numeric;
begin
  if v_bruker is null then
    raise exception 'Ikke innlogget';
  end if;
  if p_aktivitet not in ('flashcards', 'quiz', 'miniprove') then
    raise exception 'Ukjent aktivitet: %', p_aktivitet;
  end if;
  if p_av is null or p_av < 1 or p_av > 500 or p_resultat is null or p_resultat < 0 or p_resultat > p_av then
    raise exception 'Ugyldig resultat';
  end if;

  select fremdrift -> p_aktivitet into v_forrige
  from public.egne_temaer
  where id = p_id and bruker_id = v_bruker and status = 'klar'
  for update;
  if not found then
    raise exception 'Ukjent tema';
  end if;

  v_beste := case
    when v_forrige is null or (v_forrige ->> 'av')::int <> p_av then p_resultat
    else greatest((v_forrige ->> 'beste')::numeric, p_resultat)
  end;

  update public.egne_temaer
  set fremdrift = fremdrift || jsonb_build_object(
        p_aktivitet,
        jsonb_build_object('beste', v_beste, 'av', p_av, 'sistOvd', now())
      )
  where id = p_id;
end;
$$;

revoke execute on function public.lagre_eget_resultat(uuid, text, numeric, int) from public, anon;
grant execute on function public.lagre_eget_resultat(uuid, text, numeric, int) to authenticated;

-- Opprydding hver time: jobber som har stått i over 15 minutter (funksjonen
-- døde), merkes som feilet, mislykkede temaer slettes etter en uke, og
-- bruksloggen trengs ikke etter 60 dager.
select cron.schedule(
  'rydd-egne-notater',
  '40 * * * *',
  $$
    update public.egne_temaer set status = 'feil', feil = 'Det tok for lang tid. Prøv igjen.'
      where status = 'lager' and opprettet < now() - interval '15 minutes';
    delete from public.egne_temaer where status = 'feil' and opprettet < now() - interval '7 days';
    delete from public.egne_notater_bruk where tidspunkt < now() - interval '60 days';
  $$
);
