-- Vanskelighetsgrader i miniprøven.
--
-- Eleven velger nivå før prøven: enkel (for deg som sikter mot 2–3), middels
-- (4–5) eller vanskelig (5–6). Hver skriveoppgave har ett nivå. Oppgaver som
-- fantes før denne migrasjonen, blir «enkel» til de er merket på nytt.
--
-- Rettingen («vurder») leser nivået med secret-nøkkelen og bruker det i
-- vurderingen. Eleven kan lese nivået, så appen kan trekke oppgaver fra riktig nivå.
--
-- Kjør i SQL Editor FØR innholdet importeres og den nye appen publiseres
-- (importen skriver kolonnen, og appen leser den). Appen som er ute nå,
-- virker også etter denne migrasjonen.

alter table public.skriveoppgaver
  add column if not exists vanskelighet text not null default 'enkel';

alter table public.skriveoppgaver drop constraint if exists skriveoppgaver_vanskelighet_check;
alter table public.skriveoppgaver add constraint skriveoppgaver_vanskelighet_check
  check (vanskelighet in ('enkel', 'middels', 'vanskelig'));

grant select (vanskelighet) on public.skriveoppgaver to authenticated;
