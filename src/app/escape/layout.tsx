import { sideMetadata } from "@/lib/seo";

// Krever innlogging – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Escape room",
  sti: "/escape",
});

export default function EscapeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
