import "server-only";
import { cacheLife } from "next/cache";
import { getGame, getGames } from "@/lib/rawg/games";
import { getGotyAwards, gotySlugs } from "@/data/goty";
import type { GotyAward } from "@/data/goty";
import { CATALOG_PAGE_SIZE, toRawgFilters } from "./search-params";
import type { CatalogFilters } from "./search-params";
import type { Game, GameWithAwards, Paginated } from "@/types/game";

/**
 * Orquesta el catálogo. Vive fuera de `lib/rawg/` a propósito: esto es lógica de
 * la app, no del cliente de RAWG.
 *
 * Aquí está la bifurcación del GOTY, que es lo único raro de toda la capa de
 * datos: **"solo GOTY" se resuelve al revés que los demás filtros**. Los otros se
 * los pide a RAWG, que filtra y pagina; este parte de una lista de slugs nuestra,
 * así que hay que traer esos juegos y filtrar y paginar en memoria. No existe
 * forma de pedirle a RAWG "la página 2 de los GOTY".
 */

/** Juego + premios ya resueltos: es lo que esperan las cards. */
function withAwards<T extends Game>(
  game: T,
): T & { readonly awards: readonly GotyAward[] } {
  return { ...game, awards: getGotyAwards(game.slug) };
}

/**
 * Una página del catálogo, con los premios de cada juego ya pegados.
 *
 * No es un scope `use cache`: lo cacheado está un nivel más abajo (`getGames`,
 * `getGotyGames`), y lo que queda aquí es filtrar y cortar listas en memoria.
 * Así cada caché tiene una sola vida y se lee en el sitio donde está escrita.
 */
export async function queryCatalog(
  filters: CatalogFilters,
): Promise<Paginated<GameWithAwards>> {
  if (filters.goty) return queryGotyCatalog(filters);

  const page = await getGames(toRawgFilters(filters));
  return { ...page, results: page.results.map(withAwards) };
}

/**
 * Los 23 ganadores, pedidos uno por uno a RAWG.
 *
 * Son 23 peticiones, y por eso esto está cacheado aparte con `cacheLife("max")`:
 * la lista de ganadores cambia una vez al año, en diciembre. Sin caché, cada
 * visita al filtro "solo GOTY" costaría las 23.
 *
 * Un slug que RAWG no reconozca devuelve `null` y se descarta aquí, para que una
 * entrada mal escrita en `data/goty.ts` no tumbe el catálogo entero. Es un fallo
 * silencioso a propósito: el sitio donde se detecta es la validación de slugs al
 * editar el dataset, no una petición de un usuario.
 */
async function getGotyGames(): Promise<readonly Game[]> {
  "use cache";
  cacheLife("max");

  const games = await Promise.all(gotySlugs.map((slug) => getGame(slug)));
  return games.filter((game): game is NonNullable<typeof game> => game !== null);
}

/**
 * El catálogo cuando está activo "solo GOTY".
 *
 * El resto de los filtros se aplican aquí, sobre la lista ya traída, y tienen que
 * significar lo mismo que cuando los resuelve RAWG: `q` busca en el nombre,
 * `genres` es un OR, y `year` es el año de lanzamiento del juego (no el de la
 * ceremonia, que puede ser el siguiente).
 */
async function queryGotyCatalog(
  filters: CatalogFilters,
): Promise<Paginated<GameWithAwards>> {
  const winners = await getGotyGames();
  const needle = filters.q.toLowerCase();

  const matching = winners
    .filter((game) => (needle ? game.name.toLowerCase().includes(needle) : true))
    .filter((game) =>
      filters.genres.length > 0
        ? game.genres.some((genre) => filters.genres.includes(genre.slug))
        : true,
    )
    .filter((game) =>
      filters.year === null
        ? true
        : game.released?.startsWith(String(filters.year)) === true,
    )
    .map(withAwards)
    // Del premio más reciente al más antiguo: en una lista de ganadores, el año
    // de la ceremonia ordena mejor que la fecha de lanzamiento.
    .sort((a, b) => lastAwardYear(b) - lastAwardYear(a));

  const from = (filters.page - 1) * CATALOG_PAGE_SIZE;
  const results = matching.slice(from, from + CATALOG_PAGE_SIZE);

  return {
    count: matching.length,
    page: filters.page,
    pageSize: CATALOG_PAGE_SIZE,
    hasNext: from + results.length < matching.length,
    results,
  };
}

function lastAwardYear(game: GameWithAwards): number {
  return game.awards.reduce((latest, award) => Math.max(latest, award.year), 0);
}
