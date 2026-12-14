# Lokale databasetester

Kjør `npm ci` og `npm run test:sql`. Testene oppretter en ny PGlite-database i minnet, bruker alle migrasjonene i filnavnrekkefølge og ruller tilbake hver test. Ingen miljøfil, eksterne tilkoblinger eller Supabase-nøkler brukes.

`supabase.sql` gir minimale roller, `auth.uid()` og `auth.users`. Testene bruker ekte pg_trgm. PGlite har ingen bakgrunnsprosesser, så installasjonen av pg_cron erstattes av en stub for cron.schedule. PGlite har én forbindelse. Samtidige transaksjoner må bekreftes separat i Postgres.

Databaseeieren legger inn syntetiske testdata og tester de interne hjelperne. Elevens kall bruker rollen authenticated. I en hel flukt gjennomføres alle spørsmål med svar_escape, inkludert nye forsøk etter tapt kvittering. Eieren flytter klokkeslettene på testdataene fordi now() er konstant i testens transaksjon.

## Utrulling av Escape

Eieren må rulle ut `supabase/migrations/20261214180000_escape_svar.sql` og klienten samlet. Den erstatter SQL-utkastene fra codex/sql-tester. Ikke kjør de gamle utkastene i tillegg. Ta en kort pause i nye runder ved utrulling. Gamle åpne runder må startes på nytt. Fullførte runder og eksisterende palasser beholdes.

Et valg identifiseres med runde, dør, spørsmål og forsøksnummer. Serveren knytter det til palassets fasit. Et identisk nytt forsøk returnerer samme vurdering. Avslutningen lagrer kvitteringen og poengendringen i samme transaksjon. Ved nettfeil kan eleven prøve igjen i den åpne fanen.

Rettighetene til de gamle skrivefunksjonene for dører og repetisjon trekkes tilbake fra klientrollene. Ved tilbakeføring må klient og SQL derfor vurderes sammen. Klienten kan fremdeles lese sitt eget palass for å øve. Serverkontroll av innsendte svar kan ikke bevise at en elev har svart uten hjelp.
