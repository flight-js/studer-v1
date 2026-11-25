import { sideMetadata } from "@/lib/seo";

// Krever innlogging – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Egne notater",
  sti: "/notater",
});

export default function NotaterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
