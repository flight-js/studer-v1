import { describe, expect, it } from "vitest";
import { fjaer } from "@/lib/fjaer";

const lag = (x: number, v = 0) => ({ x: Float32Array.of(x), v: Float32Array.of(v) });
const kjor = (s: { x: Float32Array; v: Float32Array }, mal: number, w: number, sek: number, hz: number) => {
  const spor: number[] = [];
  for (let i = 0; i < Math.round(sek * hz); i++) {
    fjaer(s.x, s.v, Float32Array.of(mal), w, 1 / hz);
    spor.push(s.x[0]);
  }
  return spor;
};

describe("fjaer", () => {
  it("er framme etter rundt 6 / w sekunder, uten å sprette forbi", () => {
    const spor = kjor(lag(0), 1, 6, 1, 60);
    expect(spor.at(-1)).toBeGreaterThan(0.98);
    expect(Math.max(...spor)).toBeLessThanOrEqual(1.0001);
  });

  it("gir samme bevegelse på 30, 60 og 120 bilder i sekundet", () => {
    const [a, b, c] = [30, 60, 120].map((hz) => kjor(lag(0), 1, 6, 0.5, hz).at(-1)!);
    expect(a).toBeCloseTo(b, 3);
    expect(c).toBeCloseTo(b, 3);
  });

  it("beholder farten når målet flyttes underveis", () => {
    const s = lag(0);
    kjor(s, 1, 6, 0.2, 60);
    const [for_, fart] = [s.x[0], s.v[0]];
    kjor(s, -1, 6, 1 / 60, 60);
    expect(fart).toBeGreaterThan(0);
    expect(s.x[0]).toBeGreaterThan(for_);
  });

  it("lar elementer som ikke er fri, ligge i ro", () => {
    const x = Float32Array.of(0, 0);
    fjaer(x, new Float32Array(2), Float32Array.of(1, 1), 6, 0.1, Uint8Array.of(0, 1));
    expect(x[0]).toBe(0);
    expect(x[1]).toBeGreaterThan(0);
  });
});
