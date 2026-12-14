// Felles ikonsett – én strektykkelse (1.75) og runde ender overalt.

import { useId } from "react";

type IconProps = { size?: number; className?: string };

function Svg({
  size = 20,
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export const ChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 18l-6-6 6-6" />
  </Svg>
);

export const ChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 18l6-6-6-6" />
  </Svg>
);

export const ArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const Close = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const Plus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const Check = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 6L9 17l-5-5" />
  </Svg>
);

// Utvalg: tre streker som blir kortere (velg temaer).
export const Utvalg = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M7 12h10M10 17h4" />
  </Svg>
);

// Lyspære (tips).
export const Lyspare = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9.5 18h5M10.5 21h3" />
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4.9 1.1.9 1.8V16h5.2v-.3c0-.7.3-1.4.9-1.8A6 6 0 0 0 12 3z" />
  </Svg>
);

// To brikker med likhetstegn mellom (formelmatch).
export const Formel = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="6.5" width="7" height="11" rx="2" />
    <rect x="14.5" y="6.5" width="7" height="11" rx="2" />
    <path d="M11 10.5h2M11 13.5h2" />
  </Svg>
);

// Begrepmatch: et begrep (kort brikke) koblet til en forklaring (linjer).
export const Koble = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="8" width="7" height="8" rx="2" />
    <rect x="14.5" y="5" width="7" height="14" rx="2" />
    <path d="M9.5 12h5M17 9.5h2M17 12h2M17 14.5h1.5" />
  </Svg>
);

export const Repeat = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" />
  </Svg>
);

export const Cards = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="8" width="13" height="12" rx="2" />
    <path d="M8 8V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3" />
  </Svg>
);

export const Quiz = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h10M4 12h7M4 18h10" />
    <path d="M16 11.5l2 2 3.5-4" />
  </Svg>
);

export const Book = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
    <path d="M4 5.5v15" />
  </Svg>
);

// Vis og skjul passordet.
export const Oye = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const OyeAv = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C4 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.3-1.1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Svg>
);

// Åpen bok (et fag).
export const ApenBok = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 7c-1.6-1.6-4.2-2.2-8-2.2v13.4c3.8 0 6.4.6 8 2.2 1.6-1.6 4.2-2.2 8-2.2V4.8c-3.8 0-6.4.6-8 2.2z" />
    <path d="M12 7v13.4" />
  </Svg>
);

export const Timer = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" />
  </Svg>
);

export const Pen = (p: IconProps) => (
  <Svg {...p}>
    <path d="M16.5 4.5l3 3L8 19l-4 1 1-4L16.5 4.5zM14 7l3 3" />
  </Svg>
);

export const Chat = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4z" />
  </Svg>
);

export const Flag = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 21V4.5M5 4.5c2.5-1.5 5-1.5 7 0s4.5 1.5 7 0v9c-2.5 1.5-5 1.5-7 0s-4.5-1.5-7 0" />
  </Svg>
);

export const Instagram = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="3.75" />
    <circle cx="17.1" cy="6.9" r="1" fill="currentColor" stroke="none" />
  </Svg>
);

// TikTok-logoen er fylt, ikke strek (formen er fra Simple Icons, CC0).
// Skalert til samme høyde som Instagram-logoen (18,75 av 24 med streken).
export const TikTok = (p: IconProps) => (
  <Svg {...p}>
    <path
      transform="translate(2.625 2.625) scale(.78125)"
      fill="currentColor"
      stroke="none"
      d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"
    />
  </Svg>
);

export const ArrowUp = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Svg>
);

export const Lock = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);

export const Mindmap = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <circle cx="4.5" cy="5.5" r="1.75" />
    <circle cx="19.5" cy="5.5" r="1.75" />
    <circle cx="4.5" cy="18.5" r="1.75" />
    <circle cx="19.5" cy="18.5" r="1.75" />
    <path d="M9.7 10 5.8 6.7M14.3 10l3.9-3.3M9.7 14l-3.9 3.3M14.3 14l3.9 3.3" />
  </Svg>
);

// Forstørrelsesglass (finn i tankekartet).
export const Sok = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </Svg>
);

// Skriver med ark (skriv ut).
export const Skriver = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 8.5V3.5h10v5" />
    <rect x="3" y="8.5" width="18" height="8" rx="2" />
    <path d="M7 14h10v6.5H7z" />
  </Svg>
);

export const LogOut = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4H9M15 16l4-4-4-4M19 12H9" />
  </Svg>
);

export const Sun = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </Svg>
);

export const Moon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Svg>
);

export const Monitor = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8.5 20h7M12 16v4" />
  </Svg>
);

// Pokal: konkurranse og rangeringer.
export const Pokal = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
    <path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v4M9 20h6M10 17h4" />
  </Svg>
);

// Pyramide: merket for å komme seg ut av Faraoens grav (escape room).
export const Pyramide = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4L2.5 19.5h19z" />
    <path d="M12 4l3.5 15.5" />
  </Svg>
);

// Søyler under et tak: merket for å bygge mange huskepalasser.
export const Soyler = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 9h17L12 4z" />
    <path d="M6.5 9v9M10.5 9v9M13.5 9v9M17.5 9v9M3 20.5h18" />
  </Svg>
);

// Gave: belønninger som kan løses inn.
export const Gave = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="9" width="16" height="11" rx="1.5" />
    <path d="M3 9h18M12 9v11M12 9c-1.5-3-5-3.5-5-1.25C7 9 9.5 9 12 9zM12 9c1.5-3 5-3.5 5-1.25C17 9 14.5 9 12 9z" />
  </Svg>
);

// Flamme: rekker (riktige svar på rad). fylt: massiv, til merket i øvingene.
// Bred og midt i ruta, med en tunge på venstre side og (fylt) en lysere kjerne,
// så den leses som ild og ikke som en dråpe også i 12–14 px. Regnbueflammen
// (klassen flamme-regnbue, se flammefarge i Rekke.tsx) fylles med en ekte
// regnbue nedenfra og opp, som globals.css lar skifte farge.
export const Flamme = ({ fylt, className, ...p }: IconProps & { fylt?: boolean }) => {
  const id = useId();
  const regnbue = !!fylt && !!className?.split(" ").includes("flamme-regnbue");
  const farge = regnbue ? `url(#${id})` : "currentColor";
  return (
    <Svg {...p} className={className}>
      {regnbue && (
        <defs>
          <linearGradient id={id} x1="0.2" y1="1" x2="0.5" y2="0">
            <stop offset="0" stopColor="#e5383b" />
            <stop offset="0.3" stopColor="#f3722c" />
            <stop offset="0.52" stopColor="#2a9d5c" />
            <stop offset="0.75" stopColor="#2f6fe0" />
            <stop offset="1" stopColor="#8e44d8" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M12.5 1.75c1 3.45 4.4 5.35 5.9 8.35.55 1.1.85 2.5.85 4.15a7.25 7.25 0 0 1-14.5 0c0-3.05.55-5.55 1.5-7.75.75 2.1 1.85 3.4 3.25 4.1-.3-3.2.8-6.4 3-8.85z"
        fill={fylt ? farge : "none"}
        stroke={farge}
      />
      {fylt && (
        <path
          d="M12.3 11c.85 1.8 3.05 3.1 3.05 5.45a3.35 3.35 0 0 1-6.7 0c0-2.2 1.9-3.5 3.65-5.45z"
          fill="#fff"
          fillOpacity={0.4}
          stroke="none"
        />
      )}
    </Svg>
  );
};

// Stjerne: godt resultat, stjerner på øvingene i temaet. fylt: oppnådd.
export const Stjerne = ({ fylt, ...p }: IconProps & { fylt?: boolean }) => (
  <Svg {...p}>
    <path
      d="M12 2.5l2.47 6.1 6.57.46-5.05 4.24 1.59 6.39L12 16.2l-5.58 3.49 1.59-6.39-5.05-4.24 6.57-.46z"
      fill={fylt ? "currentColor" : "none"}
    />
  </Svg>
);

// Snøfnugg: rekke-frys, som holder dager på rad en dag eleven ikke øver.
export const Snofnugg = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" />
    <path d="M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4.2 10.1l3-.85-.8-3M19.8 13.9l-3 .85.8 3M4.2 13.9l3 .85-.8 3M19.8 10.1l-3-.85.8-3" />
  </Svg>
);

// Kalender: merket «En måned på rad».
export const Kalender = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" />
  </Svg>
);

// Lyn: merket «1000 kort».
export const Lyn = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" />
  </Svg>
);

// Fjær: merket «Fjærpenn ved navnet» (samme fjærpenn som i logoen).
export const Fjaer = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 4c-5.5.3-10.2 3.8-12 9.4L7 17l3.6-1C16.2 14.2 19.7 9.5 20 4z" />
    <path d="M4 20l9.5-9.5" />
  </Svg>
);

// Øv med egne notater (ta bilde, velg bilder, last opp fil, skriv inn).
export const Kamera = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.6-2.2h5.4L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
    <circle cx="12" cy="12.8" r="3.3" />
  </Svg>
);

export const Mikrofon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M8.5 20.5h7" />
  </Svg>
);

export const Stopp = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
  </Svg>
);

export const Bilde = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <circle cx="9" cy="9.5" r="1.6" />
    <path d="M20.5 15.5l-4.8-4.8L6 19.5" />
  </Svg>
);

export const Dokument = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z" />
    <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
  </Svg>
);

export const Soppel = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 7h15M10 4h4M6.5 7l.9 11.6A1.5 1.5 0 0 0 8.9 20h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 10.5v6M14 10.5v6" />
  </Svg>
);

export const Notater = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 3.5h9.5A1.5 1.5 0 0 1 19 5v12.5" />
    <rect x="5" y="6.5" width="11" height="14" rx="1.5" />
    <path d="M8 11h5M8 14.5h5" />
  </Svg>
);
