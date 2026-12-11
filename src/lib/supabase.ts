import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Den publiserbare nøkkelen er laget for å ligge i frontenden. Hva hver bruker
// får lese og skrive styres av RLS-reglene i supabase/migrations.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://sftkyswvnrdzisqambqv.supabase.co";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "sb_publishable_iSU-Jyhllkbb8zE2jvu0zQ_VmDqvcYe";

// Navnet økten lagres under i localStorage (samme som supabase-js sin standard).
// Forsiden bruker det til å se om noen er logget inn før siden tegnes.
export const oktNokkel = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;

// Økten lagres i localStorage (riktig for en statisk app). Vi bruker koder på
// e-post i stedet for lenker, så det finnes ingen token i adressen å lete etter.
export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

// «Husk meg» av: innloggingen skal forsvinne når nettleseren lukkes. Økten
// ligger fortsatt i localStorage (delt mellom fanene), men får et merke, og en
// informasjonskapsel uten utløpsdato viser at nettleseren ikke er startet på
// nytt siden. Når kaka er borte, sletter huskskript (først i <body>, før noe
// annet leser økten) innloggingen.
const MIDLERTIDIG = "studer-midlertidig";
const OKTKAKE = "studer-okt";

export function huskInnlogging(husk: boolean) {
  try {
    if (husk) {
      localStorage.removeItem(MIDLERTIDIG);
      document.cookie = `${OKTKAKE}=; Max-Age=0; Path=/; SameSite=Lax`;
    } else {
      localStorage.setItem(MIDLERTIDIG, "1");
      document.cookie = `${OKTKAKE}=1; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    }
  } catch {
    // Blokkert lagring: da blir det som før (husket).
  }
}

// Innlogging med Google går rett mellom Studer og Google, ikke via Supabase
// sin adresse – da står det «studer.no» hos Google. Google sender eleven
// tilbake til /innlogget med et ID-token etter #, og den siden gir tokenet til
// Supabase (signInWithIdToken). Klient-ID-en er offentlig. state hindrer at
// noen lurer inn et fremmed token; nonce binder tokenet til dette forsøket
// (Google får SHA-256 av den, Supabase får selve verdien og sjekker).
const GOOGLE_KLIENT = "775856144449-kj70slu3138fo0dnarcq4bi6cdsq8dog.apps.googleusercontent.com";
const GOOGLE_FORSOK = "studer-google";

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export async function loggInnMedGoogle(neste: string) {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
  const state = hex(crypto.getRandomValues(new Uint8Array(16)));
  const nonceHash = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce))));
  sessionStorage.setItem(GOOGLE_FORSOK, JSON.stringify({ nonce, state, neste }));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: GOOGLE_KLIENT,
    redirect_uri: `${location.origin}/innlogget`,
    response_type: "id_token",
    scope: "openid email profile",
    nonce: nonceHash,
    state,
    prompt: "select_account",
  }).toString();
  location.assign(url);
}

// Leses én gang på /innlogget og slettes med en gang.
export function hentGoogleForsok(): { nonce: string; state: string; neste: string } | null {
  try {
    const verdi = sessionStorage.getItem(GOOGLE_FORSOK);
    sessionStorage.removeItem(GOOGLE_FORSOK);
    return verdi ? JSON.parse(verdi) : null;
  } catch {
    return null;
  }
}

export const huskskript = `try{if(localStorage.getItem("${MIDLERTIDIG}")==="1"&&document.cookie.split("; ").indexOf("${OKTKAKE}=1")<0){localStorage.removeItem(${JSON.stringify(oktNokkel)});localStorage.removeItem("${MIDLERTIDIG}")}}catch(e){}`;
