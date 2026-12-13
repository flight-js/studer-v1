-- Escape room: et huskepalass for et tema (14.12.2026).
--
-- Eleven får begrepene (og noen formler) i temaet plassert på faste steder i
-- fire rom, lager en levende scene for hvert sted, og må hente dem fram igjen
-- for å låse opp dørene. Til slutt går eleven hele ruten i mørket.
--
-- 1. escape_plasser: de faste stedene i hvert kart (samme navn som i
--    src/lib/escape/kart.ts – rett begge steder).
-- 2. palass: elevens palass for et tema og et kart. Lages første gang og
--    endres aldri etterpå (tekstene lagres, så en rettelse i temaet ikke
--    flytter noe). Har sin egen repetisjonsplan: 1 dag, 1 uke og 1 måned.
-- 3. palass_scener: scenen eleven valgte eller skrev for hvert sted.
-- 4. scene_forslag: KI-forslag (serverfunksjonen «scener»), lagret per begrep
--    og sted, så de aldri lages på nytt. Bare serveren leser og skriver.
-- 5. escape_runder: hver gang eleven spiller. Dørene lagres underveis.
-- 6. Poeng: aktiviteten 'escape' i gi_poeng (15 + opptil 10, som miniprøven)
--    når eleven kommer seg ut. En feilfri flukt gir 15 poeng utenom taket,
--    med samme regel som rekordbonusen i formelmatch (grunn 'rekord', høyst
--    én per tema og tre per døgn til sammen).
-- 7. Merker: Første flukt, Husker alt, Palassbygger og ett per kart.
--
-- Alt krever Premium (har_tilgang). Elevene kan bare lese sine egne rader;
-- all skriving går gjennom funksjonene under.
--
-- Kjør i SQL Editor før appen med escape room publiseres. Appen som er ute nå,
-- virker også etter denne migrasjonen.

-- 1. Stedene ------------------------------------------------------------------------

create table public.escape_plasser (
  kart text not null check (kart in ('grav', 'salen', 'huset', 'kaffebar')),
  rom smallint not null check (rom between 1 and 4),
  plass smallint not null check (plass between 1 and 5),
  navn text not null,      -- 'løvesenga'
  hvor text not null,      -- 'på løvesenga' → «Hva lå på løvesenga?»
  gjenstand text not null, -- beskrivelse til KI-forslagene
  primary key (kart, rom, plass)
);

alter table public.escape_plasser enable row level security;
revoke all on public.escape_plasser from anon, authenticated;
grant select on public.escape_plasser to authenticated;
create policy "Innloggede kan lese stedene" on public.escape_plasser
  for select to authenticated using (true);

-- Faraoens grav (inspirert av graven til Tutankhamon, KV62). Ruten går
-- forkammeret → sidekammeret → gravkammeret → skattkammeret.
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
  ('grav', 4, 5, 'tjenerfigurene', 'blant tjenerfigurene', 'hundrevis av små tjenerfigurer i trekister, som skulle arbeide for kongen');

-- 2. Palasset -----------------------------------------------------------------------

-- plassering: [{ rom, plass, type: 'kort' | 'formel', nokkel, begrep, betydning }]
--   nokkel: flashcards.minne for kort (så repetisjonen deler planen med
--   flashcardene), 'f:' || md5(formelen) for formler.
-- steg/forfaller: neste «Gå ruten». Settes når eleven kommer ut første gang
--   (fullfort): om 1 dag, så 1 uke og 1 måned etter at eleven lærte det.
--   forfaller null: ikke fullført ennå, eller ferdig repetert.
create table public.palass (
  id uuid primary key default gen_random_uuid(),
  bruker_id uuid not null references auth.users (id) on delete cascade,
  tema_id text not null references public.temaer (id) on delete cascade,
  kart text not null check (kart in ('grav', 'salen', 'huset', 'kaffebar')),
  plassering jsonb not null,
  laget timestamptz not null default now(),
  fullfort timestamptz,
  steg smallint not null default 0 check (steg between 0 and 3),
  forfaller date,
  unique (bruker_id, tema_id, kart)
);
create index palass_forfaller on public.palass (bruker_id, forfaller) where forfaller is not null;

alter table public.palass enable row level security;
revoke all on public.palass from anon, authenticated;
grant select on public.palass to authenticated;
create policy "Elever ser egne palasser" on public.palass
  for select to authenticated using ((select auth.uid()) = bruker_id);

create table public.palass_scener (
  palass_id uuid not null references public.palass (id) on delete cascade,
  rom smallint not null check (rom between 1 and 4),
  plass smallint not null check (plass between 1 and 5),
  tekst text not null check (char_length(tekst) between 1 and 160),
  kilde text not null check (kilde in ('ki', 'egen')),
  endret timestamptz not null default now(),
  primary key (palass_id, rom, plass)
);

alter table public.palass_scener enable row level security;
revoke all on public.palass_scener from anon, authenticated;
grant select on public.palass_scener to authenticated;
create policy "Elever ser egne scener" on public.palass_scener
  for select to authenticated
  using (exists (select 1 from public.palass p where p.id = palass_id and p.bruker_id = (select auth.uid())));

-- Bare serverfunksjonen «scener» (service role) leser og skriver.
create table public.scene_forslag (
  nokkel text not null,
  kart text not null,
  rom smallint not null,
  plass smallint not null,
  forslag text[] not null check (cardinality(forslag) between 1 and 3),
  laget timestamptz not null default now(),
  primary key (nokkel, kart, rom, plass)
);
alter table public.scene_forslag enable row level security;
revoke all on public.scene_forslag from anon, authenticated;

-- 3. Rundene ------------------------------------------------------------------------

-- dorer: { "1": { feil: [0, 1, 0, 0, 0], tid }, …, "5": finalen } – antall feil
--   per sted, i samme rekkefølge som stedene. Dør 5 er hele ruten i mørket.
-- tid_ms: målt av serveren, + 5 sekunder per feil. Teller på topplista når
--   eleven løp på tid og kom seg ut (kom_ut).
create table public.escape_runder (
  id uuid primary key default gen_random_uuid(),
  bruker_id uuid not null references auth.users (id) on delete cascade,
  palass_id uuid not null references public.palass (id) on delete cascade,
  tema_id text not null references public.temaer (id) on delete cascade,
  kart text not null,
  med_tid boolean not null default false,
  startet timestamptz not null default now(),
  dorer jsonb not null default '{}'::jsonb,
  ferdig timestamptz,
  kom_ut boolean not null default false,
  feil int,
  tid_ms int,
  teller boolean not null default false,
  poeng int
);
create index escape_runder_bruker on public.escape_runder (bruker_id, startet);
create index escape_runder_topp on public.escape_runder (tema_id, kart, tid_ms) where teller;

alter table public.escape_runder enable row level security;
revoke all on public.escape_runder from anon, authenticated;
grant select on public.escape_runder to authenticated;
create policy "Elever ser egne runder" on public.escape_runder
  for select to authenticated using ((select auth.uid()) = bruker_id);

-- Starter en runde. Første gang lages palasset: opptil 4 formler (med navn) og
-- kjernebegrepene først, til sammen høyst 20, i en fast tilfeldig rekkefølge
-- (md5 av elev, tema og kart). Betydningen er den korte definisjonen fra
-- begrepmatchen når den finnes, ellers forklaringen på kortet.
-- p_med_tid: «Flukt på tid» – bare når eleven har kommet ut én gang før.
create function public.start_escape(p_tema_id text, p_kart text, p_med_tid boolean default false)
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

-- Lagrer scenen eleven valgte (KI-forslag) eller skrev selv for et sted.
create function public.velg_scene(p_palass uuid, p_rom int, p_plass int, p_tekst text, p_kilde text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tekst text := btrim(regexp_replace(coalesce(p_tekst, ''), '\s+', ' ', 'g'));
begin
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

-- Lagrer en dør: antall feil per sted i rommet (dør 1–4) eller på hele ruten
-- (dør 5). Dørene må tas i rekkefølge, og ingen svarer på et sted på under et
-- halvt sekund.
create function public.svar_dor(p_runde uuid, p_rom int, p_feil int[])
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
  if coalesce(cardinality(p_feil), 0) <> v_antall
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

-- Avslutter runden. Poeng bare når eleven kom seg ut (alle fem dørene), så en
-- avbrutt runde ikke bruker opp dagens poeng for temaet.
-- p_skriv: resultatet på skriveoppgaven i finalen (0, 0,5 eller 1 fra
--   «vurder»), null når den ble hoppet over.
-- Resultatet: steder riktig på første forsøk (rom 1–4 og finalen) av 2 × antall
-- steder, pluss skriveoppgaven.
create function public.avslutt_escape(p_runde uuid, p_skriv numeric default null)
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

-- Raskeste flukt på tid per elev, for et tema og et kart (som formelmatch).
create function public.escape_toppliste(p_tema_id text, p_kart text, p_antall int default 10)
returns table (plass int, navn text, skole text, tid_ms int, er_meg boolean, antall int, merker text[])
language sql
stable
security definer
set search_path = ''
as $$
  with beste as (
    select r.bruker_id, min(r.tid_ms) as tid_ms
    from public.escape_runder r
    where r.tema_id = p_tema_id and r.kart = p_kart and r.teller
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

-- 4. «Gå ruten» i repetisjonen ------------------------------------------------------

-- Palassene eleven skal gå gjennom i dag (Premium, som resten av repetisjonen).
create function public.palass_i_dag()
returns table (palass_id uuid, tema_id text, tema text, fag text, kart text, antall int, steg int, forfaller date)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.tema_id, t.navn, f.navn, p.kart, jsonb_array_length(p.plassering), p.steg::int, p.forfaller
  from public.palass p
  join public.temaer t on t.id = p.tema_id and t.publisert
  join public.fag f on f.id = t.fag_id
  where p.bruker_id = auth.uid()
    and p.forfaller is not null
    and p.forfaller <= public.minne_i_dag()
    and public.har_tilgang()
  order by p.forfaller, p.laget;
$$;

-- Eleven har gått ruten og husket p_husket av p_av steder. Bare en tur som er
-- forfalt, flytter planen (ekstra turer er bare øving). Husket eleven minst
-- 70 %, går palasset videre: 1 dag → 1 uke → 1 måned etter at det ble lært,
-- og så er det ferdig. Ellers kommer det igjen i morgen. Kortene selv lagres
-- med husk_svar, som i flashcardene.
create function public.gatt_ruten(p_palass uuid, p_husket int, p_av int)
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

-- 5. Poeng og merker ----------------------------------------------------------------

-- Som før (20261208150000), men med aktiviteten 'escape': 15 + opptil 10, som
-- miniprøven.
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

-- Som før (20261111130000), pluss escape-merkene. «Første rekord» teller fortsatt
-- bare rekorder i formel- og begrepmatch, ikke bonusen for en feilfri flukt.
-- Navn og ikoner står i src/lib/merker.ts og Navnemerke.tsx; merkene for kart som
-- ikke er ute ennå, vises ikke i appen før kartet kommer.
create or replace function public.merke_fremgang(p_bruker uuid)
returns table (merke text, verdi int, mal int)
language sql
stable
security definer
set search_path = ''
as $$
  with lengste as (
    select coalesce(max(r.lengde), 0) as n from public.rekker(p_bruker) r
  ), kort as (
    select count(*)::int as n from public.minne m where m.bruker_id = p_bruker and m.type = 'kort'
  ), rekorder as (
    select count(*)::int as n from public.poeng_logg l
    where l.bruker_id = p_bruker and l.grunn = 'rekord' and coalesce(l.aktivitet, '') <> 'escape'
  ), ovd as (
    select
      (count(*) filter (where f.aktivitet = 'quiz' and f.beste = f.av))::int as feilfri,
      (count(distinct f.tema_id))::int as temaer,
      (count(*) filter (where f.aktivitet = 'miniprove'))::int as prover
    from public.fremdrift f where f.bruker_id = p_bruker
  ), gaver as (
    select count(*)::int as n from public.vennegaver v where v.giver = p_bruker and v.status = 'brukt'
  ), flukter as (
    select
      count(*)::int as ute,
      (count(*) filter (where r.feil = 0))::int as feilfrie,
      (count(*) filter (where r.kart = 'grav'))::int as grav,
      (count(*) filter (where r.kart = 'salen'))::int as salen,
      (count(*) filter (where r.kart = 'huset'))::int as huset,
      (count(*) filter (where r.kart = 'kaffebar'))::int as kaffebar
    from public.escape_runder r where r.bruker_id = p_bruker and r.kom_ut
  ), palasser as (
    select count(*)::int as n from public.palass p where p.bruker_id = p_bruker and p.fullfort is not null
  )
  select v.merke, v.verdi, v.mal from (values
    ('merke-uke', (select n from lengste), 7),
    ('merke-maaned', (select n from lengste), 30),
    ('merke-kort', (select n from kort), 100),
    ('merke-tusen', (select n from kort), 1000),
    ('merke-rekord', (select n from rekorder), 1),
    ('merke-feilfri', (select feilfri from ovd), 1),
    ('merke-temaer', (select temaer from ovd), 10),
    ('merke-prove', (select prover from ovd), 1),
    ('merke-gave', (select n from gaver), 1),
    ('merke-flukt', (select ute from flukter), 1),
    ('merke-husker-alt', (select feilfrie from flukter), 1),
    ('merke-palassbygger', (select n from palasser), 10),
    ('merke-grav', (select grav from flukter), 1),
    ('merke-tyven', (select salen from flukter), 1),
    ('merke-1986', (select huset from flukter), 1),
    ('merke-gjest', (select kaffebar from flukter), 1)
  ) as v (merke, verdi, mal);
$$;

-- Rettigheter ------------------------------------------------------------------------

revoke execute on function public.gi_poeng(uuid, text, text, numeric, int) from public, anon, authenticated;
revoke execute on function public.merke_fremgang(uuid) from public, anon, authenticated;
revoke execute on function public.start_escape(text, text, boolean) from public, anon;
revoke execute on function public.velg_scene(uuid, int, int, text, text) from public, anon;
revoke execute on function public.svar_dor(uuid, int, int[]) from public, anon;
revoke execute on function public.avslutt_escape(uuid, numeric) from public, anon;
revoke execute on function public.escape_toppliste(text, text, int) from public, anon;
revoke execute on function public.palass_i_dag() from public, anon;
revoke execute on function public.gatt_ruten(uuid, int, int) from public, anon;
grant execute on function public.start_escape(text, text, boolean) to authenticated;
grant execute on function public.velg_scene(uuid, int, int, text, text) to authenticated;
grant execute on function public.svar_dor(uuid, int, int[]) to authenticated;
grant execute on function public.avslutt_escape(uuid, numeric) to authenticated;
grant execute on function public.escape_toppliste(text, text, int) to authenticated;
grant execute on function public.palass_i_dag() to authenticated;
grant execute on function public.gatt_ruten(uuid, int, int) to authenticated;
