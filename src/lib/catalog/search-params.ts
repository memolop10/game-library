import { z } from "zod";
import type { GameFilters } from "@/types/game";

/**
 * Los filtros del catálogo viven en la URL, y este módulo es su única fuente de
 * verdad. Lo usan los dos lados: el servidor para pedir datos y los controles
 * cliente para construir el siguiente link. Si cada lado interpretara la URL por
 * su cuenta, aparecerían desincronizaciones imposibles de rastrear.
 *
 * No es `server-only` a propósito: se importa también desde componentes cliente.
 * Por lo mismo aquí no se lee el reloj (`new Date()`), que en un Client Component
 * del shell rompe el prerender de Cache Components. El año de hoy lo resuelve
 * `lib/catalog/years.ts` en el servidor.
 *
 * El schema es **tolerante a basura**: cualquier valor que no cuadre cae a su
 * valor por defecto con `.catch()`. Un `?year=abc&page=-3` escrito a mano tiene
 * que devolver el catálogo, no un error.
 */

/** Cards por página. Por debajo del techo de 40 de RAWG, y cuadra la grilla de 4. */
export const CATALOG_PAGE_SIZE = 20;

/** "Tennis for Two", 1958: no hay videojuego anterior que pueda filtrarse. */
export const CATALOG_MIN_YEAR = 1958;

/**
 * Tope de cordura para el año, no el año de hoy: solo sirve para descartar
 * `?year=999999`. La lista de años que se ofrece en el filtro la calcula
 * `getYearOptions()`, que sí sabe en qué año estamos.
 */
const CATALOG_MAX_YEAR = 2100;

/** Lo que la app entiende por "cómo está filtrado el catálogo ahora mismo". */
export type CatalogFilters = {
  /** Texto del buscador. `""` cuando no se busca nada. */
  readonly q: string;
  /** Slugs de género. Varios = OR, como los entiende RAWG. */
  readonly genres: readonly string[];
  readonly year: number | null;
  readonly goty: boolean;
  readonly page: number;
};

export const CATALOG_DEFAULTS: CatalogFilters = {
  q: "",
  genres: [],
  year: null,
  goty: false,
  page: 1,
};

/** Un `searchParams` de Next, ya resuelto. */
type RawParams = Record<string, string | string[] | undefined>;

/** Los slugs de RAWG son `[a-z0-9-]`; lo que no lo sea no es un género. */
const GENRE_SLUG = /^[a-z0-9-]+$/;

const toList = (value: string | string[] | undefined): string[] =>
  value == null ? [] : Array.isArray(value) ? value : [value];

const qSchema = z.string().trim().max(100).catch("");

/**
 * Acepta las dos formas que puede tomar un filtro múltiple en una URL:
 * `?genres=action,indie` y `?genres=action&genres=indie`.
 */
const genresSchema = z
  .unknown()
  .transform((value) =>
    Array.from(
      new Set(
        toList(value as string | string[] | undefined)
          .flatMap((entry) => entry.split(","))
          .map((slug) => slug.trim().toLowerCase())
          .filter((slug) => GENRE_SLUG.test(slug)),
      ),
    ),
  )
  .catch([]);

const yearSchema = z.coerce
  .number()
  .int()
  .min(CATALOG_MIN_YEAR)
  .max(CATALOG_MAX_YEAR)
  .nullable()
  .catch(null);

/** `?goty=1`. Se acepta `true` por si alguien escribe la URL a mano. */
const gotySchema = z
  .unknown()
  .transform((value) => value === "1" || value === "true")
  .catch(false);

const pageSchema = z.coerce.number().int().min(1).max(500).catch(1);

export const catalogParamsSchema = z.object({
  q: qSchema,
  genres: genresSchema,
  year: yearSchema,
  goty: gotySchema,
  page: pageSchema,
});

/** URL -> filtros. Nunca lanza: lo que no se entiende cae al valor por defecto. */
export function parseCatalogParams(params: RawParams): CatalogFilters {
  const first = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  return catalogParamsSchema.parse({
    q: first("q"),
    genres: params.genres,
    year: first("year"),
    goty: first("goty"),
    page: first("page"),
  });
}

/**
 * Filtros -> query string, omitiendo todo lo que esté en su valor por defecto.
 * Así `/` se queda en `/` y no en `/?q=&page=1`, y dos estados iguales dan
 * siempre la misma URL (que es lo que hace cacheable la navegación).
 */
export function serializeCatalogParams(filters: CatalogFilters): string {
  const search = new URLSearchParams();

  if (filters.q) search.set("q", filters.q);
  if (filters.genres.length > 0) search.set("genres", filters.genres.join(","));
  if (filters.year !== null) search.set("year", String(filters.year));
  if (filters.goty) search.set("goty", "1");
  if (filters.page > 1) search.set("page", String(filters.page));

  return search.toString();
}

/**
 * Aplica un cambio de filtro sobre el estado actual.
 *
 * **Vuelve a la página 1** salvo que el cambio sea justamente de página: pasar a
 * "solo GOTY" desde la página 7 dejaría la lista vacía sin que el usuario
 * entienda por qué.
 */
export function withCatalogFilters(
  current: CatalogFilters,
  patch: Partial<CatalogFilters>,
): CatalogFilters {
  return { ...current, page: patch.page ?? 1, ...patch };
}

/** El href del catálogo con un filtro cambiado. Lo usan los controles cliente. */
export function catalogHref(
  current: CatalogFilters,
  patch: Partial<CatalogFilters>,
): string {
  const query = serializeCatalogParams(withCatalogFilters(current, patch));
  return query ? `/?${query}` : "/";
}

/**
 * Filtros de la app -> filtros de RAWG.
 *
 * Tres cosas que no son traducción directa:
 * - El año se convierte en el rango `dates`, que es como RAWG filtra por fecha.
 * - La búsqueda activa `search_precise`, porque la búsqueda ancha de RAWG mete
 *   demasiado ruido (ver `GameFilters.searchPrecise`).
 * - `goty` **no aparece**: RAWG no sabe nada de premios y ese filtro lo resuelve
 *   `lib/catalog/query.ts` con los slugs de `data/goty.ts`.
 */
export function toRawgFilters(filters: CatalogFilters): GameFilters {
  return {
    search: filters.q || undefined,
    searchPrecise: Boolean(filters.q),
    genres: filters.genres,
    dates:
      filters.year === null
        ? undefined
        : `${filters.year}-01-01,${filters.year}-12-31`,
    // Con búsqueda no se fuerza orden: RAWG devuelve por relevancia y pedirle
    // `-added` encima enterraría la coincidencia exacta. Sin búsqueda, los más
    // populares, que es lo que el catálogo muestra de entrada.
    ordering: filters.q ? undefined : "-added",
    page: filters.page,
    pageSize: CATALOG_PAGE_SIZE,
  };
}

/**
 * Lo mismo que `parseCatalogParams`, pero desde un `URLSearchParams` — que es lo
 * que devuelve `useSearchParams()` en el cliente.
 *
 * No vale `Object.fromEntries(params)`: se queda con el último valor de cada
 * clave y perdería `?genres=action&genres=indie`.
 */
export function parseCatalogUrl(params: URLSearchParams): CatalogFilters {
  const raw: RawParams = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    raw[key] = values.length > 1 ? values : values[0];
  }
  return parseCatalogParams(raw);
}

/** Añade o quita un género, respetando el orden en el que se fueron marcando. */
export function toggleGenre(
  genres: readonly string[],
  slug: string,
): readonly string[] {
  return genres.includes(slug)
    ? genres.filter((genre) => genre !== slug)
    : [...genres, slug];
}
