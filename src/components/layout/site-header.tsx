import Link from "next/link";

// TODO: logo, y quizá el buscador compacto cuando no estemos en el catálogo.
export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-[1600px] items-center px-4 py-4">
        <Link href="/" className="font-semibold">
          Game Library
        </Link>
      </div>
    </header>
  );
}
