-- Forslag til eieren, basert på 20261214120000_escape_room.sql.
-- Kjør hele filen i én transaksjon etter gjennomgang. Sammenlign funksjonene
-- på nytt hvis de er endret etter den migrasjonen. Ingen endring av historiske data.
begin;

-- husk_svar bruker alltid auth.uid() og har tom search_path. La bare denne
-- funksjonen skrive minne, og behold fremdrift gjennom lagre_resultat.
revoke all on public.minne, public.fremdrift from anon, authenticated;
grant select on public.minne, public.fremdrift to authenticated;
alter function public.husk_svar(jsonb) security definer;
revoke execute on function public.husk_svar(jsonb) from public, anon;
grant execute on function public.husk_svar(jsonb) to authenticated;

-- Restriktive regler kommer i tillegg til de eksisterende eierkontrollene.
drop policy if exists "Krever Premium" on public.palass;
create policy "Krever Premium" on public.palass as restrictive
  for select to authenticated using ((select public.har_tilgang()));
drop policy if exists "Krever Premium" on public.palass_scener;
create policy "Krever Premium" on public.palass_scener as restrictive
  for select to authenticated using ((select public.har_tilgang()));
drop policy if exists "Krever Premium" on public.escape_runder;
create policy "Krever Premium" on public.escape_runder as restrictive
  for select to authenticated using ((select public.har_tilgang()));
drop policy if exists "Krever Premium" on public.escape_plasser;
create policy "Krever Premium" on public.escape_plasser as restrictive
  for select to authenticated using ((select public.har_tilgang()));

-- SECURITY DEFINER går utenom RLS. Kontroller derfor abonnementet på nytt.
create or replace function public.velg_scene(p_palass uuid, p_rom int, p_plass int, p_tekst text, p_kilde text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tekst text := btrim(regexp_replace(coalesce(p_tekst, ''), '\s+', ' ', 'g'));
begin
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  if not exists (
    select 1 from public.palass p
    cross join lateral jsonb_array_elements(p.plassering) x
    where p.id = p_palass and p.bruker_id = auth.uid()
      and (x ->> 'rom')::int = p_rom and (x ->> 'plass')::int = p_plass
  ) then
    raise exception 'Fant ikke stedet';
  end if;
  if char_length(v_tekst) not between 1 and 160 or coalesce(p_kilde, '') not in ('ki', 'egen') then
    raise exception 'Ugyldig scene';
  end if;
  insert into public.palass_scener (palass_id, rom, plass, tekst, kilde)
  values (p_palass, p_rom, p_plass, v_tekst, p_kilde)
  on conflict (palass_id, rom, plass) do update
    set tekst = excluded.tekst, kilde = excluded.kilde, endret = now();
end;
$$;

create or replace function public.svar_dor(p_runde uuid, p_rom int, p_feil int[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_runde public.escape_runder;
  v_plassering jsonb;
  v_antall int;
  v_forrige timestamptz;
begin
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  select * into v_runde from public.escape_runder r
  where r.id = p_runde and r.bruker_id = auth.uid() and r.ferdig is null
  for update;
  if not found then
    raise exception 'Fant ikke runden';
  end if;
  if v_runde.startet < now() - interval '3 hours' then
    raise exception 'Runden er for gammel';
  end if;
  if p_rom is null or p_rom > 5 or p_rom <> (select count(*)::int + 1 from jsonb_object_keys(v_runde.dorer)) then
    raise exception 'Feil dør';
  end if;

  select p.plassering into v_plassering from public.palass p where p.id = v_runde.palass_id;
  v_antall := case
    when p_rom = 5 then jsonb_array_length(v_plassering)
    else (select count(*)::int from jsonb_array_elements(v_plassering) x where (x ->> 'rom')::int = p_rom)
  end;
  if array_ndims(p_feil) is distinct from 1 or cardinality(p_feil) <> v_antall
     or exists (select 1 from unnest(p_feil) f where f is null or f < 0 or f > 50) then
    raise exception 'Ugyldig svar';
  end if;

  v_forrige := coalesce(
    (select max((d.value ->> 'tid')::timestamptz) from jsonb_each(v_runde.dorer) d),
    v_runde.startet
  );
  if now() - v_forrige < make_interval(secs => v_antall * 0.5) then
    raise exception 'For raskt';
  end if;

  update public.escape_runder r
  set dorer = r.dorer || jsonb_build_object(p_rom::text, jsonb_build_object('feil', to_jsonb(p_feil), 'tid', now()))
  where r.id = p_runde;
end;
$$;

create or replace function public.avslutt_escape(p_runde uuid, p_skriv numeric default null)
returns table (poeng int, bonus int, feilfri boolean, riktige int, av int, tid_ms int, teller boolean, forrige_beste int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_runde public.escape_runder;
  v_palass public.palass;
  v_dorer int;
  v_feil int;
  v_riktige int;
  v_av int;
  v_skriv numeric := case when p_skriv is null then null else least(greatest(p_skriv, 0), 1) end;
  v_ute boolean;
  v_feilfri boolean;
  v_tid int;
  v_teller boolean;
  v_forrige int;
  v_poeng int := 0;
  v_bonus int := 0;
  v_rader int;
begin
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  select * into v_runde from public.escape_runder r
  where r.id = p_runde and r.bruker_id = v_bruker and r.ferdig is null
  for update;
  if not found then
    raise exception 'Fant ikke runden';
  end if;
  select * into v_palass from public.palass p where p.id = v_runde.palass_id for update;

  select count(distinct d.key)::int,
         coalesce(sum(f.verdi), 0)::int,
         (count(*) filter (where f.verdi = 0))::int,
         count(f.verdi)::int
  into v_dorer, v_feil, v_riktige, v_av
  from jsonb_each(v_runde.dorer) d
  cross join lateral (select t::int as verdi from jsonb_array_elements_text(d.value -> 'feil') t) f;

  v_ute := v_dorer = 5;
  v_feilfri := v_ute and v_feil = 0;
  v_tid := (extract(epoch from now() - v_runde.startet) * 1000)::int + 5000 * v_feil;
  v_teller := v_runde.med_tid and v_ute;

  select min(r.tid_ms) into v_forrige from public.escape_runder r
  where r.palass_id = v_runde.palass_id and r.teller;

  if v_ute then
    v_poeng := public.gi_poeng(
      v_bruker, v_runde.tema_id, 'escape',
      v_riktige + coalesce(v_skriv, 0),
      v_av + case when v_skriv is null then 0 else 1 end
    );

    if v_feilfri then
      perform pg_advisory_xact_lock(hashtextextended(v_bruker::text, 0));
      if (
        select count(*) from public.poeng_logg l
        where l.bruker_id = v_bruker and l.dag = public.minne_i_dag() and l.grunn = 'rekord'
      ) < 3 then
        insert into public.poeng_logg (bruker_id, endring, grunn, tema_id, aktivitet)
        values (v_bruker, 15, 'rekord', v_runde.tema_id, 'escape')
        on conflict (bruker_id, tema_id, dag) where grunn = 'rekord' do nothing;
        get diagnostics v_rader = row_count;
        if v_rader > 0 then
          v_bonus := 15;
        end if;
      end if;
    end if;

    if v_palass.fullfort is null then
      update public.palass p
      set fullfort = now(), steg = 0, forfaller = public.minne_i_dag() + 1
      where p.id = v_palass.id;
    end if;
  end if;

  update public.escape_runder r
  set ferdig = now(), kom_ut = v_ute, feil = v_feil, tid_ms = v_tid, teller = v_teller, poeng = v_poeng + v_bonus
  where r.id = p_runde;

  return query select v_poeng, v_bonus, v_feilfri, v_riktige, v_av, v_tid, v_teller, v_forrige;
end;
$$;

create or replace function public.gatt_ruten(p_palass uuid, p_husket int, p_av int)
returns table (nytt_steg int, neste date)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_palass public.palass;
  v_dag date := public.minne_i_dag();
  v_steg int;
  v_neste date;
begin
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  select * into v_palass from public.palass p
  where p.id = p_palass and p.bruker_id = auth.uid()
  for update;
  if not found then
    raise exception 'Fant ikke palasset';
  end if;
  if p_av is null or p_av < 1 or p_av > 50 or p_husket is null or p_husket < 0 or p_husket > p_av then
    raise exception 'Ugyldig resultat';
  end if;

  v_steg := v_palass.steg;
  v_neste := v_palass.forfaller;
  if v_palass.forfaller is not null and v_palass.forfaller <= v_dag then
    if p_husket::numeric / p_av >= 0.7 then
      v_steg := least(v_palass.steg + 1, 3);
      v_neste := case v_steg when 1 then v_dag + 6 when 2 then v_dag + 23 else null end;
    else
      v_neste := v_dag + 1;
    end if;
    update public.palass p set steg = v_steg, forfaller = v_neste where p.id = p_palass;
  end if;

  return query select v_steg, v_neste;
end;
$$;

create or replace function public.escape_toppliste(p_tema_id text, p_kart text, p_antall int default 10)
returns table (plass int, navn text, skole text, tid_ms int, er_meg boolean, antall int, merker text[])
language sql
stable
security definer
set search_path = ''
as $$
  with beste as (
    select r.bruker_id, min(r.tid_ms) as tid_ms
    from public.escape_runder r
    where (select public.har_tilgang()) and r.tema_id = p_tema_id and r.kart = p_kart and r.teller
    group by r.bruker_id
  ), synlige as (
    select b.bruker_id, b.tid_ms, s.navn as skole,
           coalesce(public.rangeringsnavn(p.navn, p.skjul_fornavn, p.kallenavn), 'Deg') as navn,
           p.valgte_merker as merker
    from beste b
    join public.profiles p on p.id = b.bruker_id
    left join public.skoler s on s.id = p.skole_id
    where public.rangeringsnavn(p.navn, p.skjul_fornavn, p.kallenavn) is not null or b.bruker_id = auth.uid()
  ), rangert as (
    select rank() over (order by tid_ms)::int as plass, navn, skole, tid_ms,
           bruker_id = auth.uid() as er_meg, (count(*) over ())::int as antall, merker
    from synlige
  )
  select plass, navn, skole, tid_ms, er_meg, antall, merker
  from rangert
  where plass <= least(greatest(p_antall, 1), 50) or er_meg
  order by plass, navn;
$$;

-- Serialiser beregning og bokføring per elev før vi leser dagens sum.
create or replace function public.gi_poeng(p_bruker uuid, p_tema_id text, p_aktivitet text, p_resultat numeric, p_av int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dag date := public.minne_i_dag();
  v_tak constant int := 150;
  v_andel numeric := case when p_av > 0 then least(greatest(p_resultat / p_av, 0), 1) else 0 end;
  v_grunnpoeng int;
  v_bonus int := 0;
  v_tjent int;
  v_poeng int;
  v_rader int;
  v_match boolean := p_aktivitet in ('formelmatch', 'begrepmatch');
begin
  perform pg_advisory_xact_lock(hashtextextended(p_bruker::text, 0));
  -- Bare øvinger der svarene sjekkes, gir poeng. Flashcards gir ikke poeng,
  -- for der svarer eleven selv om hen kan kortet.
  v_grunnpoeng := case p_aktivitet
    when 'quiz' then 10 + round(5 * v_andel)::int
    when 'miniprove' then 15 + round(10 * v_andel)::int
    when 'escape' then 15 + round(10 * v_andel)::int
    when 'formelmatch' then 10
    when 'begrepmatch' then 10
    else 0
  end;
  if v_grunnpoeng = 0 then
    return 0;
  end if;

  if exists (
    select 1 from public.poeng_logg l
    where l.bruker_id = p_bruker and l.tema_id = p_tema_id and l.aktivitet = p_aktivitet
      and l.dag = v_dag and l.grunn in ('oving', 'formelmatch')
  ) then
    return 0;
  end if;

  -- Dagens første øving: 5 poeng + 1 per dag på rad (høyst 15).
  if not exists (select 1 from public.poeng_logg l where l.bruker_id = p_bruker and l.dag = v_dag and l.grunn = 'dagsbonus') then
    v_bonus := least(5 + public.poeng_streak(p_bruker), 15);
  end if;

  select coalesce(sum(l.endring), 0) into v_tjent
  from public.poeng_logg l
  where l.bruker_id = p_bruker and l.dag = v_dag and l.endring > 0 and l.grunn in ('oving', 'dagsbonus', 'formelmatch');

  v_bonus := least(v_bonus, greatest(v_tak - v_tjent, 0));
  v_poeng := least(v_grunnpoeng, greatest(v_tak - v_tjent - v_bonus, 0));

  -- To innsendinger samtidig skal ikke gi poeng to ganger – og ikke gi en feil
  -- som ruller tilbake selve resultatet. Derfor «do nothing» ved konflikt.
  if v_bonus > 0 then
    insert into public.poeng_logg (bruker_id, endring, grunn) values (p_bruker, v_bonus, 'dagsbonus')
    on conflict (bruker_id, dag) where grunn = 'dagsbonus' do nothing;
    get diagnostics v_rader = row_count;
    if v_rader = 0 then
      v_bonus := 0;
    end if;
  end if;
  if v_poeng > 0 then
    insert into public.poeng_logg (bruker_id, endring, grunn, tema_id, aktivitet)
    values (p_bruker, v_poeng, case when v_match then 'formelmatch' else 'oving' end, p_tema_id, p_aktivitet)
    on conflict (bruker_id, tema_id, aktivitet, dag) where grunn in ('oving', 'formelmatch') do nothing;
    get diagnostics v_rader = row_count;
    if v_rader = 0 then
      v_poeng := 0;
    end if;
  end if;

  -- Premium (samme regel som har_tilgang): halvparten til, rett i saldoen.
  if v_bonus + v_poeng > 0 and exists (
    select 1 from public.profiles p
    where p.id = p_bruker and (p.abonnement <> 'gratis' or p.gave_til > now())
  ) then
    insert into public.poeng_logg (bruker_id, endring, grunn, tema_id, aktivitet)
    values (p_bruker, round((v_bonus + v_poeng) * 0.5)::int, 'premium', p_tema_id, p_aktivitet);
  end if;

  return v_bonus + v_poeng;
end;
$$;
revoke execute on function public.gi_poeng(uuid, text, text, numeric, int) from public, anon, authenticated;

commit;
