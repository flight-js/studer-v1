-- Ny miniprøve hver gang: KI lager nye skriveoppgaver til eleven for temaet og
-- nivået (serverfunksjonen «ny-miniprove»). Oppgavebanken (skriveoppgaver) er
-- eksempler for KI-en og reserve når grensen er nådd eller KI-en feiler.
--
-- - Eleven har høyst én aktiv (ikke levert) prøve per tema og nivå. Leverer
--   eleven ikke, får hen den samme prøven neste gang – det lages ingen ny før
--   den er levert.
-- - Når en prøve leveres, lages den neste i bakgrunnen, så den er klar når
--   eleven tar prøven igjen.
-- - Grensene (per elev og for hele appen, per døgn) telles her. Prøver som
--   feilet, teller ikke.
-- - Fasiten kan bare leses med secret-nøkkelen (serverfunksjonene). Eleven
--   leser ingenting herfra direkte.
--
-- Kjør i SQL Editor FØR serverfunksjonene «ny-miniprove» og «vurder» og appen
-- publiseres.

create table public.genererte_miniprover (
  id uuid primary key default gen_random_uuid(),
  bruker_id uuid not null references auth.users (id) on delete cascade,
  tema_id text not null references public.temaer (id) on delete cascade,
  niva text not null check (niva in ('enkel', 'middels', 'vanskelig')),
  -- lager: KI-en jobber. klar: kan tas. feil: noe gikk galt (teller ikke).
  status text not null default 'lager' check (status in ('lager', 'klar', 'feil')),
  -- [{ nokkel: 'g1', tekst, fasit, kriterier: [] }]
  oppgaver jsonb,
  opprettet timestamptz not null default now(),
  levert timestamptz
);

-- Én aktiv prøve per elev, tema og nivå.
create unique index genererte_miniprover_aktiv
  on public.genererte_miniprover (bruker_id, tema_id, niva)
  where levert is null and status <> 'feil';
create index genererte_miniprover_bruker on public.genererte_miniprover (bruker_id, opprettet desc);
create index genererte_miniprover_tid on public.genererte_miniprover (opprettet);

alter table public.genererte_miniprover enable row level security;
revoke all on public.genererte_miniprover from anon, authenticated;

-- Gir elevens aktive prøve for temaet og nivået, eller starter en ny hvis
-- grensene tillater det. Utfall:
--   'finnes' – en aktiv prøve (status lager eller klar)
--   'ok'     – ny prøve startet (status lager), serverfunksjonen lager den nå
--   'dag'    – eleven har fått p_per_dag nye prøver siste døgn
--   'totalt' – hele appen har nådd p_totalt siste døgn
-- En prøve som har stått i «lager» i over 5 minutter (funksjonen døde), regnes
-- som feilet.
create function public.ny_miniprove_start(
  p_bruker uuid,
  p_tema text,
  p_niva text,
  p_per_dag int,
  p_totalt int
)
returns table (utfall text, prove_id uuid, status text, oppgaver jsonb)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_rad public.genererte_miniprover;
begin
  if p_niva not in ('enkel', 'middels', 'vanskelig') then
    raise exception 'Ukjent nivå: %', p_niva;
  end if;
  perform pg_advisory_xact_lock(hashtext('ny_miniprove:' || p_bruker::text));

  update public.genererte_miniprover g
  set status = 'feil'
  where g.bruker_id = p_bruker and g.tema_id = p_tema and g.niva = p_niva
    and g.status = 'lager' and g.opprettet < now() - interval '5 minutes';

  select * into v_rad
  from public.genererte_miniprover g
  where g.bruker_id = p_bruker and g.tema_id = p_tema and g.niva = p_niva
    and g.levert is null and g.status <> 'feil';
  if found then
    return query select 'finnes'::text, v_rad.id, v_rad.status, v_rad.oppgaver;
    return;
  end if;

  if (select count(*) from public.genererte_miniprover g
      where g.bruker_id = p_bruker and g.status <> 'feil'
        and g.opprettet > now() - interval '1 day') >= p_per_dag then
    return query select 'dag'::text, null::uuid, null::text, null::jsonb;
    return;
  end if;
  if (select count(*) from public.genererte_miniprover g
      where g.status <> 'feil' and g.opprettet > now() - interval '1 day') >= p_totalt then
    return query select 'totalt'::text, null::uuid, null::text, null::jsonb;
    return;
  end if;

  insert into public.genererte_miniprover (bruker_id, tema_id, niva)
  values (p_bruker, p_tema, p_niva)
  returning * into v_rad;
  return query select 'ok'::text, v_rad.id, v_rad.status, null::jsonb;
end;
$$;

revoke execute on function public.ny_miniprove_start(uuid, text, text, int, int) from public, anon, authenticated;
grant execute on function public.ny_miniprove_start(uuid, text, text, int, int) to service_role;

-- Opprydding hver natt: jobber som har stått i over 15 minutter, merkes som
-- feilet, feilede prøver slettes etter en uke og alle prøver etter 60 dager
-- (rapporter om en oppgave viser da «finnes ikke lenger»).
select cron.schedule(
  'rydd-genererte-miniprover',
  '50 3 * * *',
  $$
    update public.genererte_miniprover set status = 'feil'
      where status = 'lager' and opprettet < now() - interval '15 minutes';
    delete from public.genererte_miniprover where status = 'feil' and opprettet < now() - interval '7 days';
    delete from public.genererte_miniprover where opprettet < now() - interval '60 days';
  $$
);
