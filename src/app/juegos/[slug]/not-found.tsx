import Link from "next/link";

/**
 * 404 propio del detalle: aquí sabemos algo que el 404 genérico del sitio no
 * sabe, y es que la página existe pero RAWG no conoce ese juego. Lo llama
 * `<GameDetail>` cuando `getGame` devuelve `null`.
 */
export default function GameNotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <p className="text-5xl" aria-hidden="true">
        🎮
      </p>
      <h1 className="mt-4 text-xl font-semibold">Ese juego no está en RAWG</h1>
      <p className="mt-2 text-sm text-foreground/60">
        Puede que la dirección esté mal escrita, o que el juego ya no figure en el
        catálogo de RAWG.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg border border-foreground/20 px-4 py-2 text-sm hover:border-foreground/50"
      >
        Volver al catálogo
      </Link>
    </div>
  );
}
