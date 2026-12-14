-- Reparer æ, ø og å i prod (14.12.2026). To migrasjoner ble limt inn med feil
-- tegnkoding (UTF-8 lest som Windows-1252): 20261214120000_escape_room og
-- 20261210140000_genererte_miniprover. Logikken er lik filene; bare tekst er
-- skadet. gi_poeng og svar_dor erstattes av 20261214180000_escape_svar.
-- Trygt å kjøre flere ganger. Kopier fila med:
--   Get-Content -Raw -Encoding UTF8 <fil> | Set-Clipboard
begin;

insert into public.escape_plasser (kart, rom, plass, navn, hvor, gjenstand) values
  ('grav', 1, 1, 'den forseglede døra', 'ved den forseglede døra', 'en tilmurt døråpning med segl stemplet i leira'),
  ('grav', 1, 2, 'løvesenga', 'på løvesenga', 'en forgylt seremoniseng formet som to løver med lange haler'),
  ('grav', 1, 3, 'gulltronen', 'på gulltronen', 'en trone dekket av gull, med kongeparet avbildet på ryggen'),
  ('grav', 1, 4, 'stridsvogna', 'i stridsvogna', 'en forgylt stridsvogn tatt fra hverandre, med hjulene lent mot veggen'),
  ('grav', 1, 5, 'vokterstatuene', 'mellom vokterstatuene', 'to svarte statuer i full størrelse med gullskjørt som vokter døra innover'),
  ('grav', 2, 1, 'vinkrukkene', 'blant vinkrukkene', 'høye leirkrukker med vin, merket med årgang og vingård'),
  ('grav', 2, 2, 'brødkurvene', 'i brødkurvene', 'flettede kurver fulle av brød, dadler og frø'),
  ('grav', 2, 3, 'buene', 'ved buene', 'jaktbuer, piler og kastepinner stablet i en kiste'),
  ('grav', 2, 4, 'brettspillet', 'på brettspillet', 'et brettspill av ibenholt og elfenben med små spillebrikker'),
  ('grav', 2, 5, 'alabastlampa', 'i alabastlampa', 'en lampe av gjennomskinnelig alabast formet som en lotusblomst'),
  ('grav', 3, 1, 'den gylne helligdommen', 'i den gylne helligdommen', 'et enormt skap av forgylt tre som fyller nesten hele rommet'),
  ('grav', 3, 2, 'veggmaleriet', 'på veggmaleriet', 'malte vegger med guder og kongen mot en gul bakgrunn'),
  ('grav', 3, 3, 'sarkofagen', 'i sarkofagen', 'en tung steinkiste av gul kvartsitt med en gudinne på hvert hjørne'),
  ('grav', 3, 4, 'gullmasken', 'under gullmasken', 'en maske av gull med blå striper av lapis lazuli'),
  ('grav', 3, 5, 'årene', 'ved årene', 'magiske årer lagt på gulvet langs veggen, til båtreisen etter døden'),
  ('grav', 4, 1, 'Anubis', 'hos Anubis', 'en svart sjakal som ligger på en forgylt kiste, med et linsjal over ryggen'),
  ('grav', 4, 2, 'kanopeskrinet', 'i kanopeskrinet', 'et forgylt skrin med fire gudinner som vokter krukkene til de indre organene'),
  ('grav', 4, 3, 'modellbåtene', 'i modellbåtene', 'små båter av tre med seil og årer, laget til reisen etter døden'),
  ('grav', 4, 4, 'smykkeskrinet', 'i smykkeskrinet', 'et skrin fullt av halskjeder, ringer og en skarabé av blå stein'),
  ('grav', 4, 5, 'tjenerfigurene', 'blant tjenerfigurene', 'hundrevis av små tjenerfigurer i trekister, som skulle arbeide for kongen')
on conflict (kart, rom, plass) do update
  set navn = excluded.navn, hvor = excluded.hvor, gjenstand = excluded.gjenstand;

create or replace function public.start_escape(p_tema_id text, p_kart text, p_med_tid boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_palass public.palass;
  v_ny boolean := false;
  v_tilfeldig text;
  v_formler jsonb;
  v_kort jsonb;
  v_alle jsonb;
  v_n int;
  v_b int;
  v_e int;
  v_plassering jsonb;
  v_runde uuid;
begin
  if v_bruker is null then
    raise exception 'Ikke innlogget';
  end if;
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  if not exists (select 1 from public.escape_plasser e where e.kart = p_kart) then
    raise exception 'Ukjent kart';
  end if;
  if not exists (
    select 1 from public.temaer t where t.id = p_tema_id and t.publisert and t.slug <> 'repetisjon'
  ) then
    raise exception 'Ukjent tema';
  end if;
  if (select count(*) from public.escape_runder r where r.bruker_id = v_bruker and r.startet > now() - interval '1 hour') >= 30 then
    raise exception 'For mange runder på kort tid';
  end if;

  select * into v_palass from public.palass p
  where p.bruker_id = v_bruker and p.tema_id = p_tema_id and p.kart = p_kart;

  if not found then
    v_tilfeldig := v_bruker::text || '|' || p_tema_id || '|' || p_kart || '|';

    -- Formler med navn (spørsmålet er navnet, betydningen er uttrykket). Navn
    -- som også er et begrep på et kort, hoppes over, så svarene ikke blir like.
    with formler as (
      select distinct on (lower(btrim(f ->> 'navn')))
        'f:' || md5(lower(regexp_replace((f ->> 'venstre') || '=' || (f ->> 'hoyre'), '\s', '', 'g'))) as nokkel,
        btrim(f ->> 'navn') as begrep,
        btrim(f ->> 'venstre') || ' = ' || btrim(f ->> 'hoyre') as betydning
      from public.tema_innhold i
      cross join lateral jsonb_array_elements(i.formler) f
      where i.tema_id = p_tema_id
        and coalesce(btrim(f ->> 'navn'), '') <> ''
        and coalesce(btrim(f ->> 'venstre'), '') <> ''
        and coalesce(btrim(f ->> 'hoyre'), '') <> ''
        and lower(btrim(f ->> 'navn')) not in (
          select lower(btrim(k.begrep)) from public.flashcards k where k.tema_id = p_tema_id
        )
      order by lower(btrim(f ->> 'navn'))
    )
    select coalesce(jsonb_agg(jsonb_build_object('type', 'formel', 'nokkel', v.nokkel, 'begrep', v.begrep, 'betydning', v.betydning)), '[]'::jsonb)
    into v_formler
    from (select * from formler order by md5(v_tilfeldig || nokkel) limit 4) v;

    with def as (
      select lower(btrim(b ->> 'venstre')) as begrep, btrim(b ->> 'hoyre') as kort
      from public.tema_innhold i
      cross join lateral jsonb_array_elements(i.begreper) b
      where i.tema_id = p_tema_id and coalesce(btrim(b ->> 'hoyre'), '') <> ''
    ), kort as (
      select distinct on (f.minne) f.minne as nokkel, btrim(f.begrep) as begrep, btrim(f.forklaring) as forklaring, f.kjerne
      from public.flashcards f
      where f.tema_id = p_tema_id
      order by f.minne, f.sortering
    )
    select coalesce(jsonb_agg(jsonb_build_object('type', 'kort', 'nokkel', v.nokkel, 'begrep', v.begrep, 'betydning', v.betydning)), '[]'::jsonb)
    into v_kort
    from (
      select k.nokkel, k.begrep,
             coalesce((select d.kort from def d where d.begrep = lower(k.begrep) limit 1), k.forklaring) as betydning
      from kort k
      order by k.kjerne desc, md5(v_tilfeldig || k.nokkel)
      limit 20 - jsonb_array_length(v_formler)
    ) v;

    v_alle := v_formler || v_kort;
    v_n := jsonb_array_length(v_alle);
    if v_n < 8 then
      raise exception 'Temaet har for lite innhold';
    end if;

    -- Like mange steder i hvert rom (13 blir 4 + 3 + 3 + 3), fra første sted.
    v_b := v_n / 4;
    v_e := v_n % 4;
    select jsonb_agg(e.x || jsonb_build_object('rom', r.rom, 'plass', r.plass) order by r.rom, r.plass)
    into v_plassering
    from (
      select x, (row_number() over (order by md5(v_tilfeldig || '#' || (x ->> 'nokkel'))) - 1)::int as i
      from jsonb_array_elements(v_alle) x
    ) e
    cross join lateral (
      select
        case when e.i < v_e * (v_b + 1) then e.i / (v_b + 1) + 1
             else v_e + (e.i - v_e * (v_b + 1)) / v_b + 1 end as rom,
        case when e.i < v_e * (v_b + 1) then e.i % (v_b + 1) + 1
             else (e.i - v_e * (v_b + 1)) % v_b + 1 end as plass
    ) r;

    insert into public.palass (bruker_id, tema_id, kart, plassering)
    values (v_bruker, p_tema_id, p_kart, v_plassering)
    on conflict (bruker_id, tema_id, kart) do nothing
    returning * into v_palass;
    if found then
      v_ny := true;
    else
      -- To faner startet samtidig: bruk palasset den andre rakk å lage.
      select * into v_palass from public.palass p
      where p.bruker_id = v_bruker and p.tema_id = p_tema_id and p.kart = p_kart;
    end if;
  end if;

  if coalesce(p_med_tid, false) and v_palass.fullfort is null then
    raise exception 'Kom deg ut én gang før du løper på tid';
  end if;

  insert into public.escape_runder (bruker_id, palass_id, tema_id, kart, med_tid)
  values (v_bruker, v_palass.id, p_tema_id, p_kart, coalesce(p_med_tid, false))
  returning id into v_runde;

  return jsonb_build_object(
    'runde', v_runde,
    'palass', v_palass.id,
    'ny', v_ny,
    'fullfort', v_palass.fullfort is not null,
    'plassering', v_palass.plassering,
    'scener', coalesce((
      select jsonb_object_agg(s.rom || '-' || s.plass, jsonb_build_object('tekst', s.tekst, 'kilde', s.kilde))
      from public.palass_scener s where s.palass_id = v_palass.id
    ), '{}'::jsonb),
    'beste_tid', (select min(r.tid_ms) from public.escape_runder r where r.palass_id = v_palass.id and r.teller)
  );
end;
$$;

create or replace function public.ny_miniprove_start(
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

commit;
