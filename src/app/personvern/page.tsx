import Link from "next/link";
import { Avsnitt, Dokument } from "@/components/Dokument";
import { ALDERSGRENSE, KONTAKT_EPOST, PERSONVERN_OPPDATERT, driverTekst } from "@/lib/juridisk";
import { PROVEDAGER } from "@/lib/priser";
import { sideMetadata } from "@/lib/seo";

export const metadata = sideMetadata({
  tittel: "Personvernerklæring",
  googleTittel: "Personvernerklæring for Studer",
  beskrivelse: "Hvilke opplysninger Studer behandler om deg, hvorfor, hvem vi deler dem med, og hvordan du sletter kontoen din.",
  sti: "/personvern",
  indekser: true,
});

// Må stemme med det appen faktisk gjør. Endrer du noe om lagring, deling eller
// lagringstid (se supabase/migrations og supabase/functions), oppdater teksten
// og PERSONVERN_OPPDATERT i lib/juridisk.ts.
export default function Personvern() {
  const epost = <a href={`mailto:${KONTAKT_EPOST}`}>{KONTAKT_EPOST}</a>;
  return (
    <Dokument
      tittel="Personvernerklæring"
      oppdatert={PERSONVERN_OPPDATERT}
      kortFortalt={[
        "Vi samler bare inn det vi trenger for å gi deg konto, øvinger og abonnement.",
        "Vi selger aldri opplysninger om deg, og vi viser ikke reklame.",
        "Vi teller besøk på sidene uten cookies, og uten at det kan knyttes til deg.",
        <>
          Du kan slette kontoen din selv under <Link href="/konto" className="text-primary font-medium">Min konto</Link>. Da
          slettes nesten alt med en gang.
        </>,
        <>Har du spørsmål, skriv til {epost}.</>,
      ]}
    >
      <Avsnitt nr={1} tittel="Hvem som er ansvarlig">
        <p>
          Studer (studer.no) drives av {driverTekst()}. Vi er behandlingsansvarlige for personopplysningene som
          behandles når du bruker Studer. Du når oss på {epost}.
        </p>
      </Avsnitt>

      <Avsnitt nr={2} tittel="Hva vi behandler, og hvorfor">
        <p>
          <strong>Kontoen din.</strong> E-postadresse, fornavn, passord og når kontoen ble laget. Passordet lagres
          kryptert, så vi kan ikke se det. Logger du inn med Google, har du ikke passord hos oss. Da får vi navnet
          ditt, e-postadressen og en lenke til profilbildet fra Google, og det lagres sammen med kontoen. Vi viser
          bare fornavnet. Vi bruker dette for å logge deg inn og vise deg din egen fremdrift.
          Grunnlaget er avtalen med deg (personvernforordningen artikkel 6 nr. 1 bokstav b).
        </p>
        <p>
          <strong>Øving og fremdrift.</strong> Resultatene dine i flashcards, quiz og miniprøver, og når du øvde sist,
          så du kan se hvor langt du har kommet. Vi lagrer også hvilke kort og spørsmål du har svart på, hvor godt du
          kan dem, og når de skal repeteres. Grunnlaget er avtalen med deg.
        </p>
        <p>
          <strong>Poeng og konkurranse.</strong> Poengene du tjener og hva de kom fra, tidene dine i formelmatch,
          belønningene og kodene du har løst inn, rekke-frysene dine, merkene du har tjent, hva du har valgt å bruke
          (som tema og merker ved navnet), og skolen du har valgt. Grunnlaget er avtalen med deg. Skolen brukes i
          skolekonkurransen, som bare viser tall per skole, og bare for skoler med minst tre elever.
        </p>
        <p>
          <strong>Rangeringene.</strong> Du vises bare på rangeringene hvis du selv velger det, når du lager kontoen,
          når du velger skole på startsiden eller under Konto. Da kan andre innloggede elever se fornavnet ditt eller et kallenavn du velger, sammen
          med skolen, merkene ved navnet og poengene eller tidene dine – aldri e-posten din. Grunnlaget er samtykket
          ditt (artikkel 6 nr. 1 bokstav a), og elever fra 13 år kan samtykke selv. Du trekker samtykket når som helst
          ved å velge «Ikke vis meg» under Konto. Kallenavnet sjekkes automatisk for banneord og stygge ord før det
          lagres.
        </p>
        <p>
          <strong>Gaver til venner.</strong> Gir du en venn en gratis uke, lagrer vi e-postadressen du skriver, og
          sender vennen én e-post med fornavnet ditt. I e-posten står det hvem vi er, hvorfor vi har adressen og
          hvordan den slettes. Adressen brukes bare til å sende den e-posten og til å gi vennen
          uka hvis hen lager konto med den adressen – aldri til reklame. Når gaven er brukt eller har gått ut (etter 60
          dager), skjules adressen, så bare de to første bokstavene og domenet står igjen. Når vennen løser inn gaven,
          lagrer vi en kode laget av e-postadressen (ikke selve adressen), så hver person bare kan få én gave. Har du fått en slik e-post og
          vil at vi skal slette adressen med en gang, kan du skrive til oss. Grunnlaget er avtalen med den som gir
          gaven, og vår berettigede interesse i å levere gaven (artikkel 6 nr. 1 bokstav f).
        </p>
        <p>
          <strong>AI-hjelp og retting av skriveoppgaver.</strong> Det du skriver til AI-hjelpen, og svarene dine på
          skriveoppgavene i miniprøven (tekst og bilder du tar av svaret, for eksempel en utregning for hånd), sendes
          til OpenAI for å lage svar og retting. Et kallenavn du velger, sendes
          også til OpenAI for å sjekke at det ikke er støtende. Vi lagrer ikke samtalene, svarene eller bildene dine. Vi lagrer
          bare poengsummen fra miniprøven, hvor mange meldinger, rettinger og kallenavnsjekker du har brukt per
          dag, og når du har prøvd eller byttet kallenavn (bare tidspunktet, ikke navnet), slik at ingen kan
          misbruke tjenesten. Når du tar en miniprøve, lager KI nye oppgaver til deg ut fra temaet. Oppgavene,
          hvilket tema og nivå de gjelder, og om du har levert prøven, lagres med kontoen din i opptil 60 dager, slik
          at du får nye oppgaver neste gang og ikke får for mange nye prøver per dag. Grunnlaget er avtalen med deg, og for tellerne vår berettigede
          interesse i å hindre misbruk (artikkel 6 nr. 1 bokstav f). Ikke skriv personopplysninger, som fullt navn,
          telefonnummer eller helseopplysninger, til AI-hjelpen.
        </p>
        <p>
          <strong>Egne notater.</strong> Når du lager et tema av egne notater, sendes bildene, filene, lydopptaket eller
          teksten til OpenAI, som leser dem (og gjør talen i lydopptaket om til tekst) og lager øvingene. Bildene, filene
          og lyden lagres ikke hos oss. Vi lagrer teksten som ble lest av notatene og øvingene (flashcards, sammendrag, quiz og miniprøve), hva slags filer du lastet opp og
          fremdriften din, slik at du kan øve på temaet og få svarene rettet. Bare du kan se temaene dine. Vi teller
          også hvor mange temaer du lager, for å hindre misbruk. Grunnlaget er avtalen med deg, og for telleren vår
          berettigede interesse (artikkel 6 nr. 1 bokstav f). Ikke last opp personopplysninger om andre, som navn på
          medelever, eller noe som avslører helse.
        </p>
        <p>
          <strong>Abonnement og betaling.</strong> Hvilket abonnement du har, når det fornyes eller avsluttes, og en
          kunde-ID fra betalingsløsningen Stripe. Kortnummeret ditt håndteres av Stripe, og vi ser det aldri.
          Grunnlaget er avtalen med deg, og for regnskapet bokføringsloven (artikkel 6 nr. 1 bokstav c).
        </p>
        <p>
          <strong>Kontroll av prøveperioden.</strong> Hver person skal bare få én gratis prøveperiode på {PROVEDAGER}{" "}
          dager. Derfor lagrer vi en kryptografisk sjekksum av e-postadressen din og et kortfingeravtrykk fra Stripe.
          Kortfingeravtrykket er en kode som kjenner igjen samme kort, men som ikke er kortnummeret. Dette blir liggende
          også etter at kontoen er slettet, i inntil 2 år. Grunnlaget er vår berettigede interesse i å hindre misbruk av
          prøveperioden.
        </p>
        <p>
          <strong>Rapporter og forslag.</strong> Når du rapporterer et kort eller et spørsmål, eller sender oss et
          forslag, lagrer vi det sammen med kontoen din. Vi bruker det til å rette feil og gjøre Studer bedre.
          Grunnlaget er vår berettigede interesse i å forbedre tjenesten.
        </p>
        <p>
          <strong>E-post til oss.</strong> Det du skriver når du kontakter oss, bruker vi for å svare deg.
        </p>
        <p>
          <strong>Besøksstatistikk.</strong> Vi bruker Vercel Web Analytics for å se hvor mange som besøker sidene, og
          hvor folk faller fra. Da registreres hvilken side du besøkte, hvor du kom fra, omtrent hvor du er, og hva slags
          enhet og nettleser du bruker. Det brukes ingen cookies, og ingenting knyttes til kontoen din. Et besøk kjennes
          igjen med en kode som lages fra forespørselen og forkastes etter 24 timer. Grunnlaget er vår berettigede
          interesse i å forbedre tjenesten.
        </p>
        <p>
          <strong>Robotsjekk.</strong> Når du er på sidene for å lage konto, logge inn eller få nytt passord, sjekker
          Cloudflare Turnstile at du ikke er en robot. Da behandles IP-adressen din og tekniske opplysninger om
          nettleseren din. De brukes til å stoppe falske kontoer og annet misbruk, ikke til reklame. Grunnlaget er vår
          berettigede interesse i å holde tjenesten trygg (artikkel 6 nr. 1 bokstav f).
        </p>
        <p>
          <strong>Tekniske data.</strong> IP-adresse, nettlesertype og tidspunkter lagres en kort tid i serverloggene
          til leverandørene våre, for drift og sikkerhet. Grunnlaget er vår berettigede interesse i å holde tjenesten
          trygg og i gang.
        </p>
      </Avsnitt>

      <Avsnitt nr={3} tittel="Hvem vi deler opplysninger med">
        <p>
          Vi selger aldri opplysninger om deg. Vi bruker disse leverandørene, som behandler opplysninger på våre vegne
          etter en databehandleravtale:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong>: database, innlogging og serverfunksjoner. Serverne står i USA.
          </li>
          <li>
            <strong>Vercel</strong>: driften av nettsiden og besøksstatistikken.
          </li>
          <li>
            <strong>OpenAI</strong>: AI-hjelpen, rettingen av skriveoppgaver og lesingen av egne notater. OpenAI bruker ikke opplysningene til å
            trene modellene sine, og kan lagre dem i inntil 30 dager for å oppdage misbruk før de slettes.
          </li>
          <li>
            <strong>Cloudflare</strong>: robotsjekken (Turnstile) når du lager konto, logger inn eller får nytt passord.
            Cloudflare bruker også opplysningene til å gjøre robotsjekken bedre, og er da selv ansvarlig. Les mer i{" "}
            <a href="https://www.cloudflare.com/turnstile-privacy-policy/" rel="noopener noreferrer">
              Cloudflares personvernerklæring for Turnstile
            </a>
            .
          </li>
          <li>
            <strong>domene.no</strong>: e-posten vår, når du skriver til oss, og e-posten vi sender når noen gir en
            venn en gratis uke.
          </li>
        </ul>
        <p>
          <strong>Stripe</strong> håndterer betalingen og er selv ansvarlig for betalingsopplysningene. Les mer i{" "}
          <a href="https://stripe.com/no/privacy" rel="noopener noreferrer">
            Stripes personvernerklæring
          </a>
          .
        </p>
        <p>
          <strong>Google</strong> er selv ansvarlig for innloggingen når du velger «Fortsett med Google», og får da
          vite at du logger inn på Studer. Les mer i{" "}
          <a href="https://policies.google.com/privacy?hl=no" rel="noopener noreferrer">
            Googles personvernerklæring
          </a>
          .
        </p>
      </Avsnitt>

      <Avsnitt nr={4} tittel="Overføring ut av EØS">
        <p>
          Supabase, Vercel, OpenAI, Cloudflare og Stripe er amerikanske selskaper, og opplysninger kan bli lagret eller behandlet i
          USA. Overføringen skjer på grunnlag av EU-kommisjonens standard personvernbestemmelser (Standard Contractual
          Clauses) og/eller EU–US Data Privacy Framework, som skal sikre at opplysningene er like godt beskyttet som i
          Norge.
        </p>
      </Avsnitt>

      <Avsnitt nr={5} tittel="Hvor lenge vi lagrer">
        <ul>
          <li>
            <strong>Kontoen og alt som hører til den</strong> (profil, fremdrift, poeng, belønninger, rapporter og
            forslag): til du sletter kontoen. Da slettes det med en gang.
          </li>
          <li>
            <strong>Temaer laget av egne notater</strong>: til du sletter temaet eller kontoen. Et tema som ikke ble
            laget (for eksempel fordi bildene var uleselige), slettes etter en uke. Telleren for hvor mange temaer du har
            laget, slettes etter 60 dager.
          </li>
          <li>
            <strong>Tellerne for AI-bruk og kallenavnsjekk</strong>: slettes etter 90 dager.
          </li>
          <li>
            <strong>Tidspunktene for kallenavn</strong>: forsøk slettes etter et døgn, og bytter etter 30 dager.
          </li>
          <li>
            <strong>E-postadressen til en venn du har gitt en gave</strong>: skjules senest et døgn etter at gaven er
            brukt eller har gått ut (etter 60 dager).
          </li>
          <li>
            <strong>Kontrollen av prøveperioden</strong> (sjekksum og kortfingeravtrykk): slettes etter 2 år.
          </li>
          <li>
            <strong>Betalingsopplysninger hos Stripe</strong>: så lenge bokføringsloven krever, normalt 5 år.
          </li>
          <li>
            <strong>Serverlogger</strong>: noen dager.
          </li>
          <li>
            <strong>Besøksstatistikk</strong>: koden som kjenner igjen et besøk, forkastes etter 24 timer. Resten er samlet
            statistikk som ikke kan knyttes til deg.
          </li>
        </ul>
      </Avsnitt>

      <Avsnitt nr={6} tittel="Barn og unge">
        <p>
          Du må være minst {ALDERSGRENSE} år for å lage konto på Studer. Er du under 18 år, må en forelder eller foresatt
          godkjenne at du kjøper abonnement. Fordi de fleste som bruker Studer er unge, viser vi ingen på
          rangeringene før de har valgt det selv, og poengene kan aldri kjøpes for penger.
        </p>
      </Avsnitt>

      <Avsnitt nr={7} tittel="Informasjonskapsler og lagring i nettleseren">
        <p>
          Vi bruker ingen informasjonskapsler for sporing, reklame eller analyse. Innloggingen din lagres i nettleseren
          (lokal lagring), så du slipper å logge inn hver gang. Tar du bort haken ved «Husk meg» når du logger inn,
          lagrer vi også en informasjonskapsel som slettes når du lukker nettleseren, og da logges du ut. På
          betalingssiden bruker Stripe nødvendige informasjonskapsler for å hindre svindel.
        </p>
      </Avsnitt>

      <Avsnitt nr={8} tittel="Sikkerhet">
        <p>
          All trafikk til og fra Studer er kryptert (HTTPS). Hver bruker kan bare se sine egne opplysninger, og bare de
          som drifter Studer har tilgang til databasen.
        </p>
      </Avsnitt>

      <Avsnitt nr={9} tittel="Rettighetene dine">
        <p>Du har rett til å:</p>
        <ul>
          <li>få vite hvilke opplysninger vi har om deg (innsyn)</li>
          <li>få rettet feil</li>
          <li>få opplysningene slettet</li>
          <li>få en kopi av opplysningene i et vanlig filformat (dataportabilitet)</li>
          <li>protestere mot behandling vi gjør på grunnlag av berettiget interesse, og be om begrenset behandling</li>
        </ul>
        <p>
          Under <Link href="/konto">Min konto</Link> kan du selv endre fornavnet, bytte e-post og slette kontoen. For alt
          annet, skriv til {epost}. Vi svarer innen 30 dager.
        </p>
        <p>
          Mener du at vi behandler opplysningene dine i strid med loven, kan du klage til{" "}
          <a href="https://www.datatilsynet.no" rel="noopener noreferrer">
            Datatilsynet
          </a>
          .
        </p>
      </Avsnitt>

      <Avsnitt nr={10} tittel="Endringer">
        <p>
          Vi oppdaterer personvernerklæringen når vi endrer hvordan vi behandler opplysninger. Større endringer varsler vi
          om på e-post eller i Studer før de gjelder.
        </p>
      </Avsnitt>
    </Dokument>
  );
}
