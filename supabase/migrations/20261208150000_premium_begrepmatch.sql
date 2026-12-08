-- Miniprøven blir Premium, poengboost for Premium og begrepmatch (08.12.2026).
--
-- 1. Miniprøven er Premium: spørsmålene som bare står i miniprøven,
--    skriveoppgavene og resultatet (lagre_resultat med 'miniprove') krever
--    har_tilgang(). Quizspørsmålene er fortsatt gratis.
-- 2. Poengboost: Premium får 50 % ekstra på poengene fra øving, dagsbonus og
--    formel-/begrepmatch. Ekstrapoengene (grunn 'premium') går til saldoen og
--    kan brukes på belønninger, men teller ikke på rangeringene, i dagstaket
--    eller i rekka – plassen på listene kan ikke kjøpes.
-- 3. Begrepmatch: som formelmatch, men med begreper og korte definisjoner
--    (tema_innhold.begreper, temaer.antall_begreper, hentes med
--    hent_begreper). Rundene ligger i formelmatch_runder med modus 'begrep' og
--    har egen toppliste. Gratis, som formelmatch.
--
-- Kjør i SQL Editor FØR den nye appen publiseres (den leser antall_begreper).
-- Appen som er ute nå, virker også etter denne migrasjonen.

-- 1. Miniprøven er Premium ---------------------------------------------------------

drop policy if exists "Innloggede kan lese quizspørsmål" on public.quiz_sporsmal;
create policy "Innloggede kan lese quizspørsmål" on public.quiz_sporsmal
  for select to authenticated
  using (
    (i_quiz or (select public.har_tilgang()))
    and exists (
      select 1 from public.temaer t
      where t.id = quiz_sporsmal.tema_id and t.publisert
        and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
    )
  );

drop policy if exists "Innloggede kan lese skriveoppgaver" on public.skriveoppgaver;
create policy "Premium kan lese skriveoppgaver" on public.skriveoppgaver
  for select to authenticated
  using (
    (select public.har_tilgang())
    and exists (select 1 from public.temaer t where t.id = skriveoppgaver.tema_id and t.publisert)
  );

create or replace function public.lagre_resultat(p_tema_id text, p_aktivitet text, p_resultat numeric, p_av integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_slug text;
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
  select t.slug into v_slug from public.temaer t where t.id = p_tema_id and t.publisert;
  if not found then
    raise exception 'Ukjent tema';
  end if;
  if (v_slug = 'repetisjon' or p_aktivitet = 'miniprove') and not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;

  insert into public.fremdrift (bruker_id, tema_id, aktivitet, beste, av, sist_ovd)
  values (v_bruker, p_tema_id, p_aktivitet, p_resultat, p_av, now())
  on conflict (bruker_id, tema_id, aktivitet) do update
    set beste = case
          when excluded.av <> public.fremdrift.av then excluded.beste
          else greatest(public.fremdrift.beste, excluded.beste)
        end,
        av = excluded.av,
        sist_ovd = now();

  return public.gi_poeng(v_bruker, p_tema_id, p_aktivitet, p_resultat, p_av);
end;
$$;

-- 2. Poengboost for Premium ---------------------------------------------------------

alter table public.poeng_logg drop constraint if exists poeng_logg_grunn_check;
alter table public.poeng_logg add constraint poeng_logg_grunn_check
  check (grunn in ('oving', 'dagsbonus', 'formelmatch', 'rekord', 'innlosning', 'korrigering', 'premium'));

-- Som før, men med begrepmatch (10 poeng, som formelmatch) og Premium-bonusen.
-- Returnerer fortsatt bare de vanlige poengene; appen regner ut bonusen selv
-- (halvparten, avrundet) og viser den for seg.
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
  -- Bare øvinger der svarene sjekkes, gir poeng. Flashcards gir ikke poeng,
  -- for der svarer eleven selv om hen kan kortet.
  v_grunnpoeng := case p_aktivitet
    when 'quiz' then 10 + round(5 * v_andel)::int
    when 'miniprove' then 15 + round(10 * v_andel)::int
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

-- 3. Begrepmatch --------------------------------------------------------------------

-- begreper: [{ venstre: begrep, hoyre: kort definisjon, navn: '', tema? }] –
-- samme form som formlene, så spillet er det samme. Repetisjonstemaet får
-- begrepene fra alle temaene i faget (med tema), som for formlene.
alter table public.tema_innhold add column if not exists begreper jsonb not null default '[]'::jsonb;
alter table public.temaer add column if not exists antall_begreper int not null default 0;

-- Begrepene hentes bare gjennom hent_begreper (som formlene), så begrepmatch
-- med hele faget er gratis selv om repetisjonstemaet ellers er Premium.
create or replace function public.hent_begreper(p_tema_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select i.begreper
  from public.tema_innhold i
  join public.temaer t on t.id = i.tema_id
  where i.tema_id = p_tema_id and t.publisert and auth.uid() is not null;
$$;

alter table public.formelmatch_runder add column if not exists modus text not null default 'formel';
alter table public.formelmatch_runder drop constraint if exists formelmatch_runder_modus_check;
alter table public.formelmatch_runder add constraint formelmatch_runder_modus_check check (modus in ('formel', 'begrep'));
drop index if exists public.formelmatch_runder_tema;
create index formelmatch_runder_tema on public.formelmatch_runder (tema_id, modus, tid_ms) where teller;

drop function if exists public.start_formelmatch(text, boolean);
create function public.start_formelmatch(p_tema_id text, p_standard boolean default true, p_modus text default 'formel')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_id uuid;
begin
  if v_bruker is null then
    raise exception 'Ikke innlogget';
  end if;
  if coalesce(p_modus, '') not in ('formel', 'begrep') then
    raise exception 'Ukjent modus';
  end if;
  if not exists (
    select 1 from public.temaer t
    where t.id = p_tema_id and t.publisert
      and case p_modus when 'begrep' then t.antall_begreper else t.antall_formler end > 0
  ) then
    raise exception 'Temaet har ikke %', case p_modus when 'begrep' then 'begrepmatch' else 'formelmatch' end;
  end if;
  -- Enkel sperre mot automatiske runder (begge modusene til sammen).
  if (select count(*) from public.formelmatch_runder r where r.bruker_id = v_bruker and r.startet > now() - interval '1 hour') >= 60 then
    raise exception 'For mange runder på kort tid';
  end if;
  insert into public.formelmatch_runder (bruker_id, tema_id, standard, modus)
  values (v_bruker, p_tema_id, coalesce(p_standard, true), p_modus)
  returning id into v_id;
  return v_id;
end;
$$;

-- Som før, men antall par, forrige rekord og poeng gjelder modusen runden ble
-- startet med. Rekordbonusen er fortsatt høyst én per tema per døgn.
create or replace function public.avslutt_formelmatch(p_runde uuid, p_tid_ms int, p_par int, p_straffer int)
returns table (tid_ms int, teller boolean, forrige_beste int, poeng int, rekordpoeng int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bruker uuid := auth.uid();
  v_runde public.formelmatch_runder;
  v_aktivitet text;
  v_antall int;
  v_brukt int;
  v_tid int;
  v_min int;
  v_teller boolean;
  v_forrige int;
  v_poeng int;
  v_rekord int := 0;
  v_rader int;
begin
  select * into v_runde from public.formelmatch_runder r
  where r.id = p_runde and r.bruker_id = v_bruker and r.ferdig is null
  for update;
  if not found then
    raise exception 'Fant ikke runden';
  end if;
  v_aktivitet := case v_runde.modus when 'begrep' then 'begrepmatch' else 'formelmatch' end;

  v_brukt := (extract(epoch from now() - v_runde.startet) * 1000)::int;
  if v_brukt > 30 * 60 * 1000 then
    raise exception 'Runden er for gammel';
  end if;

  select least(case v_runde.modus when 'begrep' then t.antall_begreper else t.antall_formler end, 12)
  into v_antall from public.temaer t where t.id = v_runde.tema_id;
  -- Eleven kan ikke oppgi kortere tid enn det serveren har målt (minus litt
  -- for nettverket), og ingen klarer et par på under 0,6 sekunder.
  v_tid := greatest(coalesce(p_tid_ms, 0), v_brukt - 3000);
  v_min := greatest(coalesce(p_par, 0), 1) * 600;
  v_teller := v_runde.standard and coalesce(p_par, 0) >= v_antall and v_tid >= v_min;

  select min(r.tid_ms) into v_forrige from public.formelmatch_runder r
  where r.bruker_id = v_bruker and r.tema_id = v_runde.tema_id and r.modus = v_runde.modus and r.teller;

  update public.formelmatch_runder r
  set ferdig = now(), tid_ms = v_tid, par = p_par, straffer = p_straffer, teller = v_teller
  where r.id = p_runde;

  v_poeng := public.gi_poeng(v_bruker, v_runde.tema_id, v_aktivitet, 1, 1);

  if v_teller and v_forrige is not null and v_tid < v_forrige then
    perform pg_advisory_xact_lock(hashtextextended(v_bruker::text, 0));
    if (
      select count(*) from public.poeng_logg l
      where l.bruker_id = v_bruker and l.dag = public.minne_i_dag() and l.grunn = 'rekord'
    ) < 3 then
      insert into public.poeng_logg (bruker_id, endring, grunn, tema_id, aktivitet)
      values (v_bruker, 15, 'rekord', v_runde.tema_id, v_aktivitet)
      on conflict (bruker_id, tema_id, dag) where grunn = 'rekord' do nothing;
      get diagnostics v_rader = row_count;
      if v_rader > 0 then
        v_rekord := 15;
      end if;
    end if;
  end if;

  return query select v_tid, v_teller, v_forrige, v_poeng, v_rekord;
end;
$$;

drop function if exists public.formelmatch_toppliste(text, int);
create function public.formelmatch_toppliste(p_tema_id text, p_antall int default 10, p_modus text default 'formel')
returns table (plass int, navn text, skole text, tid_ms int, er_meg boolean, antall int, merker text[])
language sql
stable
security definer
set search_path = ''
as $$
  with beste as (
    select r.bruker_id, min(r.tid_ms) as tid_ms
    from public.formelmatch_runder r
    where r.tema_id = p_tema_id and r.modus = p_modus and r.teller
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

-- Rettigheter ------------------------------------------------------------------------

revoke execute on function public.gi_poeng(uuid, text, text, numeric, int) from public, anon, authenticated;
revoke execute on function public.hent_begreper(text) from public, anon;
revoke execute on function public.start_formelmatch(text, boolean, text) from public, anon;
revoke execute on function public.formelmatch_toppliste(text, int, text) from public, anon;
grant execute on function public.hent_begreper(text) to authenticated;
grant execute on function public.start_formelmatch(text, boolean, text) to authenticated;
grant execute on function public.formelmatch_toppliste(text, int, text) to authenticated;
