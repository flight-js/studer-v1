import { sideMetadata } from "@/lib/seo";

// Krever innlogging og Premium – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Studiemetoder",
  sti: "/metoder",
});

export default function MetoderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
