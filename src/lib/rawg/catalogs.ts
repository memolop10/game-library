import "server-only";
import { cacheLife } from "next/cache";
import { rawgGet, RAWG_MAX_PAGE_SIZE } from "./client";
import { mapGenre, mapPlatform } from "./mappers";
import { rawgGenreSchema, rawgPaginatedSchema, rawgPlatformSchema } from "@/types/rawg";
import type { Genre, Platform } from "@/types/game";
import { z } from "zod";

/**
 * Catálogos de RAWG: géneros y plataformas. Son los dos que llenan los filtros
 * del catálogo.
 *
 * `cacheLife("max")` en los dos: son 19 géneros y 51 plataformas que cambian
 * cuando sale una consola, o sea casi nunca. Con un perfil corto se pagarían
 * estas peticiones en cada revalidación del shell sin que el contenido cambie.
 */

/** Tope de páginas por si `next` nunca dejara de venir: antes colgar que girar. */
const MAX_PAGES = 10;

/**
 * Recorre una lista paginada de RAWG hasta el final.
 *
 * Hace falta porque `page_size` tiene techo de 40 y las plataformas son 51: en
 * una sola petición faltarían 11. Los géneros caben en una, pero se piden igual
 * por el mismo camino.
 */
async function getAllPages<T extends z.ZodType>(
  path: string,
  item: T,
): Promise<readonly z.infer<T>[]> {
  const schema = rawgPaginatedSchema(item);
  const items: z.infer<T>[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const response = await rawgGet(path, schema, {
      page,
      page_size: RAWG_MAX_PAGE_SIZE,
    });
    items.push(...response.results);
    if (!response.next) break;
  }

  return items;
}

/** Los 19 géneros de RAWG, para el filtro de género del catálogo. */
export async function getGenres(): Promise<readonly Genre[]> {
  "use cache";
  cacheLife("max");

  const genres = await getAllPages("/genres", rawgGenreSchema);
  return genres.map(mapGenre);
}

/**
 * Las plataformas concretas (no `parent_platforms`): la vista de detalle muestra
 * "PlayStation 5", no "PlayStation".
 */
export async function getPlatforms(): Promise<readonly Platform[]> {
  "use cache";
  cacheLife("max");

  const platforms = await getAllPages("/platforms", rawgPlatformSchema);
  return platforms.map(mapPlatform);
}
