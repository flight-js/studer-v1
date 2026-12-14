-- Bare for en ny PGlite-database. Ingen tjenester eller ekte brukere.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema extensions;
create schema cron;
grant usage on schema auth, public, extensions to anon, authenticated, service_role;
create table auth.users (
  id uuid primary key,
  email text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb not null default '{}'
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
-- Jobbene registreres i migrasjonene, men kjøres ikke i testene.
create function cron.schedule(text, text, text) returns bigint language sql as $$ select 1::bigint $$;

-- Samme utgangspunkt som migrasjonen for profiles. RLS og eksplisitte
-- tilbakekall av rettigheter skal prøves selv om standardtilgangen er vid.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
