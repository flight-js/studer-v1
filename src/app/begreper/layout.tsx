import { sideMetadata } from "@/lib/seo";

// Krever innlogging – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Begrepmatch",
  sti: "/begreper",
});

export default function BegreperLayout({ children }: { children: React.ReactNode }) {
  return children;
}
