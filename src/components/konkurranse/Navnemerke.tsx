import { Book, Cards, Check, Fjaer, Flamme, Gave, Kalender, LogOut, Lyn, Lyspare, Pen, Pyramide, Soyler, Stjerne, Timer } from "@/components/icons";
import { KatanaMerke } from "@/components/konkurranse/KatanaMerke";
import { merkenavn } from "@/lib/merker";

// Merkene en elev viser ved navnet på rangeringene (opptil tre): kjøpte
// (belønninger av typen «ting», se lib/utseende.ts) i merkepenn-gult, og tjente
// (lib/merker.ts) i blått. Ukjente hoppes over.
//
// Størrelsen følger skriften (em), og merkene står i en egen boks ved siden av
// navnet – ikke inne i teksten som kuttes med «…» – så de aldri klippes.
type Ikon = (s?: number) => React.ReactNode;
const KJOPTE: Record<string, { navn: string; ikon: Ikon }> = {
  "merke-fjaer": { navn: "Fjærpenn", ikon: (s) => <Fjaer size={s} /> },
  "merke-lyspare": { navn: "Lyspære", ikon: (s) => <Lyspare size={s} /> },
  "merke-stjerne": { navn: "Stjerne", ikon: (s) => <Stjerne size={s} fylt /> },
};

// Eksklusive merker, laget for én bestemt elev (TING med eksklusiv i
// lib/utseende.ts). Hvert har sin egen tegning og sitt eget utseende i
// globals.css (klassen) – uten sirkel bak.
const EKSKLUSIVE: Record<string, { navn: string; ikon: Ikon; klasse: string }> = {
  "merke-katana": { navn: "Katana", ikon: (s) => <KatanaMerke size={s} />, klasse: "merke-katana" },
  // Teamet bak Studer (ungdomsbedriften): S-en og fjærpennen fra app-ikonet,
  // uten den mørke flaten (public/merke/studer-glyf.svg brukt som maske).
  // Mørkeblå i lys modus, hvit i mørk – fargen er --studer-merke i globals.css.
  "merke-studer": {
    navn: "Studer-teamet",
    ikon: (s) => <span className="studer-glyf" style={s ? { width: s, height: s } : undefined} />,
    klasse: "merke-studer",
  },
};

function kartikon(sti: string): Ikon {
  return function Kartikon(s) {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={sti} />
      </svg>
    );
  };
}

const TJENTE_IKONER: Record<string, Ikon> = {
  "merke-uke": (s) => <Flamme size={s} fylt />,
  "merke-maaned": (s) => <Kalender size={s} />,
  "merke-kort": (s) => <Cards size={s} />,
  "merke-tusen": (s) => <Lyn size={s} />,
  "merke-rekord": (s) => <Timer size={s} />,
  "merke-feilfri": (s) => <Check size={s} />,
  "merke-temaer": (s) => <Book size={s} />,
  "merke-prove": (s) => <Pen size={s} />,
  "merke-gave": (s) => <Gave size={s} />,
  "merke-flukt": (s) => <LogOut size={s} />,
  "merke-husker-alt": (s) => <Lyspare size={s} />,
  "merke-palassbygger": (s) => <Soyler size={s} />,
  "merke-tyven": kartikon("M4 2h16v20H4z M9 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M7 18c0-6 10-6 10 0Z"),
  "merke-1986": kartikon("M2 5h20v14H2z M7 14a3 3 0 1 1 0-6h10a3 3 0 1 1 0 6Z M7 11h.1m9.9 0h.1 M8 19l1-2h6l1 2"),
  "merke-gjest": kartikon("M3 8h14v4a7 7 0 0 1-14 0Z M17 9h2a3 3 0 0 1 0 6h-2 M2 22h17 M7 5V2m5 3V2"),
  "merke-grav": (s) => <Pyramide size={s} />,
};

// Ikonet for et merke (kjøpt eller tjent), uten ramme. Uten size bestemmer
// forelderen størrelsen med CSS.
export function Merkeikon({ merke, size }: { merke: string; size?: number }) {
  return <>{(KJOPTE[merke]?.ikon ?? EKSKLUSIVE[merke]?.ikon ?? TJENTE_IKONER[merke])?.(size) ?? null}</>;
}

const navnPaMerke = (merke: string) => KJOPTE[merke]?.navn ?? EKSKLUSIVE[merke]?.navn ?? merkenavn(merke);
// Fargen på sirkelen: gul for kjøpte, eget utseende for eksklusive, blå for tjente.
const merkeklasse = (merke: string) =>
  KJOPTE[merke] ? "bg-merke text-pa-merke" : (EKSKLUSIVE[merke]?.klasse ?? "bg-primary text-white");

export function Navnemerker({ merker, className = "" }: { merker?: string[] | null; className?: string }) {
  const liste = (merker ?? []).filter((m) => navnPaMerke(m)).slice(0, 3);
  if (!liste.length) return null;
  return (
    <span className={`ml-[0.4em] inline-flex shrink-0 items-center gap-[0.2em] align-[-0.28em] ${className}`}>
      {liste.map((m) => (
        <span
          key={m}
          role="img"
          aria-label={`merke: ${navnPaMerke(m)}`}
          title={navnPaMerke(m) ?? undefined}
          className={`inline-flex size-[1.3em] items-center justify-center rounded-full [&_svg]:size-[0.74em] ${merkeklasse(m)}`}
        >
          <Merkeikon merke={m} />
        </span>
      ))}
    </span>
  );
}
