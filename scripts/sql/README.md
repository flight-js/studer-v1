# Lokale databasetester

Kjør `npm ci` og deretter `npm run test:sql`. PGlite starter i minnet uten tilkoblingsstreng, miljøfil eller Supabase-klient. Hver test rulles tilbake. Alle SQL-filene i `supabase/migrations` kjøres i alfabetisk rekkefølge. Testene bruker ekte `pg_trgm`. Bare installasjonen av `pg_cron` erstattes. Stubben for `cron.schedule` kjører ingen jobber.

`supabase.sql` setter opp rollene og en minimal `auth.users`. Testene bruker databaseeieren til testdata og den interne funksjonen `gi_poeng`. Tilgang, eierskap og appens funksjoner testes med `SET LOCAL ROLE` og syntetiske bruker-ID-er. For avslutning legges ferdigspilte dører inn som testdata. Valideringen av selve døra har en separat test. PGlite har én forbindelse og kan ikke bekrefte riktig låsing på tvers av samtidige transaksjoner.

## Kjente avvik og SQL til gjennomgang

Med migrasjonene til og med `20261214120000_escape_room.sql` rapporterer testene to kjente avvik som TODO. Testene for innsyn mellom elever og skrivetilgang til poeng og palasser skal alltid bestå. Egne profilfelt, egne notater, rapporter og forslag har egne, tilsiktede skrivetilganger i appen.

Kjør `npm run test:sql:rettelser` for å prøve `rettelser.sql` etter alle migrasjonene i en ny database. Da skal også de to kjente avvikene bestå. Forslaget fjerner direkte skriving til minne og fremdrift, lar husk_svar skrive for den innloggede eleven, kontrollerer fortsatt Premium-tilgang, krever endimensjonale svar og låser poengberegningen per elev før dagens sum leses.

`kun-oving.sql` er et eget, valgfritt tiltak. Det stanser nye escape-poeng, bonuser og rangeringstider for alle elever. Fullføring, merker og repetisjon fortsetter. Klienten viser fortsatt vanlige tekster om poeng og tider. Samordne derfor et eventuelt tiltak med grensesnittet. En permanent løsning krever at serveren mottar og vurderer svarene, fremfor å stole på antallet feil klienten oppgir.

Ingen av forslagene kjøres mot en ekstern database. Eieren må gjennomgå dem og sammenligne funksjonsdefinisjonene med målversjonen før eventuell bruk. De ligger utenfor migrasjonsmappen.
