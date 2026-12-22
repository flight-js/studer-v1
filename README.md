# Studer

Koden bak [studer.no](https://studer.no), en norsk øvingsapp for elever på 8.–10. trinn, videregående og påbygg.

Next.js (statisk eksport), React, Tailwind, Supabase og Vercel.

## Kom i gang

```bash
npm ci
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000). Appen går mot produksjonsdatabasen også lokalt, så en innlogget test skriver ekte rader.

## Sjekker

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm test
npm run test:sql
npm run content:check
npm run build
```

## Mer

- [AGENTS.md](AGENTS.md): regler, kodestil og arbeidsflyt. Les den før du endrer noe.
- [content/FREMDRIFT.md](content/FREMDRIFT.md): innholdet, læreplanene og hvordan et nytt fag lages.
- [docs/](docs): hvordan de enkelte funksjonene virker.
