import { describe, expect, it } from "vitest";
import { grense, lesForesporsel, lesHendelse, svar } from "../supabase/functions/_shared/http";

function post(body: string, type = "application/json", lengde?: number) {
  const headers = new Headers({ "Content-Type": type });
  if (lengde !== undefined) headers.set("Content-Length", String(lengde));
  return new Request("https://eksempel.invalid", { method: "POST", body, headers });
}

function kontrollerFeil(resultat: unknown, status: number) {
  expect(resultat).toBeInstanceOf(Response);
  const res = resultat as Response;
  expect(res.status).toBe(status);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
}

describe("HTTP-regler for Edge-funksjonene", () => {
  it("gir JSON-svar uten mellomlagring og beholder status og innhold", async () => {
    const res = svar(201, { lagret: true });
    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(await res.json()).toEqual({ lagret: true });
  });

  it("godtar tegnsett og teller UTF-8 i byte, også uten oppgitt lengde", async () => {
    const data = { fag: "Norsk på øya" };
    const tekst = JSON.stringify(data);
    const maks = new TextEncoder().encode(tekst).byteLength;
    expect(await lesForesporsel(post(tekst, "Application/JSON; charset=utf-8"), maks)).toEqual(data);
    kontrollerFeil(await lesForesporsel(post(tekst), maks - 1), 413);
  });

  it("stanser store opplastinger før lesing når lengden er kjent", async () => {
    const req = post("{}", "application/json", grense.notater + 1);
    kontrollerFeil(await lesForesporsel(req, grense.notater), 413);
    expect(req.bodyUsed).toBe(false);
  });

  it("teller summen av flere deler selv om oppgitt lengde er lav", async () => {
    const body = new ReadableStream({
      start(kontroll) {
        for (const del of ['{"a":', '123', '}']) kontroll.enqueue(new TextEncoder().encode(del));
        kontroll.close();
      },
    });
    const valg = {
      method: "POST", body, duplex: "half",
      headers: { "Content-Type": "application/json", "Content-Length": "5" },
    };
    kontrollerFeil(await lesForesporsel(new Request("https://eksempel.invalid", valg), 8), 413);
  });

  it.each(["", "null", "true", "[]", "42", '{"uferdig"'])("avviser ugyldig objekt %j", async (tekst) => {
    kontrollerFeil(await lesForesporsel(post(tekst), grense.liten), 400);
  });

  it("krever JSON fra klienten", async () => {
    kontrollerFeil(await lesForesporsel(post("{}", "text/plain"), grense.liten), 415);
  });

  it("gir plass til bildene, lyd og PDF med base64-tillegg", () => {
    expect(grense.vurder).toBeGreaterThan(3 * 3_000_000 + 40_000);
    expect(grense.notater).toBeGreaterThan(8 * 4_000_000 + 2 * 10 * 1024 * 1024 * 1.4 + 400_000);
  });

  it("beholder den nøyaktige teksten til signaturkontrollen uten å tolke JSON", async () => {
    const tekst = ' { "beløp": 1.00, "id" : "test" }\r\n';
    expect(await lesHendelse(post(tekst))).toBe(tekst);
    kontrollerFeil(await lesHendelse(post(tekst, "application/json", grense.stripe + 1)), 413);
  });
});
