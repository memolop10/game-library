import "server-only";
import { cacheLife } from "next/cache";
import { rawgGet, RAWG_MAX_PAGE_SIZE } from "./client";
import { RawgError } from "./errors";
import { mapGame, mapGameDetail, mapPaginated } from "./mappers";
import { rawgGameDetailSchema, rawgGameSchema, rawgPaginatedSchema } from "@/types/rawg";
import type { Game, GameDetail, GameFilters, Paginated } from "@/types/game";

/**
 * Acceso a juegos en RAWG.
 *
 * Las dos funciones son scopes `use cache`, así que su salida entra en el
 * prerender de las rutas y es lo que da el shell estático de `/` y
 * `/juegos/[slug]`. Los argumentos son objetos planos a propósito: la cache key
 * se calcula serializándolos.
 *
 * `cacheLife` va explícito en cada una, como recomienda la doc de Next 16: sin
 * él se hereda el perfil `default` y el comportamiento deja de leerse en el sitio
 * donde está escrito.
 */

const DEFAULT_PAGE_SIZE = 20;

/** RAWG ignora lo que pase de 40, y una página 0 o negativa devuelve 404. */
function clampPaging(filters: GameFilters) {
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const pageSize = Math.min(
    RAWG_MAX_PAGE_SIZE,
    Math.max(1, Math.trunc(filters.pageSize ?? DEFAULT_PAGE_SIZE)),
  );
  return { page, pageSize };
}

/**
 * Una página de `/games`.
 *
 * `hours` porque la lista se mueve despacio (el orden por `-added` cambia a lo
 * largo del día, pero no de un minuto a otro) y a la vez es lo que más
 * peticiones ahorra: el catálogo entero sale de aquí.
 */
export async function getGames(filters: GameFilters = {}): Promise<Paginated<Game>> {
  "use cache";
  cacheLife("hours");

  const { page, pageSize } = clampPaging(filters);

  const response = await rawgGet("/games", rawgPaginatedSchema(rawgGameSchema), {
    page,
    page_size: pageSize,
    // `genres` admite varios slugs separados por coma, y entre ellos es un OR.
    genres: filters.genres?.length ? filters.genres.join(",") : undefined,
    search: filters.search || undefined,
    // Se omite en vez de mandar "false": un parámetro presente y RAWG decidiendo
    // qué significa es una variable menos que controlamos.
    search_precise: filters.searchPrecise ? "true" : undefined,
    dates: filters.dates,
    ordering: filters.ordering,
  });

  return mapPaginated(response, { page, pageSize }, mapGame);
}

/**
 * Un juego por id o por slug. **`null` si no existe.**
 *
 * Devuelve `null` en vez de lanzar porque un 404 es un fallo *esperado* y los
 * errores no sobreviven a `use cache`: cruzan una frontera de serialización y
 * llegan al llamador sin su clase, así que un `instanceof RawgError` de fuera
 * fallaría. El `catch` de aquí sí funciona, porque pasa dentro de la misma
 * función cacheada. La doc de Next recomienda exactamente esto para lo esperado.
 *
 * `days` porque la ficha de un juego publicado ya casi no cambia.
 */
export async function getGame(idOrSlug: string): Promise<GameDetail | null> {
  "use cache";
  cacheLife("days");

  try {
    const response = await rawgGet(
      `/games/${encodeURIComponent(idOrSlug)}`,
      rawgGameDetailSchema,
    );
    return mapGameDetail(response);
  } catch (error) {
    if (error instanceof RawgError && error.kind === "not-found") return null;
    throw error;
  }
}
