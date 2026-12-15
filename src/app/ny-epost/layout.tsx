import { sideMetadata } from "@/lib/seo";

// Krever innlogging – holdes utenfor Google.
export const metadata = sideMetadata({
  tittel: "Bytt e-post",
  sti: "/ny-epost",
});

export default function NyEpostLayout({ children }: LayoutProps<"/ny-epost">) {
  return children;
}
