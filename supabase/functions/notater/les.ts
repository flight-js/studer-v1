// Lesingen av bilder og PDF i «notater» (se index.ts), uten noe som er bundet
// til Deno, så den kan testes (scripts/notater-les.test.ts).
//
// Lange notater deles i bolker som skrives av samtidig. Én avskrift av 13
// boksider er rundt 12 000 tokens: for langt for ett svar innenfor tidsgrensen.

export const BILDER_PER_BOLK = 3;
export const SIDER_PER_BOLK = 4;
export const MAKS_BOLKER = 8;

export type Pdf = { navn: string; data: string };
type Del = Record<string, unknown>;

// Antall sider i en PDF (data-URL), eller null når det ikke kan leses rett ut:
// nyere PDF-er kan ha sidelista komprimert.
export function antallSider(dataUrl: string): number | null {
  let binar: string;
  try {
    binar = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  } catch {
    return null;
  }
  const sider = binar.match(/\/Type\s*\/Page(?![A-Za-z])/g)?.length ?? 0;
  return sider > 0 && !/\/ObjStm\b/.test(binar) ? sider : null;
}

// Bolkene det skal skrives av, i rekkefølge. Hver bolk er innholdet i ett kall.
export function lesebolker(bilder: string[], pdf: Pdf | null): Del[][] {
  const bolker: Del[][] = [];
  for (let i = 0; i < bilder.length; i += BILDER_PER_BOLK) {
    const del = bilder.slice(i, i + BILDER_PER_BOLK);
    bolker.push([
      {
        type: "text",
        text:
          bilder.length > BILDER_PER_BOLK
            ? `Her er bilde ${i + 1}–${i + del.length} av ${bilder.length} av notatene, i rekkefølge. Skriv av alle.`
            : `Her er notatene${del.length > 1 ? ` (${del.length} bilder, i rekkefølge)` : ""}.`,
      },
      ...del.map((url) => ({ type: "image_url", image_url: { url, detail: "high" } })),
    ]);
  }
  if (pdf) {
    const fil = { type: "file", file: { filename: pdf.navn, file_data: pdf.data } };
    const sider = antallSider(pdf.data);
    if (!sider || sider <= SIDER_PER_BOLK) {
      bolker.push([{ type: "text", text: "Her er notatene." }, fil]);
    } else {
      // Veldig lange PDF-er får større bolker i stedet for flere kall.
      const per = Math.max(SIDER_PER_BOLK, Math.ceil(sider / MAKS_BOLKER));
      for (let fra = 1; fra <= sider; fra += per) {
        const til = Math.min(sider, fra + per - 1);
        bolker.push([
          fil,
          {
            type: "text",
            text: `PDF-en har ${sider} sider. Skriv av bare ${
              fra === til ? `side ${fra}` : `side ${fra} til ${til}`
            }. Tell sidene i fila fra 1, ikke sidetallene som er trykt på dem. Resten skrives av for seg.`,
          },
        ]);
      }
    }
  }
  return bolker;
}

export type KiSvar = { tekst: string; avkortet: boolean };

// Spør modellen, og prøver én gang til uten resonnering hvis svaret ble kuttet.
// Modellen kan bruke hele grensen på å tenke og levere et tomt svar. Det er vår
// feil, ikke et tegn på at notatene er tomme, så det skal aldri gå stille forbi.
export async function sporTrygt(
  kall: (resonnering: string, tid: number) => Promise<KiSvar>,
  opts: { resonnering: string; frist: number; heltSvar: boolean; na?: () => number }
): Promise<string> {
  const na = opts.na ?? Date.now;
  let resonnering = opts.resonnering;
  for (;;) {
    const tid = opts.frist - na();
    if (tid < 5000) throw new Error("tiden er ute");
    const { tekst, avkortet } = await kall(resonnering, tid);
    if (!avkortet) return tekst;
    // En avskrift som mangler slutten, er bedre enn ingen. Halv JSON kan ikke brukes.
    if (resonnering === "none" && tekst.trim() && !opts.heltSvar) return tekst;
    if (resonnering === "none") throw new Error("svaret ble kuttet");
    resonnering = "none";
  }
}

const bareTegn = (tekst: string) => tekst.replace(/\[uleselig\]|\[Figur:[^\]]*\]|\s/g, "").length;
export const nestenTomt = (notater: string) => bareTegn(notater) < 40;
