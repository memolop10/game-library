/**
 * Formato para la UI de los campos que RAWG deja a medias.
 *
 * No hay `import "server-only"` a propósito: esto es formato puro, sin API key
 * ni acceso a datos, y lo puede usar también un Client Component.
 */

/** Marcador para un dato que RAWG no trae. */
export const SIN_DATO = "—";

/**
 * Año de lanzamiento listo para pintar.
 *
 * Se corta la cadena en vez de construir un `Date`: `released` viene como
 * `"YYYY-MM-DD"` sin zona, y `new Date("2016-01-01").getFullYear()` devuelve
 * 2015 al oeste de UTC.
 */
export function formatReleaseYear(
  released: string | null,
  tba = false,
): string {
  if (released) return released.slice(0, 4);
  // El orden importa: hay juegos con `tba: true` y fecha, y juegos sin fecha y
  // sin `tba`. La fecha, si existe, manda.
  return tba ? "Por anunciar" : "Sin fecha";
}

/**
 * Nota de la comunidad RAWG con un decimal, o `null` si no hay nota.
 *
 * `rating === 0` es "sin nota" en RAWG, incluso con reseñas contadas, así que
 * devolver `"0.0"` sería inventarse una calificación mala.
 */
export function formatCommunityRating(rating: number): string | null {
  return rating > 0 ? rating.toFixed(1) : null;
}

/**
 * Corta la lista de géneros a los que caben y dice cuántos quedaron fuera.
 * Hasta 6 géneros por juego en la muestra, y un 4% no trae ninguno.
 */
export function splitGenres<T>(
  genres: readonly T[],
  max: number,
): { readonly shown: readonly T[]; readonly rest: number } {
  return { shown: genres.slice(0, max), rest: Math.max(0, genres.length - max) };
}

/**
 * Meses en español. Se escriben a mano en vez de usar `toLocaleDateString`
 * porque eso dependería del ICU que tenga Node, que no siempre coincide con el
 * del navegador, y porque construir un `Date` para pintar una fecha que ya viene
 * desglosada no aporta nada y sí trae problemas (ver abajo).
 */
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/**
 * Fecha de lanzamiento larga: `"2022-02-25"` -> `"25 de febrero de 2022"`.
 *
 * Se parte la cadena en vez de construir un `Date`, por lo mismo que
 * `formatReleaseYear`: `new Date("2022-02-25")` se interpreta como UTC y al
 * oeste de Greenwich devuelve el día 24. Aquí además evita leer nada del
 * entorno, así que el resultado es idéntico en el servidor y en el navegador.
 */
export function formatReleaseDate(released: string | null, tba = false): string {
  if (!released) return tba ? "Por anunciar" : "Sin fecha";

  const [year, month, day] = released.split("-").map(Number);
  const mes = MESES[month - 1];
  // Una fecha incompleta o rara no justifica romper la ficha entera.
  if (!mes || !day || !year) return released;

  return `${day} de ${mes} de ${year}`;
}
