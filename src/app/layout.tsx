import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Statistikk } from "@/components/Statistikk";
import { PremiumTema } from "@/components/PremiumTema";
import { Nyheter } from "@/components/Nyheter";
import { Poengvarsel } from "@/components/Poengvarsel";
import { Oktvaktlag } from "@/components/metoder/Oktvaktlag";
import { Pomodorolag } from "@/components/metoder/Pomodorolag";
import { AuthProvider } from "@/lib/auth";
import { huskskript, oktNokkel } from "@/lib/supabase";
import { premiumskript, temaskript } from "@/lib/temaskript";
import { BESKRIVELSE, DELING, NAVN, NETTSTED, TITTEL, TITTELMAL } from "@/lib/seo";

// Skriftene lastes ned ved bygging og serveres fra studer.no, så siden ikke
// venter på Google Fonts før den vises.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-fraunces",
  display: "swap",
});
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});
// Tegnene Fraunces og Instrument Sans mangler. Uten disse tok maskinen dem fra
// en skrift den selv har, og på Mac ga det store mellomrom (c₁ · V₁, aᵐ · aⁿ).
// - tegn-serif/tegn-sans: math-delen av Noto Serif og Roboto (hevet og senket
//   skrift, greske bokstaver, piler og mattetegn).
// - tegn-*-ext: Noto Serif og Noto Sans skåret ned med fontTools til hevede
//   bokstaver (ᵐ ˣ ᵢ), pinyin med hake (ǎ ǐ) og lydskrift (ɪ ʃ).
// Alle er fra Google Fonts (OFL). unicode-range tar bare med tegn Fraunces og
// Instrument Sans ikke har, så filene lastes bare på sider som bruker dem og
// tar aldri over vanlig tekst.
const tegnSerif = localFont({
  src: "./fonts/tegn-serif.woff2",
  weight: "100 900",
  variable: "--font-tegn-serif",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+391-3A1,U+3A3-3A9,U+3B1-3C9,U+3D1,U+3D5-3D6,U+3F0-3F1,U+3F4-3F5,U+2070-2071,U+2074-209F,U+20D0-20DC,U+20E1,U+20E5-20EF,U+2100-2112,U+2114-2115,U+2117-2121,U+2123-214F,U+2190,U+2192,U+2194-21AE,U+21B0-21E5,U+21F1-21F2,U+21F4-2211,U+2213-2214,U+2216-22FF,U+2308-230B,U+2310,U+2319,U+231C-2321,U+2336-237A,U+237C,U+2395,U+239B-23B7,U+23D0,U+23DC-23E1,U+25AF,U+25B3,U+25B7,U+25BD,U+25C1,U+25CA,U+25CC,U+27C0-27FF,U+2900-2AFF" }],
});
const tegnSans = localFont({
  src: "./fonts/tegn-sans.woff2",
  weight: "100 900",
  variable: "--font-tegn-sans",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+391-3A1,U+3A3-3A9,U+3B1-3C9,U+3D1,U+3D5-3D6,U+3F0-3F1,U+3F4-3F5,U+2070-2071,U+2074-209F,U+20D0-20DC,U+20E1,U+20E5-20EF,U+2100-2112,U+2114-2115,U+2117-2121,U+2123-214F,U+2190,U+2192,U+2194-21AE,U+21B0-21E5,U+21F1-21F2,U+21F4-2211,U+2213-2214,U+2216-22FF,U+2308-230B,U+2310,U+2319,U+231C-2321,U+2336-237A,U+237C,U+2395,U+239B-23B7,U+23D0,U+23DC-23E1,U+25AF,U+25B3,U+25B7,U+25BD,U+25C1,U+25CA,U+25CC,U+27C0-27FF,U+2900-2AFF" }],
});
const tegnSerifExt = localFont({
  src: "./fonts/tegn-serif-ext.woff2",
  weight: "100 900",
  variable: "--font-tegn-serif-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+1CD-1DC,U+250-2BA,U+2BD-2C5,U+2C8,U+2CC-2D7,U+2DE-2FF,U+1D2C-1D6A,U+1D78,U+1D9B-1DBF" }],
});
const tegnSansExt = localFont({
  src: "./fonts/tegn-sans-ext.woff2",
  weight: "100 900",
  variable: "--font-tegn-sans-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+1CD-1DC,U+250-2BA,U+2BD-2C5,U+2C8,U+2CC-2D7,U+2DE-2FF,U+1D2C-1D6A,U+1D78,U+1D9B-1DBF" }],
});

export const metadata: Metadata = {
  metadataBase: new URL(NETTSTED),
  applicationName: NAVN,
  title: {
    default: TITTEL,
    template: TITTELMAL,
  },
  description: BESKRIVELSE,
  openGraph: { ...DELING, title: TITTEL, description: BESKRIVELSE },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#131418" },
    { color: "#f7f4ee" },
  ],
};

// Kjøres før forsiden tegnes: skjul markedssiden hvis det finnes en lagret
// økt (se Startside i components/Forside.tsx), og skjul heroens lampe til
// introen starter – men bare når bevegelse er tillatt (se .fs-intro i
// globals.css). Ligger her og ikke i app/page.tsx fordi rot-layouten bare
// hydreres én gang; et skript i siden ville blitt laget på nytt av React ved
// navigering, og da kjøres det aldri.
const forhandsskript = `try{if(location.pathname==="/"){if(localStorage.getItem(${JSON.stringify(oktNokkel)}))document.documentElement.classList.add("har-okt");if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("fs-intro")}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nb"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${instrumentSans.variable} ${tegnSerif.variable} ${tegnSans.variable} ${tegnSerifExt.variable} ${tegnSansExt.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <script dangerouslySetInnerHTML={{ __html: huskskript + temaskript + forhandsskript + premiumskript(oktNokkel) }} />
        <a
          href="#innhold"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:bg-foreground focus:text-background focus:px-4 focus:py-2.5 focus:rounded-lg focus:text-sm focus:font-semibold"
        >
          Hopp til innhold
        </a>
        <AuthProvider>
          {children}
          <Poengvarsel />
          <Nyheter />
          <Pomodorolag />
          <Oktvaktlag />
          <PremiumTema />
        </AuthProvider>
        <Statistikk />
      </body>
    </html>
  );
}
