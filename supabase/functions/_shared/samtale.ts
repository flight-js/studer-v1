// Deles av nettleseren og chat-funksjonen. Ingen miljøvariabler eller serverkode her.
export type Melding = { rolle: "bruker" | "assistent"; tekst: string };

export function samtaleutdrag(verdi: unknown): Melding[] {
  if (!Array.isArray(verdi)) return [];
  const utdrag: Melding[] = [];
  for (let i = verdi.length - 1; i >= 0 && utdrag.length < 10; i--) {
    const m = verdi[i];
    if (!m || (m.rolle !== "bruker" && m.rolle !== "assistent") || typeof m.tekst !== "string") continue;
    const tekst = m.tekst.trim().slice(0, 1500);
    if (tekst) utdrag.push({ rolle: m.rolle, tekst });
  }
  return utdrag.reverse();
}
