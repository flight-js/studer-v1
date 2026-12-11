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

// Innlogging hos Google. Supabase sender eleven tilbake til /innlogget med
// økten etter # (implisitt flyt). Den siden lagrer økten selv, fordi
// detectSessionInUrl er av for resten av appen.
export type Leverandor = "google";

export function loggInnMed(leverandor: Leverandor, neste: string) {
  const til = new URL("/innlogget", location.origin);
  if (neste !== "/") til.searchParams.set("neste", neste);
  return supabase.auth.signInWithOAuth({ provider: leverandor, options: { redirectTo: til.toString() } });
}

export const huskskript = `try{if(localStorage.getItem("${MIDLERTIDIG}")==="1"&&document.cookie.split("; ").indexOf("${OKTKAKE}=1")<0){localStorage.removeItem(${JSON.stringify(oktNokkel)});localStorage.removeItem("${MIDLERTIDIG}")}}catch(e){}`;
