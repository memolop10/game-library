/**
 * Schemas de zod que reflejan la API de RAWG tal cual, y sus types con `z.infer`.
 *
 * Solo se modelan los campos que la app usa. El resto se descarta: zod 4 hace
 * "strip" por defecto, así que los ~12KB por juego de SEO, tags, stores y colores
 * dominantes se caen aquí y no llegan a los mappers. No se usa `.loose()` a
 * propósito, que haría lo contrario (conservar lo no modelado).
 *
 * Las formas de abajo están verificadas contra la API, no asumidas: 80 juegos de
 * lista (página 1 por `-added` y página 1200, donde viven los oscuros), el detalle
 * de `elden-ring` y el de un juego sin metacritic ni géneros, `/genres` y
 * `/platforms`. Solo `id`, `slug` y `name` son fiables en todos; el resto lleva
 * valor por defecto.
 */
import { z } from "zod";

/**
 * Listas y objetos opcionales de RAWG llegan como `[]`, `null` o ausentes según
 * el endpoint. `.default()` de zod solo cubre `undefined`, así que el `null`
 * necesita el `transform`.
 */
const listOf = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);

/**
 * RAWG usa la cadena vacía como "no hay dato" en los campos de URL (`website` y
 * `metacritic_url` vienen `""` en los juegos sin web y sin ficha de Metacritic).
 * Se normaliza a `null` para que la UI tenga un solo caso que comprobar.
 */
const urlOrNull = z
  .string()
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null));

/** `{ id, slug, name }`: la forma de géneros, plataformas, estudios y ESRB. */
export const rawgNamedSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
});

export const rawgGenreSchema = rawgNamedSchema;
export const rawgPlatformSchema = rawgNamedSchema;

/** En `platforms[]` cada entrada envuelve la plataforma en un objeto. */
export const rawgGamePlatformSchema = z.object({
  platform: rawgNamedSchema,
});

/** Un tramo de la distribución de notas de la comunidad RAWG. */
export const rawgRatingSchema = z.object({
  id: z.number(),
  /** `exceptional` | `recommended` | `meh` | `skip`. */
  title: z.string(),
  count: z.number(),
  percent: z.number(),
});

/**
 * Metascore por plataforma. Aquí `platform` **no** tiene la forma de
 * `rawgNamedSchema`: el id viene en una clave llamada también `platform` y es un
 * número suelto, no un objeto anidado.
 */
export const rawgMetacriticPlatformSchema = z.object({
  metascore: z.number().nullish().transform((value) => value ?? null),
  url: urlOrNull,
  platform: z.object({
    platform: z.number(),
    name: z.string(),
    slug: z.string(),
  }),
});

/** Juego tal como viene en `/games`. */
export const rawgGameSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  /** `"YYYY-MM-DD"`. Vacío en ~2% de los juegos. */
  released: z.string().nullish().transform((value) => value ?? null),
  tba: z.boolean().default(false),
  background_image: z.string().nullish().transform((value) => value ?? null),
  /** 0 a 5. **`0` es "sin nota"**, no "nota cero" (ver `types/game.ts`). */
  rating: z.number().default(0),
  rating_top: z.number().default(0),
  ratings: listOf(rawgRatingSchema),
  ratings_count: z.number().default(0),
  /** 0 a 100. `null` en 2 de cada 3 juegos. */
  metacritic: z.number().nullish().transform((value) => value ?? null),
  genres: listOf(rawgGenreSchema),
  platforms: listOf(rawgGamePlatformSchema),
  parent_platforms: listOf(rawgGamePlatformSchema),
});

/**
 * Juego tal como viene en `/games/{idOrSlug}`: lo mismo menos
 * `short_screenshots`, más sinopsis, estudios y los metascores por plataforma.
 */
export const rawgGameDetailSchema = rawgGameSchema.extend({
  /** Sinopsis en HTML. La app usa `description_raw`; esta queda sin consumir. */
  description_raw: z.string().nullish().transform((value) => value ?? ""),
  developers: listOf(rawgNamedSchema),
  publishers: listOf(rawgNamedSchema),
  website: urlOrNull,
  metacritic_url: urlOrNull,
  metacritic_platforms: listOf(rawgMetacriticPlatformSchema),
  /** Clasificación por edad. **No** es una nota: no va con las calificaciones. */
  esrb_rating: rawgNamedSchema.nullish().transform((value) => value ?? null),
});

/**
 * Envoltorio de cualquier lista de RAWG.
 *
 * `next` y `previous` **llevan la API key dentro de la URL**, así que el schema
 * las reduce a un booleano aquí mismo: ningún type de la app puede acabar
 * cargando la key por accidente, ni aunque alguien devuelva el objeto validado.
 */
export const rawgPaginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    count: z.number().default(0),
    next: z
      .string()
      .nullish()
      .transform((url) => url != null && url.length > 0),
    previous: z
      .string()
      .nullish()
      .transform((url) => url != null && url.length > 0),
    results: z.array(item),
  });

/**
 * Cuerpo de error de RAWG. Son dos formas distintas según el caso:
 * `404 {"detail": "Not found."}` y `401 {"error": "The API key is not found"}`.
 */
export const rawgErrorSchema = z.union([
  z.object({ detail: z.string() }),
  z.object({ error: z.string() }),
]);

export type RawgNamed = z.infer<typeof rawgNamedSchema>;
export type RawgGenre = z.infer<typeof rawgGenreSchema>;
export type RawgPlatform = z.infer<typeof rawgPlatformSchema>;
export type RawgGamePlatform = z.infer<typeof rawgGamePlatformSchema>;
export type RawgRating = z.infer<typeof rawgRatingSchema>;
export type RawgMetacriticPlatform = z.infer<typeof rawgMetacriticPlatformSchema>;
export type RawgGame = z.infer<typeof rawgGameSchema>;
export type RawgGameDetail = z.infer<typeof rawgGameDetailSchema>;
export type RawgError = z.infer<typeof rawgErrorSchema>;
export type RawgPaginated<T> = {
  readonly count: number;
  readonly next: boolean;
  readonly previous: boolean;
  readonly results: readonly T[];
};
