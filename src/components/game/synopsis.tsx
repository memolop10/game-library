/**
 * Sinopsis del juego.
 *
 * Se usa `description_raw` (texto plano), no `description` (HTML): el HTML de
 * RAWG habría que sanearlo antes de inyectarlo y no aporta nada que no se
 * consiga partiendo el texto en párrafos.
 *
 * Las sinopsis son largas —la de Elden Ring pasa de 1.500 caracteres— así que
 * solo se ven los primeros párrafos y el resto va dentro de un `<details>`.
 * Es HTML del navegador: funciona sin JavaScript y el componente sigue siendo
 * de servidor, así que no arrastra un `"use client"` al árbol que se
 * prerenderiza.
 */

/** Suficiente para saber de qué va el juego sin empujar las notas fuera de vista. */
const PARRAFOS_VISIBLES = 2;

export function Synopsis({ synopsis }: { synopsis: string }) {
  const parrafos = synopsis
    .split(/\n{2,}/)
    .map((parrafo) => parrafo.trim())
    .filter(Boolean);

  // RAWG deja la sinopsis vacía en algunos juegos; mejor no pintar la sección
  // que dejar un título suelto sobre un hueco.
  if (parrafos.length === 0) return null;

  const visibles = parrafos.slice(0, PARRAFOS_VISIBLES);
  const resto = parrafos.slice(PARRAFOS_VISIBLES);

  return (
    <section>
      <h2 className="text-lg font-semibold">Sinopsis</h2>

      <div className="mt-3 space-y-3 text-sm leading-relaxed text-foreground/80">
        {visibles.map((parrafo, i) => (
          <p key={i}>{parrafo}</p>
        ))}
      </div>

      {resto.length > 0 && (
        <details className="group mt-3">
          <summary className="cursor-pointer list-none text-sm font-medium text-foreground/70 underline underline-offset-4 hover:text-foreground">
            <span className="group-open:hidden">Leer más</span>
            <span className="hidden group-open:inline">Leer menos</span>
          </summary>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-foreground/80">
            {resto.map((parrafo, i) => (
              <p key={i}>{parrafo}</p>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
