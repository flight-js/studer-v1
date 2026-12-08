import { sideMetadata } from "@/lib/seo";

export const metadata = sideMetadata({
  tittel: "Lag konto",
  googleTittel: "Lag gratis konto på Studer",
  beskrivelse:
    "Lag en gratis konto på Studer. Flashcards, quiz og formelmatch for hele pensum, fra 8. trinn til Vg3 og påbygg. Premium kan du prøve gratis i 14 dager.",
  sti: "/registrer",
  indekser: true,
});

export default function RegistrerLayout({ children }: LayoutProps<"/registrer">) {
  return children;
}
