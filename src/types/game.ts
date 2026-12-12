/**
 * Types de dominio de la app: más pequeños y limpios que los de RAWG.
 *
 * Esto es lo que consume la UI, no lo que devuelve la API: nombres en camelCase
 * y solo los campos que se muestran. `src/lib/rawg/mappers.ts` es quien traduce
 * de la respuesta de RAWG (snake_case, ~12KB por juego) a estos types.
 *
 * Lo de aquí está medido contra datos reales (páginas 1 y 1200 de `/games`, más
 * el detalle de un juego popular y de uno oscuro), así que los `null` que hay son
 * los que la API devuelve de verdad.
 */
import type { GotyAward } from "@/data/goty";

export type Genre = {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
};

export type Game = {
  readonly id: number;
  /** Clave de todo: ruta propia (`/juegos/{slug}`) y unión con el dataset GOTY. */
  readonly slug: string;
  readonly name: string;
  /** `"YYYY-MM-DD"` o `null`. RAWG lo deja vacío en ~2% de los juegos. */
  readonly released: string | null;
  /** Fecha por anunciar. Raro (<1%) y **no** implica `released === null`. */
  readonly tba: boolean;
  /** `background_image`. `null` es raro pero la API lo permite. */
  readonly coverUrl: string | null;
  /**
   * Nota de la comunidad RAWG, de 0 a 5.
   *
   * **`0` significa "sin nota"**, no "nota cero": RAWG devuelve `0` incluso en
   * juegos con reseñas (143 de 480 en la muestra tenían `ratingsCount > 0` y
   * `rating === 0`). Para saber si hay nota se compara `rating > 0`, nunca
   * `!= null` ni `ratingsCount > 0`.
   */
  readonly rating: number;
  readonly ratingsCount: number;
  /** Metascore de 0 a 100. `null` en 2 de cada 3 juegos. */
  readonly metacritic: number | null;
  /** Vacío en ~4% de los juegos. Hasta 6 por juego; 19 géneros en total. */
  readonly genres: readonly Genre[];
};

/**
 * Un juego con sus premios ya resueltos. La UI nunca consulta `getGotyAwards`:
 * los premios llegan pegados al juego desde la capa de datos.
 */
export type GameWithAwards = Game & {
  readonly awards: readonly GotyAward[];
};

export type Platform = {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
};

/** Un estudio desarrollador o una distribuidora. */
export type Company = {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
};

/**
 * Un tramo de la distribución de notas de la comunidad RAWG
 * (`exceptional`, `recommended`, `meh`, `skip`).
 */
export type CommunityRatingBucket = {
  readonly id: number;
  readonly title: string;
  readonly count: number;
  readonly percent: number;
};

/** Metascore de una plataforma concreta, con su ficha en Metacritic. */
export type MetacriticPlatformScore = {
  readonly platformId: number;
  readonly slug: string;
  readonly name: string;
  readonly score: number | null;
  readonly url: string | null;
};

/**
 * Clasificación por edad de la ESRB. Está aparte de las calificaciones a
 * propósito: **no es una nota**, y mezclarla con ellas fue un error que se
 * decidió no cometer (ver `CLAUDE.md`).
 */
export type EsrbRating = {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
};

/** Lo que muestra `/juegos/[slug]`: el juego de la lista más lo del detalle. */
export type GameDetail = Game & {
  /** Sinopsis en texto plano (`description_raw`). `""` si RAWG no la trae. */
  readonly synopsis: string;
  readonly platforms: readonly Platform[];
  readonly developers: readonly Company[];
  readonly publishers: readonly Company[];
  readonly website: string | null;
  /** Nota máxima posible de la comunidad RAWG. En la práctica siempre 5. */
  readonly ratingTop: number;
  readonly communityRatings: readonly CommunityRatingBucket[];
  readonly metacriticUrl: string | null;
  readonly metacriticPlatforms: readonly MetacriticPlatformScore[];
  readonly esrbRating: EsrbRating | null;
};

/** El detalle con sus premios resueltos, como lo recibe `<GameDetail>`. */
export type GameDetailWithAwards = GameDetail & {
  readonly awards: readonly GotyAward[];
};

/**
 * Una página de resultados.
 *
 * No hay `next`/`previous`: **las URLs que devuelve RAWG llevan la API key**, así
 * que se cambian por `hasNext` y el número de página que se pidió. Es regla del
 * proyecto, no una simplificación.
 */
export type Paginated<T> = {
  /** Total de resultados en RAWG, no los de esta página. */
  readonly count: number;
  readonly page: number;
  readonly pageSize: number;
  readonly hasNext: boolean;
  readonly results: readonly T[];
};

/** Orden que acepta `/games` en `ordering`. */
export type GameOrdering =
  | "-added"
  | "-metacritic"
  | "-rating"
  | "-released"
  | "name";

/**
 * Filtros de `/games` tal como los acepta RAWG, ya en la forma de la query.
 * `src/lib/catalog/search-params.ts` traduce los filtros de la URL a esto (el
 * año del catálogo se convierte en el rango `dates`).
 */
export type GameFilters = {
  readonly search?: string;
  /**
   * Búsqueda estricta. Verificado: `search=elden` devuelve 495 resultados con
   * "eden*" y "Elder Sign" dentro; con esto son 24, los mismos primeros puestos
   * y sin el ruido. No rompe las búsquedas de varias palabras ("zelda breath"
   * sigue devolviendo Breath of the Wild primero).
   */
  readonly searchPrecise?: boolean;
  /** Slugs de género; RAWG los recibe separados por coma (OR entre ellos). */
  readonly genres?: readonly string[];
  /** Rango `"YYYY-MM-DD,YYYY-MM-DD"`. */
  readonly dates?: string;
  readonly ordering?: GameOrdering;
  readonly page?: number;
  /** Máximo 40: es el techo de RAWG, no una preferencia nuestra. */
  readonly pageSize?: number;
};
