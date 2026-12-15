// Robotsjekken på skjemaene med e-post (Cloudflare Turnstile). Supabase krever et
// engangsbevis (captchaToken) for registrering, innlogging med passord, glemt
// passord og ny kode når CAPTCHA er slått på. Google-innlogging og fornying av
// økter er unntatt.
//
// Serveren avgjør: får vi ikke noe bevis (blokkert skript, treg forbindelse),
// sendes skjemaet likevel, og Supabase sier nei hvis CAPTCHA er på. Da kan koden
// ligge ute før CAPTCHA slås på, og CAPTCHA kan slås av igjen uten ny utgave.

// Nøkkelen er offentlig (site key). Den hemmelige ligger bare i Supabase.
// Tom nøkkel: ingenting lastes fra Cloudflare, og skjemaene virker som før.
export const TURNSTILE_NOKKEL = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAAGxMAIdgAYYP2gY9";

const SKRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// Så lenge venter vi på beviset. Må eleven krysse av i boksen, venter vi på det.
export const VENT_MS = 15_000;

export type Turnstile = {
  render: (boks: HTMLElement, valg: Record<string, unknown>) => string | null | undefined;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let lasting: Promise<Turnstile> | null = null;

function lastTurnstile(): Promise<Turnstile> {
  lasting ??= new Promise<Turnstile>((ferdig, avvis) => {
    const skript = document.createElement("script");
    skript.src = SKRIPT;
    skript.async = true;
    skript.onload = () => (window.turnstile ? ferdig(window.turnstile) : avvis(new Error("Turnstile mangler")));
    skript.onerror = () => {
      skript.remove();
      avvis(new Error("Turnstile lastet ikke"));
    };
    document.head.append(skript);
  }).catch((feil) => {
    lasting = null; // Neste forsøk får prøve på nytt.
    throw feil;
  });
  return lasting;
}

export type Sjekk = {
  start: () => Promise<void>;
  /** Et ubrukt bevis, eller undefined når vi ikke fikk noe. */
  hent: () => Promise<string | undefined>;
  stopp: () => void;
};

export function lagRobotsjekk({
  nokkel,
  boks,
  bredde,
  trengerTrykk,
  last = lastTurnstile,
}: {
  nokkel: string;
  boks: HTMLElement;
  /** Plassen i skjemaet, i piksler. */
  bredde: number;
  /** Kalles når eleven må krysse av i boksen, og når det er gjort. */
  trengerTrykk: (ja: boolean) => void;
  last?: () => Promise<Turnstile>;
}): Sjekk {
  let api: Turnstile | null = null;
  let id: string | null = null;
  let starter: Promise<void> | null = null;
  let bevis: string | undefined;
  // Et bevis kan bare brukes én gang, så etter bruk (og etter feil) må sjekken tas på nytt.
  let taPaNytt = false;
  let venter: ((bevis?: string) => void) | null = null;
  let klokke: ReturnType<typeof setTimeout> | undefined;
  let stoppet = false;
  let paaTrykk = false; // Boksen er framme, og vi venter på eleven.

  const svar = (verdi?: string) => {
    clearTimeout(klokke);
    const ferdig = venter;
    venter = null;
    ferdig?.(verdi);
  };
  const startKlokke = () => {
    clearTimeout(klokke);
    if (venter && !paaTrykk) klokke = setTimeout(() => svar(), VENT_MS);
  };
  const settTrykk = (ja: boolean) => {
    paaTrykk = ja;
    trengerTrykk(ja);
    startKlokke();
  };
  const feilet = () => {
    bevis = undefined;
    taPaNytt = true;
    settTrykk(false);
    svar();
    return true;
  };

  const start = () => {
    starter ??= last()
      .then((t) => {
        if (stoppet) return;
        api = t;
        id =
          t.render(boks, {
            sitekey: nokkel,
            theme: "dark",
            language: "nb",
            // Bredden på boksen er minst 300 px; på smalere skjermer brukes den lille.
            size: bredde < 300 ? "compact" : "flexible",
            appearance: "interaction-only",
            callback: (verdi: string) => {
              if (venter) {
                taPaNytt = true;
                svar(verdi);
              } else {
                taPaNytt = false;
                bevis = verdi;
              }
            },
            // Etter 5 minutter lager Turnstile et nytt bevis selv.
            "expired-callback": () => {
              bevis = undefined;
            },
            "error-callback": feilet,
            "unsupported-callback": feilet,
            "before-interactive-callback": () => settTrykk(true),
            "after-interactive-callback": () => settTrykk(false),
          }) ?? null;
        if (!id) throw new Error("Turnstile ble ikke tegnet");
      })
      .catch((feil) => {
        starter = null;
        throw feil;
      });
    return starter;
  };

  return {
    start,
    hent() {
      if (bevis) {
        const verdi = bevis;
        bevis = undefined;
        taPaNytt = true;
        return Promise.resolve(verdi);
      }
      const lofte = new Promise<string | undefined>((ferdig) => {
        venter = ferdig;
      });
      startKlokke();
      start().then(
        () => {
          if (stoppet || !taPaNytt || !api || !id) return;
          taPaNytt = false;
          api.reset(id);
        },
        () => svar(),
      );
      return lofte;
    },
    stopp() {
      stoppet = true;
      clearTimeout(klokke);
      venter = null;
      if (api && id) api.remove(id);
    },
  };
}
