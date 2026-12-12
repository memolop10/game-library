"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Error del detalle: algo se rompió de verdad (RAWG caído, la key mal, la forma
 * de la respuesta cambiada). El caso de "este juego no existe" **no** llega
 * aquí: eso es un `notFound()` y lo recoge `not-found.tsx`.
 *
 * No se pinta `error.message` en pantalla. En producción Next ya lo sustituye
 * por un texto genérico con un `digest`, así que al usuario no le diría nada
 * útil, y en desarrollo enseñaría las tripas sin necesidad. El detalle va al
 * log, que es donde sirve.
 */
export default function GameError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando el detalle del juego:", error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h2 className="text-xl font-semibold">No se pudo cargar el juego</h2>
      <p className="mt-2 text-sm text-foreground/60">
        Puede ser un problema temporal al hablar con RAWG. Si vuelve a fallar,
        inténtalo en un rato.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-foreground/30 px-4 py-2 hover:border-foreground/60"
        >
          Reintentar
        </button>
        <Link
          href="/"
          className="rounded-lg border border-foreground/20 px-4 py-2 hover:border-foreground/50"
        >
          Volver al catálogo
        </Link>
      </div>

      {error.digest && (
        <p className="mt-6 text-xs text-foreground/30">
          Referencia: {error.digest}
        </p>
      )}
    </div>
  );
}
