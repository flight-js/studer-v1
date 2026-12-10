import Link from "next/link";
import { AppBar } from "@/components/AppBar";
import { Bunnlenker } from "@/components/Bunnlenker";
import { ChevronRight } from "@/components/icons";
import { NETTSTED } from "@/lib/seo";

export type Smule = { navn: string; sti: string };

// Rammen rundt de åpne pensumsidene: topplinje, brødsmuler (også som
// strukturerte data, så Google kan vise stien i søkeresultatet) og bunnlenker.
export function Pensumramme({
  tilbake,
  smuler,
  data,
  children,
}: {
  tilbake: Smule;
  smuler: Smule[];
  data?: Record<string, unknown>[];
  children: React.ReactNode;
}) {
  const graf = [
    {
      "@type": "BreadcrumbList",
      itemListElement: smuler.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: s.navn,
        item: `${NETTSTED}${s.sti}`,
      })),
    },
    ...(data ?? []),
  ];
  return (
    <div className="flex flex-col flex-1">
      <script
        type="application/ld+json"
        // Innholdet kommer fra content/ i koden. < kodes likevel, så ingen tekst kan avslutte skriptet.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graf }).replace(/</g, "\\u003c"),
        }}
      />
      <AppBar back={tilbake.sti} backLabel={tilbake.navn} />
      <main id="innhold" className="px-5 sm:px-8 pt-6 sm:pt-10 pb-20 w-full max-w-3xl mx-auto flex flex-col">
        <nav aria-label="Brødsmuler" className="mb-6 sm:mb-8">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted">
            {smuler.map((s, i) => {
              const siste = i === smuler.length - 1;
              return (
                <li key={s.sti} className="flex items-center gap-1.5 min-w-0">
                  {siste ? (
                    <span aria-current="page" className="text-ink-soft truncate">
                      {s.navn}
                    </span>
                  ) : (
                    <>
                      <Link href={s.sti} className="hover:text-foreground transition-colors duration-200 truncate">
                        {s.navn}
                      </Link>
                      <ChevronRight size={14} className="shrink-0 text-faint" aria-hidden="true" />
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8">
          <Bunnlenker />
        </div>
      </footer>
    </div>
  );
}
