// Regnestykkene bak fagsiden (app/fag): hvor langt eleven er kommet i et fag,
// og hvilket tema som passer å ta nå.

import { prosentGjennomgatt, REPETISJON, type Fremdrift } from "./pensum";

type Tema = { id: string; slug: string };
type Alle = Record<string, Fremdrift> | undefined;

// Lange fagnavn får myke bindestreker, så de brytes riktig i store bokstaver og
// smale spalter. (Chrome kan ikke orddele norsk selv.) Tallet til slutt («Kjemi 1»)
// henger sammen med ordet foran.
const DELES = ["fordypning", "valg", "kunnskap", "teknologi", "lære", "antropologi", "rettigheter", "føring", "skap", "utvikling", "økonomi", "styring"];
const MYK = "\u00ad";
export const delbart = (navn: string) =>
  navn
    .split(" ")
    .map((ord) => {
      const slutt = ord.length < 12 ? undefined : DELES.find((d) => ord.endsWith(d) && ord.length - d.length > 3);
      return slutt ? ord.slice(0, -slutt.length) + MYK + slutt : ord;
    })
    .join(" ")
    .replace(/ (\d+)$/, "\u00a0$1");

// Antall temaer eleven har begynt på, og snittet for hele faget. Repetisjonen
// er ikke et eget tema i pensum, så den teller ikke i snittet.
export function status(temaer: Tema[], fremdrift: Alle) {
  const pst = temaer.map((t) => prosentGjennomgatt(fremdrift?.[t.id]));
  const vanlige = pst.filter((_, i) => temaer[i].slug !== REPETISJON);
  return {
    iGang: pst.filter((p) => p > 0).length,
    prosent: vanlige.length ? Math.round(vanlige.reduce((s, p) => s + p, 0) / vanlige.length) : 0,
  };
}

// Fagene slik de står på kortet: de eleven har begynt på først, med det som ble
// øvd på sist øverst. Resten i samme rekkefølge som i katalogen.
export function begyntForst<F extends { id: string }>(fag: F[], temaer: Record<string, Tema[]> | undefined, fremdrift: Alle): F[] {
  const sist = new Map(
    fag.map((f) => [
      f.id,
      (temaer?.[f.id] ?? [])
        .flatMap((t) => (prosentGjennomgatt(fremdrift?.[t.id]) > 0 ? Object.values(fremdrift?.[t.id] ?? {}) : []))
        .reduce((nyest, r) => (r.sistOvd > nyest ? r.sistOvd : nyest), ""),
    ]),
  );
  return [...fag].sort((a, b) => sist.get(b.id)!.localeCompare(sist.get(a.id)!));
}

// Under dette er det mest å hente på å fortsette med det samme temaet.
const NOK = 60;

export type Neste<T> = { tema: T; hvorfor: "start" | "fortsett" | "neste" };

// Temaet knappen øverst på fagsiden foreslår: det eleven øvde på sist, til det
// sitter noenlunde. Så det første etter det som ikke er begynt på, og til slutt
// det eleven har kommet kortest i. null når alt er gjennomgått.
export function nesteTema<T extends Tema>(temaer: T[], fremdrift: Alle): Neste<T> | null {
  const vanlige = temaer.filter((t) => t.slug !== REPETISJON);
  const prosent = (t: T) => prosentGjennomgatt(fremdrift?.[t.id]);
  const dato = (t: T) =>
    Object.values(fremdrift?.[t.id] ?? {}).reduce((sist, r) => (r.sistOvd > sist ? r.sistOvd : sist), "");
  const ovd = vanlige.filter((t) => prosent(t) > 0);
  if (!ovd.length) return vanlige.length ? { tema: vanlige[0], hvorfor: "start" } : null;

  const sist = ovd.reduce((a, b) => (dato(b) > dato(a) ? b : a));
  if (prosent(sist) < NOK) return { tema: sist, hvorfor: "fortsett" };

  const urort = vanlige.filter((t) => prosent(t) === 0);
  const etter = urort.find((t) => vanlige.indexOf(t) > vanlige.indexOf(sist)) ?? urort[0];
  if (etter) return { tema: etter, hvorfor: "neste" };

  const kortest = vanlige.reduce((a, b) => (prosent(b) < prosent(a) ? b : a));
  return prosent(kortest) < 100 ? { tema: kortest, hvorfor: "fortsett" } : null;
}
