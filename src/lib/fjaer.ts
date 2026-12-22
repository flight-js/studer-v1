// Kritisk dempet fjær: glir mykt mot målet uten å sprette, og beholder farten
// når målet flyttes midt i bevegelsen. Regnes ut eksakt, så bevegelsen blir lik
// uansett hvor mange bilder i sekundet skjermen viser.
//
// x er stedet, v farten og mal målet for hvert element. w sier hvor kvikk
// fjæra er: den er så å si framme etter rundt 6 / w sekunder. Bare elementer
// der fri er satt, flyttes. Svaret er hvor langt unna ro det tregeste er.
export function fjaer(
  x: Float32Array,
  v: Float32Array,
  mal: Float32Array,
  w: number,
  dt: number,
  fri?: Uint8Array,
): number {
  const e = Math.exp(-w * dt);
  let uro = 0;
  for (let i = 0; i < x.length; i++) {
    if (fri && !fri[i]) continue;
    const d = x[i] - mal[i];
    const t = (v[i] + w * d) * dt;
    x[i] = mal[i] + (d + t) * e;
    v[i] = (v[i] - w * t) * e;
    uro = Math.max(uro, Math.abs(x[i] - mal[i]), Math.abs(v[i]) / w);
  }
  return uro;
}
