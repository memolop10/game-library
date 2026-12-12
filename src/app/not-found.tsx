import Link from "next/link";

// TODO: diseño real del 404.
export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h2 className="text-xl font-semibold">Página no encontrada</h2>
      <Link href="/" className="mt-6 inline-block underline">
        Volver al catálogo
      </Link>
    </div>
  );
}
