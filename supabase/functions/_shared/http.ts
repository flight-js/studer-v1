// Felles HTTP-regler for Edge-funksjonene. Innlogging, tilgang og kontroll
// av enkeltfelter ligger fortsatt i hver funksjon.
export const svarfelt = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function svar(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { ...svarfelt, ...cors } });
}

const MiB = 1024 * 1024;
export const grense = {
  liten: 16 * 1024,
  tekst: 128 * 1024,
  // Tre bilder à 3 millioner tegn, med plass til tekst og JSON.
  vurder: 10 * MiB,
  // Åtte bilder à 4 millioner tegn, lyd og PDF à 10 MiB i base64.
  notater: 60 * MiB,
  stripe: 2 * MiB,
};

class ForStor extends Error {}

// Stol ikke bare på Content-Length. Tell også bytene som faktisk kommer,
// og stans strømmen før hele innholdet blir gjort om til tekst.
async function lesTekst(req: Request, maks: number): Promise<string> {
  if (Number(req.headers.get("Content-Length")) > maks) throw new ForStor();
  if (!req.body) return "";
  let antall = 0;
  const grensekontroll = new TransformStream<Uint8Array, Uint8Array>({
    transform(del, kontroll) {
      antall += del.byteLength;
      if (antall > maks) throw new ForStor();
      kontroll.enqueue(del);
    },
  });
  return new Response(req.body.pipeThrough(grensekontroll)).text();
}

export async function lesForesporsel(req: Request, maks: number): Promise<Record<string, unknown> | Response> {
  const type = req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return svar(415, { feil: "ugyldig" });
  try {
    const data: unknown = JSON.parse(await lesTekst(req, maks));
    if (data && typeof data === "object" && !Array.isArray(data)) return data as Record<string, unknown>;
  } catch (e) {
    if (e instanceof ForStor) return svar(413, { feil: "for-stor" });
  }
  return svar(400, { feil: "ugyldig" });
}

// Stripe kontrollerer signaturen mot den opprinnelige teksten. Verken
// JSON-tolking eller formatering skal skje før den kontrollen.
export async function lesHendelse(req: Request): Promise<string | Response> {
  try {
    return await lesTekst(req, grense.stripe);
  } catch (e) {
    return new Response("Ugyldig hendelse", { status: e instanceof ForStor ? 413 : 400, headers: svarfelt });
  }
}
