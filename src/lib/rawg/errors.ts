import "server-only";

/**
 * Errores de RAWG normalizados a un error propio.
 *
 * El motivo de que exista esta capa no es la estética: **el `AxiosError` lleva la
 * API key encima**. La URL de la petición vive en `error.config.url`, en
 * `error.request` y, en los fallos de red, hasta en `error.message`. Propagar el
 * error de axios tal cual lo acabaría imprimiendo cualquier `console.error` o el
 * log del servidor. Así que nunca se reenvía: se construye un `RawgError` nuevo,
 * sin `cause`, con un mensaje escrito a mano y pasado por `redact()`.
 */

/**
 * Los casos que la UI distingue. Lo que se decide con cada uno:
 * - `not-found`: el juego no existe (404 `{"detail": "Not found."}`). El detalle
 *   llama a `notFound()`. Es un fallo *esperado*.
 * - `unauthorized`: key ausente o inválida (401 `{"error": "..."}`). Es un fallo
 *   de configuración nuestro, no del usuario.
 * - `invalid-response`: la respuesta no pasó el schema, o sea que la forma de la
 *   API cambió.
 * - `network`: no hubo respuesta (timeout, DNS, RAWG caído).
 */
export type RawgErrorKind =
  | "not-found"
  | "unauthorized"
  | "invalid-response"
  | "network";

/**
 * Error propio de la capa de RAWG.
 *
 * Aviso de Next 16: un error lanzado dentro de un scope `use cache` **cruza una
 * frontera de serialización** y llega al llamador reconstruido, sin la clase ni
 * las propiedades extra, así que un `error instanceof RawgError` de fuera falla.
 * Por eso los fallos esperados no se lanzan hacia afuera: `getGame` captura su
 * propio `not-found` dentro de la función cacheada y devuelve `null`. Este error
 * se lanza solo para lo que de verdad es excepcional, donde basta con que el
 * mensaje llegue al log y la UI muestre su `error.tsx`.
 */
export class RawgError extends Error {
  readonly kind: RawgErrorKind;
  readonly status: number | null;

  constructor(kind: RawgErrorKind, message: string, status: number | null = null) {
    super(redact(message));
    this.name = "RawgError";
    this.kind = kind;
    this.status = status;
  }
}

/**
 * Tapa la API key en un texto antes de que salga de aquí.
 *
 * Es la segunda red de seguridad, no la primera: la primera es no construir
 * mensajes con la URL. Sirve para lo que no controlamos, como el texto que RAWG
 * devuelva en el cuerpo de un error.
 */
export function redact(text: string): string {
  const key = process.env.RAWG_API_KEY;
  if (!key) return text;
  return text.split(key).join("[RAWG_API_KEY]");
}
