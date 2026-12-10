import type { MetadataRoute } from "next";
import { alleFag, fagSti, temaSti } from "@/lib/pensumsider";
import { NETTSTED } from "@/lib/seo";

export const dynamic = "force-static";

// Bare sidene som skal i Google (se indekser i lib/seo.ts), med de åpne
// pensumsidene for hvert fag og hvert tema.
export default function sitemap(): MetadataRoute.Sitemap {
  const bygget = new Date();
  const pensum = alleFag().flatMap((f) => [fagSti(f.id), ...f.temaer.map((t) => temaSti(f.id, t.id))]);
  const sider = ["/", "/pensum", ...pensum, "/registrer", "/logg-inn", "/hjelp", "/vilkar", "/personvern"];
  return sider.map((sti) => ({ url: `${NETTSTED}${sti}`, lastModified: bygget }));
}
