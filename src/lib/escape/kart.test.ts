import { describe, expect, it } from "vitest";
import { finnSted, GRAV } from "./kart";

describe("finnSted", () => {
  it("skiller samme plass i ulike rom og finner siste plass", () => {
    expect(finnSted(GRAV, 1, 2)?.navn).toBe("løvesenga");
    expect(finnSted(GRAV, 2, 2)?.navn).toBe("brødkurvene");
    expect(finnSted(GRAV, 4, 5)?.navn).toBe("tjenerfigurene");
  });

  it("bruker plassnummeret selv om stedene ligger i en annen rekkefølge", () => {
    const rom = GRAV.rom[0];
    const kart = { ...GRAV, rom: [{ ...rom, steder: [...rom.steder].reverse() }] };
    expect(finnSted(kart, 1, 1)).toEqual(rom.steder[0]);
  });

  it.each([[0, 1], [5, 1], [1, 0], [1, 6]])("gir null for rom %i, plass %i", (rom, plass) => {
    expect(finnSted(GRAV, rom, plass)).toBeNull();
  });
});
