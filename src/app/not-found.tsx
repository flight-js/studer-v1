import Link from "next/link";
import { Logo } from "@/components/Logo";
import { hovedknapp, Pil, sideknapp, Tilstandsside } from "@/components/Tilstand";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="max-w-5xl w-full mx-auto flex h-16 shrink-0 items-center px-5 sm:px-8">
        <Link href="/" aria-label="Studer – forsiden" className="rounded-md">
          <Logo className="text-2xl" />
        </Link>
      </header>
      <Tilstandsside
        tegn="404"
        tittel="Denne siden står ikke i pensum"
        tekst="Lenken kan være feil, eller siden er flyttet. Gå tilbake og velg fag derfra."
      >
        <Link href="/fag" className={hovedknapp}>
          Velg fag
          <Pil />
        </Link>
        <Link href="/" className={sideknapp}>
          Til forsiden
        </Link>
      </Tilstandsside>
    </div>
  );
}
