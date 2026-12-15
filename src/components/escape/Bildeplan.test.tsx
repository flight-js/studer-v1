// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GRAV } from "@/lib/escape/kart";
import { Bildeplan } from "./Bildeplan";

const valg = {
  kart: GRAV,
  rom: 1,
  lampe: { rom: 1, plass: 1 },
  steder: [{ rom: 1, plass: 1 }],
  beskrivelse: "Inngangen",
  reserve: <p>Reservekart</p>,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("viser et ferdiglastet bilde og lar eleven snu før overgangen er ferdig", () => {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(756);
  vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockReturnValue("sted-1@1x.webp");
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const original = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = vi.fn(() => ({} as Animation));
  try {
    const { container } = render(<Bildeplan {...valg} />);
    const klar = () => container.querySelector("[data-klar=true]")?.getAttribute("data-vist");
    expect(klar()).toBe("sted-1");
    fireEvent.click(screen.getByRole("button", { name: "Vis hele rommet" }));
    expect(klar()).toBe("rom");
    expect(HTMLElement.prototype.animate).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Vis nærbilde" }));
    expect(klar()).toBe("sted-1");
  } finally {
    HTMLElement.prototype.animate = original;
  }
});

it("prøver WebP etter AVIF og viser reservekart ved feil i begge", () => {
  const { container } = render(<Bildeplan {...valg} />);
  const img = container.querySelector("img")!;
  Object.defineProperty(img, "currentSrc", { value: "sted-1@1x.avif" });
  fireEvent.error(img);
  expect(container.querySelector('source[type="image/avif"]')).toBeNull();
  fireEvent.error(img);
  expect(screen.getByText("Reservekart")).toBeTruthy();
});
