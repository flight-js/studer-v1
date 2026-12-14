# Sikkerhetstiltak i nettleseren og Edge-funksjonene

## Hva er endret

- Vercel legger HTTP-felt på de statiske sidene. Studer kan ikke vises i en ramme. Skjemaer kan bare sendes til samme opphav. Nettleseren får beskjed om å sende høyst opphavet som referanse. Kamera og mikrofon er tillatt for Studer, og posisjon er deaktivert. CSP begrenser blant annet hendelsesattributter, men har ingen fullstendig liste over tillatte skript.
- For mobiltest mot utviklingsserveren kan du sette `STUDER_DEV_HOST` til det ene vertsnavnet eller den lokale IP-adressen som er i bruk. Ikke ta med port, protokoll eller jokertegn. Start utviklingsserveren på nytt etter endringer.
- Edge-funksjonene bruker `_shared/http.ts` til å angi `no-store` og `nosniff` på svar med innhold. Ni funksjoner forventer JSON-objekter. De returnerer 400 ved ugyldig innhold, 413 ved for stor forespørsel og 415 ved feil medietype. `slett-konto` leser ikke innholdet i forespørselen. `stripe-webhook` bruker originalteksten til signaturkontrollen.
- KI-hjelpen beholder samtalen lokalt og sender opptil ti meldinger på høyst 1500 tegn hver. Den delte filen `_shared/samtale.ts` brukes også av nettleseren og skal bare inneholde ren logikk.

| Funksjon | Maksimal størrelse på forespørselen |
|---|---:|
| betaling, kallenavn, ny-miniprove, scener, vennegave | 16 KiB |
| chat, studiemetode | 128 KiB |
| vurder | 10 MiB |
| notater | 60 MiB |
| stripe-webhook | 2 MiB |

Grensene gjelder hele forespørselskroppen etter koding, inkludert base64. Enkeltfelter har egne grenser. Plattformen kan ha lavere grenser.

## Før publisering

1. Kjør `npm run test`, `npm run build` og `npx tsc --noEmit` etter integrasjon. Med SQL-testene fra Escape-grenen kjører du også `npm run test:sql`. Typekontroller alle `supabase/functions/*/index.ts` med Deno. Next.js sjekker ikke disse inngangspunktene.
2. Kontroller i et eget testmiljø at både vanlige sider og forhåndsvisninger har riktige HTTP-felt. Prøv innlogging, passordbytte, notater med lyd og bilder, og betaling med testdata. Sjekk at feilmeldinger fra opplasting fungerer i klienten.
3. Ved godkjent utrulling må de aktive Edge-funksjonene pakkes med fellesfilene. Behold eksisterende innstillinger for verifisering av innlogging og Stripe-signaturer. Ikke aktiver gamle funksjoner som er tatt ut av bruk. Publiser klienten med kortere samtaleutdrag først, så eldre faner med lange samtaler får tid til å laste siden på nytt.
4. Denne grenen krever ingen ny SQL. Escape-migrasjonen har sin egen utrullingsplan.

Kontrollene dekker lokal kode og testdata. De sier ikke hvilke rettigheter, innloggingsinnstillinger, sikkerhetskopier eller logger som faktisk er konfigurert i produksjon. Eieren bør gjennomgå administratortilganger, flerfaktorautentisering, gjenoppretting og varslingsrutiner separat.

Se [OWASPs veiledning for REST-tjenester](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html), [Vercels konfigurasjon](https://vercel.com/docs/project-configuration/vercel-json) og [MDN om innbygging i rammer](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors).
