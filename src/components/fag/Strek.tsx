// Hvor langt eleven er kommet i et fag, som en tynn strek. Uten noe begynt er
// den usynlig, men holder av plassen, så ingenting hopper når tallene kommer.
// Bare pynt: tallene står som tekst ved siden av.
export function Strek({ prosent, className = "" }: { prosent: number; className?: string }) {
  // Synlig med en gang man har begynt, og ikke full før alt er gjennomgått.
  const fylt = !prosent ? 0 : prosent >= 100 ? 1 : 0.04 + 0.92 * (prosent / 100);
  return (
    <span
      aria-hidden="true"
      data-strek={prosent ? "" : undefined}
      className={`fv-strek ${className}`}
      style={{ "--p": fylt.toFixed(3) } as React.CSSProperties}
    >
      <span />
    </span>
  );
}
