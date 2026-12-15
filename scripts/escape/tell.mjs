// Les bare lokalt pensum. Tell både mulige kort og forventet antall ved én
// tilfeldig trekning per lokale tema, etter prioriteringen i start_escape.
import { pensumRader } from "../lib/pensum-rader.mjs";

const navn = (s) => s.trim().toLowerCase();
const tall = () => ({ kort: 0, forklaring: 0, over14: 0 });
const alle = tall();
const trukket = tall();
let temaer = 0;

for (const fag of pensumRader().innhold) {
  for (const { tema, innhold, flashcards } of fag.temaer) {
    if (tema.slug === "repetisjon") continue; // Samme avgrensning som src/app/escape/page.tsx.
    const definert = new Set(innhold.begreper.filter((b) => b.hoyre.trim()).map((b) => navn(b.venstre)));
    const begreper = new Set(flashcards.map((k) => navn(k.begrep)));
    const formler = new Set(innhold.formler
      .filter((f) => f.navn?.trim() && f.venstre.trim() && f.hoyre.trim() && !begreper.has(navn(f.navn)))
      .map((f) => navn(f.navn)));
    const unike = new Map();
    for (const k of flashcards) {
      const minne = navn(k.begrep).replace(/\s+/g, " ");
      if (!unike.has(minne)) unike.set(minne, k);
    }
    const antallFormler = Math.min(formler.size, 4);
    if (unike.size + antallFormler < 8) continue;
    temaer++;
    let ledige = 20 - antallFormler;
    for (const kjerne of [true, false]) {
      const gruppe = [...unike.values()].filter((k) => k.kjerne === kjerne);
      if (!gruppe.length) continue;
      const andel = Math.min(1, ledige / gruppe.length);
      for (const k of gruppe) {
        alle.kort++;
        trukket.kort += andel;
        if (definert.has(navn(k.begrep))) continue;
        alle.forklaring++;
        trukket.forklaring += andel;
        if (k.forklaring.trim().split(/\s+/).length > 14) {
          alle.over14++;
          trukket.over14 += andel;
        }
      }
      ledige = Math.max(0, ledige - gruppe.length);
    }
  }
}
console.log("Spillbare temaer lokalt, inkludert utkast", temaer);
for (const k of Object.keys(trukket)) trukket[k] = Math.round(trukket[k]);
console.table({ alle, forventet: trukket });
