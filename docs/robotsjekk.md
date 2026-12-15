# Robotsjekken (Cloudflare Turnstile)

Stopper roboter som lager falske kontoer. Supabase krever et engangsbevis
(`captchaToken`) når CAPTCHA er slått på. Det gjelder registrering, innlogging med
passord, glemt passord og ny kode. Google-innlogging og fornying av økter er unntatt.

- `src/lib/robotsjekk.ts`: nøkkelen, lastingen og logikken (testet i `robotsjekk.test.ts`).
- `src/components/Robotsjekk.tsx`: feltet i skjemaet. Synlig bare når eleven må krysse av.
- Nye kall til `signUp`, `signInWithPassword`, `signInWithOtp`, `resend` eller
  `resetPasswordForEmail` må sende med `captchaToken`.

## Slå på – rekkefølgen er viktig

1. Lag widgeten hos Cloudflare: modus **Managed**, vertsnavn `studer.no` og `localhost`.
2. Legg den offentlige nøkkelen (site key) i `TURNSTILE_NOKKEL`, og legg ut siden.
3. Vent til den nye utgaven er ute. Faner som var åpne fra før, må lastes på nytt.
4. Supabase → Authentication → Bot and Abuse Protection → Enable CAPTCHA protection:
   velg Turnstile og lim inn den **hemmelige** nøkkelen. Den skal aldri i repoet.

Slås CAPTCHA på før steg 2, kan ingen logge inn med e-post.

## Går noe galt

Slå av CAPTCHA i Supabase. Da virker skjemaene med en gang, uten ny utgave.

## Teste lokalt

Legg en av Cloudflares testnøkler i `.env.development.local` som
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`: `1x00000000000000000000AA` (går gjennom),
`2x00000000000000000000AB` (feiler), `3x00000000000000000000FF` (må krysse av).
