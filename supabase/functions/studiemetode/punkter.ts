// Deler et sammendrag i punkter som blurting-rettingen merker ett og ett:
// hvert punkt i en liste og hver setning i et avsnitt. Mellomtitler er med for
// å bygge opp teksten igjen hos eleven, men rettes ikke (nr = null).
// Sammendragene bruker samme lille Markdown-del som Sammendragtekst.tsx:
// «## » for mellomtitler, «- » for punktlister og **fet** for nøkkelbegreper.

export type Del = {
  nr: number | null;
  type: "tittel" | "avsnitt" | "punkt";
  // Deler med samme blokk hører til samme avsnitt eller liste.
  blokk: number;
  tekst: string;
};

// Et punktum etter disse er ikke slutten på en setning.
const FORKORTELSE = /(?:^|[\s(])(?:f\.eks|bl\.a|ca|nr|osv|dvs|mm|m\.m|m\.fl|kl|ev|evt|jf|pr|st|t\.o\.m|f\.o\.m|o\.l|e\.l)\.$/i;
const SETNINGSSLUTT = /[.!?](?:\*\*)?\s+(?=[«"(*]*[A-ZÆØÅ0-9])/g;

function setninger(tekst: string): string[] {
  const ut: string[] = [];
  let start = 0;
  for (const m of tekst.matchAll(SETNINGSSLUTT)) {
    const slutt = m.index! + m[0].trimEnd().length;
    const kandidat = tekst.slice(start, slutt).trim();
    if (FORKORTELSE.test(kandidat)) continue;
    ut.push(kandidat);
    start = m.index! + m[0].length;
  }
  const rest = tekst.slice(start).trim();
  if (rest) ut.push(rest);
  return ut;
}

export function delOpp(kilde: string): Del[] {
  const deler: Del[] = [];
  let nr = 0;
  let blokk = 0;
  let iListe = false;
  let avsnitt: string[] = [];

  const avsluttAvsnitt = () => {
    if (!avsnitt.length) return;
    for (const s of setninger(avsnitt.join(" "))) deler.push({ nr: ++nr, type: "avsnitt", blokk, tekst: s });
    avsnitt = [];
    blokk++;
  };
  const avsluttListe = () => {
    if (!iListe) return;
    iListe = false;
    blokk++;
  };

  for (const linje of kilde.split("\n")) {
    const l = linje.trim();
    if (!l) {
      avsluttAvsnitt();
      avsluttListe();
    } else if (l.startsWith("## ")) {
      avsluttAvsnitt();
      avsluttListe();
      deler.push({ nr: null, type: "tittel", blokk: blokk++, tekst: l.slice(3) });
    } else if (l.startsWith("- ")) {
      avsluttAvsnitt();
      iListe = true;
      deler.push({ nr: ++nr, type: "punkt", blokk, tekst: l.slice(2) });
    } else {
      avsluttListe();
      avsnitt.push(l);
    }
  }
  avsluttAvsnitt();
  return deler;
}

// Til språkmodellen: uten **fet**- og *kursiv*-markering.
export const renTekst = (s: string) => s.replace(/\*\*/g, "").replace(/(^|[\s(])\*([^*]+)\*/g, "$1$2");

// Finnes sitatet i elevens tekst? Store/små bokstaver og mellomrom teller ikke.
const normal = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
export const iTeksten = (tekst: string, sitat: string) => !!sitat.trim() && normal(tekst).includes(normal(sitat));
