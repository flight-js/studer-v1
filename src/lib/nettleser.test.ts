import { describe, expect, it } from "vitest";
import vercel from "../../vercel.json";

const regler = vercel.headers.filter((regel) => regel.source === "/(.*)" && !regel.has);
const felt = new Headers(regler.flatMap((regel) => regel.headers.map(({ key, value }): [string, string] => [key, value])));

describe("Nettleserregler for den statiske eksporten", () => {
  it("gjelder på alle verter og sider", () => {
    const direktiver = felt.get("Content-Security-Policy")?.split(";").map((s) => s.trim());
    expect(direktiver).toEqual(expect.arrayContaining([
      "frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "script-src-attr 'none'",
    ]));
    expect(felt.get("X-Frame-Options")).toBe("DENY");
    expect(felt.get("X-Content-Type-Options")).toBe("nosniff");
    expect(felt.get("Referrer-Policy")).toBe("strict-origin");
  });

  it("beholder støtte for mikrofon og kamera på selve siden", () => {
    const regler = felt.get("Permissions-Policy")?.split(",").map((s) => s.trim());
    expect(regler).toEqual(expect.arrayContaining(["microphone=(self)", "camera=(self)", "geolocation=()"]));
  });

  it("reserverer noindex for forhåndsvisninger", () => {
    expect(felt.has("X-Robots-Tag")).toBe(false);
    expect(vercel.headers.some((regel) => regel.has?.some((vilkar) => vilkar.type === "host") &&
      regel.headers.some(({ key, value }) => key === "X-Robots-Tag" && value === "noindex"))).toBe(true);
  });
});
