import "server-only";
import type {
  Company,
  CommunityRatingBucket,
  EsrbRating,
  Game,
  GameDetail,
  Genre,
  MetacriticPlatformScore,
  Paginated,
  Platform,
} from "@/types/game";
import type {
  RawgGame,
  RawgGameDetail,
  RawgGamePlatform,
  RawgMetacriticPlatform,
  RawgNamed,
  RawgPaginated,
  RawgRating,
} from "@/types/rawg";

/**
 * RAWG -> dominio.
 *
 * Es el único sitio donde se cruza de `snake_case` a `camelCase`. Lo que no esté
 * aquí no llega a la UI, que es la idea: de los ~12KB que RAWG manda por juego, a
 * la app le sirven estos campos.
 */

const toNamed = ({ id, slug, name }: RawgNamed): Genre => ({ id, slug, name });

/** `platforms[]` y `parent_platforms[]` envuelven la plataforma en un objeto. */
const toPlatform = ({ platform }: RawgGamePlatform): Platform => toNamed(platform);

export function mapGenre(genre: RawgNamed): Genre {
  return toNamed(genre);
}

export function mapPlatform(platform: RawgNamed): Platform {
  return toNamed(platform);
}

export function mapCompany(company: RawgNamed): Company {
  return toNamed(company);
}

export function mapGame(game: RawgGame): Game {
  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    released: game.released,
    tba: game.tba,
    coverUrl: game.background_image,
    rating: game.rating,
    ratingsCount: game.ratings_count,
    metacritic: game.metacritic,
    genres: game.genres.map(toNamed),
  };
}

export function mapGameDetail(game: RawgGameDetail): GameDetail {
  return {
    ...mapGame(game),
    synopsis: game.description_raw,
    // `platforms[]` son las concretas (PS5, Xbox Series S/X, PC). Se prefieren a
    // `parent_platforms[]`, que agrupa y pierde la generación.
    platforms: game.platforms.map(toPlatform),
    developers: game.developers.map(toNamed),
    publishers: game.publishers.map(toNamed),
    website: game.website,
    ratingTop: game.rating_top,
    communityRatings: game.ratings.map(mapCommunityRating),
    metacriticUrl: game.metacritic_url,
    metacriticPlatforms: game.metacritic_platforms.map(mapMetacriticPlatform),
    esrbRating: game.esrb_rating ? mapEsrbRating(game.esrb_rating) : null,
  };
}

function mapCommunityRating(rating: RawgRating): CommunityRatingBucket {
  return rating;
}

function mapMetacriticPlatform(
  entry: RawgMetacriticPlatform,
): MetacriticPlatformScore {
  return {
    platformId: entry.platform.platform,
    slug: entry.platform.slug,
    name: entry.platform.name,
    score: entry.metascore,
    url: entry.url,
  };
}

function mapEsrbRating(rating: RawgNamed): EsrbRating {
  return toNamed(rating);
}

/**
 * Página de RAWG -> `Paginated<T>`.
 *
 * `page` y `pageSize` los pone el llamador porque RAWG no los devuelve: en la
 * respuesta solo vienen `count` y las URLs `next`/`previous`, que **llevan la
 * key** y el schema ya redujo a booleanos.
 */
export function mapPaginated<R, T>(
  page: RawgPaginated<R>,
  { page: pageNumber, pageSize }: { page: number; pageSize: number },
  mapItem: (item: R) => T,
): Paginated<T> {
  return {
    count: page.count,
    page: pageNumber,
    pageSize,
    hasNext: page.next,
    results: page.results.map(mapItem),
  };
}
