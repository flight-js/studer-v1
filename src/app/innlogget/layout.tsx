import { sideMetadata } from "@/lib/seo";

// Mellomstasjon etter innlogging hos Google – holdes utenfor Google-søk.
export const metadata = sideMetadata({
  tittel: "Logger inn",
  sti: "/innlogget",
});

export default function InnloggetLayout({ children }: { children: React.ReactNode }) {
  return children;
}
