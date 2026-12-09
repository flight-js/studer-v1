// Gjør elevens filer klare for «notater» (se lib/egne.ts), i nettleseren:
// - Bilder (kamera eller kamerarull) krympes til høyst 1600 px og blir JPEG, så
//   opplastingen går fort også på mobilnett. Kameraets retning følges.
// - Word (.docx), PowerPoint (.pptx) og OpenDocument (.odt/.odp) pakkes ut her
//   og blir ren tekst – ingen ekstra bibliotek: ZIP-katalogen leses for hånd og
//   pakkes ut med DecompressionStream («deflate-raw»).
// - PDF sendes videre som den er (språkmodellen leser både tekst og skannede sider).
// - Tekstfiler (.txt, .md) leses som de er.

export const MAKS_BILDER = 8;
// Største fil eleven kan velge. Dokumenter og PDF sendes/leses som de er;
// bilder krympes til 1600 px før de sendes, så store kamerabilder er greit.
export const MAKS_FIL_MB = 10;
export const MAKS_BILDE_MB = 25;
const MB = 1024 * 1024;
export const MAKS_TEKST = 40_000;
const MAKS_SIDE = 1600;

export type Filtype = "kamera" | "bilde" | "pdf" | "docx" | "pptx" | "odt" | "tekst" | "limt-inn" | "lyd" | "lydfil";

export class Filfeil extends Error {}

// ---------------------------------------------------------------- Bilder

async function tegnBilde(fil: File): Promise<{ bilde: CanvasImageSource; b: number; h: number; lukk: () => void }> {
  try {
    const bmp = await createImageBitmap(fil, { imageOrientation: "from-image" });
    return { bilde: bmp, b: bmp.width, h: bmp.height, lukk: () => bmp.close() };
  } catch {
    // Eldre Safari: via et <img>.
    const url = URL.createObjectURL(fil);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return { bilde: img, b: img.naturalWidth, h: img.naturalHeight, lukk: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new Filfeil(
        `Kunne ikke lese bildet «${fil.name}». Bruk JPG eller PNG (på iPhone: Innstillinger → Kamera → Formater → Mest kompatibelt).`
      );
    }
  }
}

// Krymper bildet og gir en JPEG som data-URL.
export async function krympBilde(fil: File): Promise<string> {
  if (fil.size > MAKS_BILDE_MB * MB) {
    throw new Filfeil(`Bildet «${fil.name}» er for stort (over ${MAKS_BILDE_MB} MB). Ta bildet med lavere oppløsning, eller ta et skjermbilde av det.`);
  }
  const { bilde, b, h, lukk } = await tegnBilde(fil);
  try {
    const skala = Math.min(1, MAKS_SIDE / Math.max(b, h));
    const lerret = document.createElement("canvas");
    lerret.width = Math.max(1, Math.round(b * skala));
    lerret.height = Math.max(1, Math.round(h * skala));
    const ctx = lerret.getContext("2d");
    if (!ctx) throw new Filfeil("Nettleseren kunne ikke behandle bildet.");
    // Hvit bakgrunn, så gjennomsiktige PNG-er ikke blir svarte.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, lerret.width, lerret.height);
    ctx.drawImage(bilde, 0, 0, lerret.width, lerret.height);
    return lerret.toDataURL("image/jpeg", 0.82);
  } finally {
    lukk();
  }
}

// ---------------------------------------------------------------- ZIP

type Oppforing = { navn: string; metode: number; komprimert: number; lokal: number };

// Leser den sentrale katalogen i en ZIP-fil (slutten av fila).
function zipKatalog(data: DataView): Oppforing[] {
  let slutt = -1;
  for (let i = data.byteLength - 22; i >= Math.max(0, data.byteLength - 66_000); i--) {
    if (data.getUint32(i, true) === 0x06054b50) {
      slutt = i;
      break;
    }
  }
  if (slutt < 0) throw new Filfeil("Fila ser ikke ut som et Office-dokument.");
  const antall = data.getUint16(slutt + 10, true);
  let pos = data.getUint32(slutt + 16, true);
  const dekoder = new TextDecoder();
  const ut: Oppforing[] = [];
  for (let n = 0; n < antall && pos + 46 <= data.byteLength; n++) {
    if (data.getUint32(pos, true) !== 0x02014b50) break;
    const metode = data.getUint16(pos + 10, true);
    const komprimert = data.getUint32(pos + 20, true);
    const navnLengde = data.getUint16(pos + 28, true);
    const ekstra = data.getUint16(pos + 30, true);
    const kommentar = data.getUint16(pos + 32, true);
    const lokal = data.getUint32(pos + 42, true);
    const navn = dekoder.decode(new Uint8Array(data.buffer, data.byteOffset + pos + 46, navnLengde));
    ut.push({ navn, metode, komprimert, lokal });
    pos += 46 + navnLengde + ekstra + kommentar;
  }
  return ut;
}

async function zipFil(data: DataView, o: Oppforing): Promise<string> {
  const p = o.lokal;
  if (data.getUint32(p, true) !== 0x04034b50) throw new Filfeil("Dokumentet er skadet.");
  const start = p + 30 + data.getUint16(p + 26, true) + data.getUint16(p + 28, true);
  // Egen kopi (ArrayBuffer), så Blob godtar den.
  const bytes = new Uint8Array(data.buffer.slice(data.byteOffset + start, data.byteOffset + start + o.komprimert) as ArrayBuffer);
  if (o.metode === 0) return new TextDecoder().decode(bytes);
  if (o.metode !== 8) throw new Filfeil("Dokumentet bruker en komprimering som ikke støttes.");
  const strom = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return await new Response(strom).text();
}

const xml = (tekst: string) => new DOMParser().parseFromString(tekst, "application/xml");

// ---------------------------------------------------------------- Office

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
const T = "urn:oasis:names:tc:opendocument:xmlns:text:1.0";

// Word: ett avsnitt per <w:p>, med tabulator og linjeskift.
function wordTekst(dok: Document): string {
  return Array.from(dok.getElementsByTagNameNS(W, "p"))
    .map((p) => {
      let linje = "";
      const gaa = (n: Element) => {
        for (const barn of Array.from(n.children)) {
          if (barn.namespaceURI === W && barn.localName === "t") linje += barn.textContent ?? "";
          else if (barn.namespaceURI === W && barn.localName === "tab") linje += "\t";
          else if (barn.namespaceURI === W && (barn.localName === "br" || barn.localName === "cr")) linje += "\n";
          else if (!(barn.namespaceURI === W && barn.localName === "p")) gaa(barn);
        }
      };
      gaa(p);
      return linje.trim();
    })
    .filter(Boolean)
    .join("\n");
}

// PowerPoint og tegninger: ett avsnitt per <a:p>.
const tegneTekst = (dok: Document) =>
  Array.from(dok.getElementsByTagNameNS(A, "p"))
    .map((p) =>
      Array.from(p.getElementsByTagNameNS(A, "t"))
        .map((t) => t.textContent ?? "")
        .join("")
        .trim()
    )
    .filter(Boolean)
    .join("\n");

// OpenDocument: overskrifter og avsnitt i dokumentrekkefølge.
function odfTekst(dok: Document): string {
  const ut: string[] = [];
  const gaa = dok.createTreeWalker(dok, NodeFilter.SHOW_ELEMENT);
  for (let n = gaa.nextNode() as Element | null; n; n = gaa.nextNode() as Element | null) {
    if (n.namespaceURI === T && (n.localName === "h" || n.localName === "p")) {
      const tekst = (n.textContent ?? "").trim();
      if (tekst) ut.push(tekst);
    }
  }
  return ut.join("\n");
}

export async function lesOffice(fil: File, type: "docx" | "pptx" | "odt"): Promise<string> {
  const data = new DataView(await fil.arrayBuffer());
  const katalog = zipKatalog(data);
  const finn = (navn: string) => katalog.find((o) => o.navn === navn);
  if (type === "docx") {
    const dok = finn("word/document.xml");
    if (!dok) throw new Filfeil("Fant ikke teksten i Word-dokumentet.");
    return wordTekst(xml(await zipFil(data, dok)));
  }
  if (type === "pptx") {
    const lysbilder = katalog
      .filter((o) => /^ppt\/slides\/slide\d+\.xml$/.test(o.navn))
      .sort((a, b) => Number(a.navn.match(/\d+/)![0]) - Number(b.navn.match(/\d+/)![0]));
    if (!lysbilder.length) throw new Filfeil("Fant ingen lysbilder i presentasjonen.");
    const deler: string[] = [];
    for (const [i, o] of lysbilder.entries()) {
      const tekst = tegneTekst(xml(await zipFil(data, o)));
      if (tekst) deler.push(`Lysbilde ${i + 1}\n${tekst}`);
    }
    return deler.join("\n\n");
  }
  const innhold = finn("content.xml");
  if (!innhold) throw new Filfeil("Fant ikke teksten i dokumentet.");
  return odfTekst(xml(await zipFil(data, innhold)));
}

// ---------------------------------------------------------------- Én fil

export type LestFil =
  | { type: "pdf"; navn: string; data: string; storrelse: number }
  | { type: "docx" | "pptx" | "odt" | "tekst"; navn: string; tekst: string };

const lesDataUrl = (fil: File) =>
  new Promise<string>((ok, feil) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => feil(new Filfeil(`Kunne ikke lese «${fil.name}».`));
    r.readAsDataURL(fil);
  });

export function filtype(fil: File): LestFil["type"] | "bilde" | null {
  const navn = fil.name.toLowerCase();
  if (fil.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|gif)$/.test(navn)) return "bilde";
  if (fil.type === "application/pdf" || navn.endsWith(".pdf")) return "pdf";
  if (navn.endsWith(".docx")) return "docx";
  if (navn.endsWith(".pptx")) return "pptx";
  if (navn.endsWith(".odt") || navn.endsWith(".odp")) return "odt";
  if (fil.type.startsWith("text/") || /\.(txt|md|markdown)$/.test(navn)) return "tekst";
  return null;
}

export async function lesFil(fil: File): Promise<LestFil> {
  const type = filtype(fil);
  if (type && type !== "bilde" && fil.size > MAKS_FIL_MB * MB) {
    throw new Filfeil(
      `«${fil.name}» er for stor (over ${MAKS_FIL_MB} MB). Del den opp, lagre den uten bilder, eller ta bilde av sidene du trenger.`
    );
  }
  if (type === "pdf") {
    return { type, navn: fil.name, data: await lesDataUrl(fil), storrelse: fil.size };
  }
  if (type === "docx" || type === "pptx" || type === "odt") {
    const tekst = (await lesOffice(fil, type)).trim();
    if (!tekst) throw new Filfeil(`Fant ingen tekst i «${fil.name}».`);
    return { type, navn: fil.name, tekst };
  }
  if (type === "tekst") {
    const tekst = (await fil.text()).trim();
    if (!tekst) throw new Filfeil(`«${fil.name}» er tom.`);
    return { type, navn: fil.name, tekst };
  }
  if (/\.(doc|ppt|pages|key)$/i.test(fil.name)) {
    throw new Filfeil("Denne filtypen kan ikke leses. Lagre dokumentet som .docx eller PDF, og prøv igjen.");
  }
  throw new Filfeil(`«${fil.name}» kan ikke leses. Bruk bilder, PDF, Word, PowerPoint eller tekstfiler.`);
}
