# Utrulling: escape room med svarkontroll på serveren

**Status 22.12.2026:** Utrullingen er gjort. `svar_escape` og `lagre_palassrute` finnes i prod, og klienten er live. Ikke kjør stegene på nytt.

Skrevet 14.12.2026. Gjelder migrasjonen `supabase/migrations/20261214180000_escape_svar.sql`, reparasjonen `scripts/sql/reparer-tegnkoding.sql` og klienten på `utkast-november`.

## Utgangspunktet i prod (sjekket med lesespørringer 14.12)

- Ingen escape-klient er live. `origin/main` (bbedde1) har ingen av escape-commitene, så det finnes ingen gamle klienter som bruker `svar_dor` eller `gatt_ruten`.
- Migrasjonen `20261214120000_escape_room` er kjørt. I prod finnes 1 palass og 1 uferdig runde, begge fra testing på localhost. Palasset beholdes. Den uferdige runden kan ikke fullføres etter migrasjonen («Start en ny runde»).
- Logikken i prod er lik migrasjonsfilene. To migrasjoner ble likevel limt inn med feil tegnkoding (UTF-8 lest som Windows-1252): `20261214120000_escape_room` og `20261210140000_genererte_miniprover`. Derfor står «Ã¸» der det skulle stått «ø» i 15 av 20 rader i `escape_plasser`, og i kommentarer og feilmeldinger i `start_escape`, `svar_dor`, `gi_poeng` og `ny_miniprove_start`. Elevene ser ingenting av dette i dag. Klienten bruker ikke `escape_plasser`, og den sjekker bare deler av feilmeldingene som er uten æ, ø og å.
- Bare `authenticated` mister skriverettigheter. Dagens klient leser bare `minne` og `fremdrift` direkte. Alle skrivinger går gjennom `husk_svar` og `lagre_resultat`, og de virker som før.

## Rekkefølgen

SQL først, så klienten. Dagens klient i prod tåler den nye SQL-en. Den nye klienten virker ikke uten den, fordi den kaller `svar_escape` og `lagre_palassrute`.

1. **Kopier migrasjonen med riktig tegnkoding.** Ikke bruk `Get-Content` uten `-Encoding UTF8`, for da blir æ, ø og å ødelagt.
   ```powershell
   Get-Content -Raw -Encoding UTF8 "C:\Users\fligh\Downloads\studer-ui-utkast\supabase\migrations\20261214180000_escape_svar.sql" | Set-Clipboard
   ```
   Lim inn i Supabase → SQL Editor og kjør. Hele fila er én transaksjon (`begin` … `commit`).
2. **Kjør reparasjonen på samme måte.** Den er trygg å kjøre flere ganger.
   ```powershell
   Get-Content -Raw -Encoding UTF8 "C:\Users\fligh\Downloads\studer-ui-utkast\scripts\sql\reparer-tegnkoding.sql" | Set-Clipboard
   ```
3. **Claude sjekker prod med lesespørringer:**
   - `svar_escape` og `lagre_palassrute` finnes og kan kalles av `authenticated`.
   - `svar_dor`, `gatt_ruten` og `gi_poeng` kan ikke kalles av `authenticated`.
   - `husk_svar` er `security definer`.
   - `authenticated` kan bare lese `minne` og `fremdrift`.
   - Det er ingen «Ã» igjen i funksjonene eller i `escape_plasser`. Unntaket er `kallenavn_feil`, der aksenttegnene skal være der.
4. **Push** `utkast-november` til `main`, og Vercel bygger. Claude sjekker at bygget er grønt.
   - Claude sjekker at studer.no sender de nye sikkerhetsfeltene (`Content-Security-Policy`, `X-Frame-Options`, `Permissions-Policy` osv.), og at forhåndsvisninger fortsatt får `X-Robots-Tag: noindex`.
5. **Claude publiserer Edge-funksjonene på nytt** (fra `codex/sikkerhet`), først når klienten er ute. Da har åpne faner fått det kortere samtaleutdraget til KI-hjelpen.
   - Gjelder de ti aktive funksjonene `chat`, `vurder`, `notater`, `studiemetode`, `ny-miniprove`, `betaling`, `stripe-webhook`, `kallenavn`, `vennegave` og `slett-konto`, med fellesfilene `_shared/http.ts` og `_shared/samtale.ts`.
   - `stripe-webhook` beholder `verify_jwt = false`. Alle de andre beholder `true`.
   - Prod var lik repoet før publisering. Det er sjekket mot tidspunktene for publisering og commit, og `slett-konto` er sammenlignet linje for linje.
   - Etter hver funksjon sjekker Claude loggene for oppstartsfeil.
6. **Test på studer.no med Premium-kontoen din:**
   - én hel runde, med ett bevisst feilsvar
   - én flukt på tid
   - «Gå ruten» dagen etter, fra startsiden
   - en vanlig quiz, for å se at poengene kommer som før
   - ett spørsmål til KI-hjelpen, én Feynman-runde og én skriveoppgave i miniprøven, for å se at Edge-funksjonene svarer

## Hvis noe går galt

- **Klienten:** rull tilbake i Vercel til forrige deploy. Den gamle klienten har ikke escape room, og den virker med den nye SQL-en.
- **Edge-funksjonene:** publiser forrige versjon fra commit `a603094` på nytt. Klienten virker med begge versjonene.
- **SQL:** ikke rull tilbake hele migrasjonen. Kommer det en feil i en annen øving, gjenoppretter Claude den enkelte rettigheten. Ett eksempel er `grant insert, update on public.minne to authenticated`. Kjør den først når årsaken er funnet.
- Gamle uferdige runder kan ikke fullføres med den nye protokollen. Eleven starter en ny runde. Fullførte runder, rekorder og palasser beholdes.

## Ikke med i denne runden

- `velg_scene` og `palass_scener` brukes ikke lenger. Serverfunksjonen `scener` er fjernet fra repoet etter eierens ja 14.12, og slettes også i Supabase-dashbordet.
- Commit `c765feb` på `codex/ytelse` er ikke merget. Se `docs/ytelse-2026-12-14.md`.
