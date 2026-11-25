import { sideMetadata } from "@/lib/seo";

// Krever innlogging – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Nytt fra notater",
  sti: "/notater/ny",
});

export default function NyttFraNotaterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
