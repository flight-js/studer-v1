import { expect, it, vi } from "vitest";
import { formaterTid } from "./konkurranse";

vi.mock("./supabase", () => ({ supabase: {} }));

it.each([
  [0, "0,0 s"],
  [49, "0,0 s"],
  [50, "0,1 s"],
  [12_340, "12,3 s"],
  [59_960, "60,0 s"],
  [1_234_500, "1\u00a0234,5 s"],
] as const)("formaterTid viser %i ms som %s", (ms, tekst) => {
  expect(formaterTid(ms)).toBe(tekst);
});
