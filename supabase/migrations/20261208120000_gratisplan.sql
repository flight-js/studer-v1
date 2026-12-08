-- Gratisplan og Premium (08.12.2026).
--
-- Før: alt innhold krevde abonnement (public.har_tilgang()).
-- Nå kan alle innloggede lese publisert innhold og samle poeng:
--   flashcards, quiz, sammendrag, formelmatch, miniprøvenes raske spørsmål og
--   skriveoppgavene (bare oppgaveteksten – fasiten kan fortsatt ikke leses).
-- Premium (har_tilgang(): abonnement, prøveperiode eller gave fra en venn) trengs for:
--   * repetisjonen av hele faget (temaet med slug «repetisjon»), unntatt formelmatch,
--   * tankekartene (hent_tankekart),
--   * det KI gjør: retting av skriveoppgaver (vurder), AI-hjelpen (chat) og egne
--     notater (notater). Det sjekkes i edge-funksjonene som før, og er uendret.
-- har_tilgang() er uendret, så abonnement, prøveperiode og gaver virker som før.
--
-- Kjør i SQL Editor og publiser appen rett etterpå: den gamle appen henter
-- tankekartet sammen med sammendraget, og det har den ikke lov til lenger.

-- 1. Innholdet: alle innloggede, unntatt repetisjonstemaet uten Premium -----------

drop policy if exists "Abonnenter kan lese flashcards" on public.flashcards;
create policy "Innloggede kan lese flashcards" on public.flashcards
  for select to authenticated
  using (exists (
    select 1 from public.temaer t
    where t.id = flashcards.tema_id and t.publisert
      and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
  ));

drop policy if exists "Abonnenter kan lese quizspørsmål" on public.quiz_sporsmal;
create policy "Innloggede kan lese quizspørsmål" on public.quiz_sporsmal
  for select to authenticated
  using (exists (
    select 1 from public.temaer t
    where t.id = quiz_sporsmal.tema_id and t.publisert
      and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
  ));

drop policy if exists "Abonnenter kan lese skriveoppgaver" on public.skriveoppgaver;
create policy "Innloggede kan lese skriveoppgaver" on public.skriveoppgaver
  for select to authenticated
  using (exists (
    select 1 from public.temaer t
    where t.id = skriveoppgaver.tema_id and t.publisert
      and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
  ));

drop policy if exists "Abonnenter kan lese miniprøver" on public.miniprover;
create policy "Innloggede kan lese miniprøver" on public.miniprover
  for select to authenticated
  using (exists (
    select 1 from public.temaer t
    where t.id = miniprover.tema_id and t.publisert
      and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
  ));

drop policy if exists "Abonnenter kan lese sammendrag og tankekart" on public.tema_innhold;
create policy "Innloggede kan lese sammendrag" on public.tema_innhold
  for select to authenticated
  using (exists (
    select 1 from public.temaer t
    where t.id = tema_innhold.tema_id and t.publisert
      and (t.slug <> 'repetisjon' or (select public.har_tilgang()))
  ));

-- Alle som kan øve, kan rapportere feil i innholdet.
drop policy if exists "Abonnenter kan rapportere innhold" on public.rapporter;
create policy "Innloggede kan rapportere innhold" on public.rapporter
  for insert to authenticated
  with check (bruker_id = (select auth.uid()));

-- Tankekartet er Premium: eleven kan lese de andre kolonnene direkte, men
-- tankekartet bare gjennom hent_tankekart().
revoke all on public.tema_innhold from anon, authenticated;
grant select (tema_id, sammendrag, formler) on public.tema_innhold to authenticated;

-- 2. Tankekart (Premium) ------------------------------------------------------------

create or replace function public.hent_tankekart(p_tema_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Ikke innlogget';
  end if;
  if not public.har_tilgang() then
    raise exception 'Krever Premium';
  end if;
  return (
    select i.tankekart
    from public.tema_innhold i
    join public.temaer t on t.id = i.tema_id
    where i.tema_id = p_tema_id and t.publisert
  );
end;
$$;

revoke execute on function public.hent_tankekart(text) from public, anon;
grant execute on function public.hent_tankekart(text) to authenticated;

-- 3. Formler: formelmatch er gratis, også med formlene fra hele faget ----------------
-- (de ligger i repetisjonstemaet, som ellers er Premium).

create or replace function public.hent_formler(p_tema_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select i.formler
  from public.tema_innhold i
  join public.temaer t on t.id = i.tema_id
  where i.tema_id = p_tema_id and t.publisert and auth.uid() is not null;
$$;

revoke execute on function public.hent_formler(text) from public, anon;
grant execute on function public.hent_formler(text) to authenticated;

-- 4. Resultater og poeng: alle innloggede, men repetisjonstemaet krever Premium ------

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
  if v_slug = 'repetisjon' and not public.har_tilgang() then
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

-- Formelmatch er gratis i alle temaer, også med hele faget.
create or replace function public.start_formelmatch(p_tema_id text, p_standard boolean default true)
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
  if not exists (select 1 from public.temaer t where t.id = p_tema_id and t.publisert and t.antall_formler > 0) then
    raise exception 'Temaet har ikke formelmatch';
  end if;
  -- Enkel sperre mot automatiske runder.
  if (select count(*) from public.formelmatch_runder r where r.bruker_id = v_bruker and r.startet > now() - interval '1 hour') >= 60 then
    raise exception 'For mange runder på kort tid';
  end if;
  insert into public.formelmatch_runder (bruker_id, tema_id, standard)
  values (v_bruker, p_tema_id, coalesce(p_standard, true))
  returning id into v_id;
  return v_id;
end;
$$;
