-- Valgfri nødbrems etter rettelser.sql. Ingen poeng eller topplistetid
-- fra nye flukter før svarene kan kontrolleres på serveren. Tidligere runder
-- endres ikke. Fullføring, repetisjon og merker fungerer fremdeles.
-- Gjenopprett med avslutt_escape fra rettelser.sql hvis funksjonen er uendret.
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
  v_ute boolean;
  v_feilfri boolean;
  v_tid int;

  v_forrige int;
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

  select min(r.tid_ms) into v_forrige from public.escape_runder r
  where r.palass_id = v_runde.palass_id and r.teller;

  if v_ute and v_palass.fullfort is null then
    update public.palass p
    set fullfort = now(), steg = 0, forfaller = public.minne_i_dag() + 1
    where p.id = v_palass.id;
  end if;

  update public.escape_runder r
  set ferdig = now(), kom_ut = v_ute, feil = v_feil, tid_ms = v_tid, teller = false, poeng = 0
  where r.id = p_runde;

  return query select 0, 0, v_feilfri, v_riktige, v_av, v_tid, false, v_forrige;
end;
$$;
