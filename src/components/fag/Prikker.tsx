// Én prikk er ett tema, som i «Finn faget ditt» på forsiden. Den fylles nedenfra
// etter hvert som eleven øver. Bare pynt: tallene står som tekst ved siden av.
export function Prikk({ prosent, stor = false, className = "" }: { prosent: number; stor?: boolean; className?: string }) {
  // Synlig med en gang man har begynt, og tydelig ikke full før alt er gjennomgått.
  const fylt = !prosent ? 0 : prosent >= 100 ? 1 : 0.24 + 0.54 * (prosent / 100);
  return (
    <span
      aria-hidden="true"
      data-begynt={prosent ? "" : undefined}
      className={`fv-prikk ${stor ? "fv-prikk-stor" : ""} ${className}`}
      style={{ "--p": fylt.toFixed(3) } as React.CSSProperties}
    />
  );
}

// Så mange i bredden at radene blir omtrent like lange, og ingen prikk står alene.
const iBredden = (antall: number, maks: number) => Math.ceil(antall / Math.max(1, Math.ceil(antall / maks)));

export function Prikkrad({ prosenter }: { prosenter: number[] }) {
  if (!prosenter.length) return null;
  const n = prosenter.length;
  return (
    <span
      aria-hidden="true"
      className="fv-prikkrad"
      style={{ "--smal": iBredden(n, 12), "--bred": iBredden(n, 20) } as React.CSSProperties}
    >
      {prosenter.map((p, i) => (
        <Prikk key={i} prosent={p} />
      ))}
    </span>
  );
}
