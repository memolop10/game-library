/**
 * Ganadores del Game of the Year.
 *
 * RAWG no expone premios: su detalle de juego no tiene ningún campo de awards, y
 * los tags `goty` y `game-of-the-year` son etiquetas puestas por usuarios que ni
 * siquiera cubren a los ganadores reales. Así que esta lista es dato nuestro.
 *
 * El `slug` es el de RAWG y es la clave que une esta lista con la API. Todos los
 * de aquí se validaron uno por uno contra `/games/{slug}` el 2026-10-29,
 * comprobando nombre y año de lanzamiento. No añadas una entrada sin hacer esa
 * comprobación: varios slugs "obvios" apuntan a otro juego.
 *
 * Casos que ya nos mordieron, por si hace falta tocar alguno:
 * - `god-of-war` es el original de 2005; el reinicio de 2018 es `god-of-war-2`.
 * - `it-takes-two` es un juego de itch.io de 2018; el de Hazelight es
 *   `it-takes-two-2`.
 * - Sekiro es `shadows-die-twice`, sin el "sekiro-".
 * - The Last of Us Part II es `the-last-of-us-part-2`, con número árabe.
 */

/** Certamen que entregó el premio. */
export type GotyAwardName = "The Game Awards" | "Spike VGA" | "VGX";

export type GotyAward = {
  /** Año de la ceremonia, no el de lanzamiento del juego. */
  readonly year: number;
  /** Slug del juego en RAWG. */
  readonly slug: string;
  readonly award: GotyAwardName;
};

/**
 * Un juego puede aparecer más de una vez: si se añaden BAFTA, DICE o Golden
 * Joystick, cada premio es su propia entrada.
 */
export const gotyWinners = [
  { year: 2003, slug: "madden-nfl-2004", award: "Spike VGA" },
  { year: 2004, slug: "grand-theft-auto-san-andreas", award: "Spike VGA" },
  { year: 2005, slug: "resident-evil-4", award: "Spike VGA" },
  { year: 2006, slug: "the-elder-scrolls-iv-oblivion", award: "Spike VGA" },
  { year: 2007, slug: "bioshock", award: "Spike VGA" },
  { year: 2008, slug: "grand-theft-auto-iv", award: "Spike VGA" },
  { year: 2009, slug: "uncharted-2-among-thieves", award: "Spike VGA" },
  { year: 2010, slug: "red-dead-redemption", award: "Spike VGA" },
  { year: 2011, slug: "the-elder-scrolls-v-skyrim", award: "Spike VGA" },
  { year: 2012, slug: "the-walking-dead", award: "Spike VGA" },
  { year: 2013, slug: "grand-theft-auto-v", award: "VGX" },
  { year: 2014, slug: "dragon-age-inquisition", award: "The Game Awards" },
  { year: 2015, slug: "the-witcher-3-wild-hunt", award: "The Game Awards" },
  { year: 2016, slug: "overwatch", award: "The Game Awards" },
  { year: 2017, slug: "the-legend-of-zelda-breath-of-the-wild", award: "The Game Awards" },
  { year: 2018, slug: "god-of-war-2", award: "The Game Awards" },
  { year: 2019, slug: "shadows-die-twice", award: "The Game Awards" },
  { year: 2020, slug: "the-last-of-us-part-2", award: "The Game Awards" },
  { year: 2021, slug: "it-takes-two-2", award: "The Game Awards" },
  { year: 2022, slug: "elden-ring", award: "The Game Awards" },
  { year: 2023, slug: "baldurs-gate-3", award: "The Game Awards" },
  { year: 2024, slug: "astro-bot", award: "The Game Awards" },
  { year: 2025, slug: "clair-obscur-expedition-33", award: "The Game Awards" },
] as const satisfies readonly GotyAward[];

const awardsBySlug = new Map<string, GotyAward[]>();
for (const win of gotyWinners) {
  const list = awardsBySlug.get(win.slug);
  if (list) list.push(win);
  else awardsBySlug.set(win.slug, [win]);
}

/** Todos los slugs premiados, sin repetir. Es la base del filtro "solo GOTY". */
export const gotySlugs: readonly string[] = [...awardsBySlug.keys()];

/** Premios de un juego, del más antiguo al más reciente. Vacío si no ganó nada. */
export function getGotyAwards(slug: string): readonly GotyAward[] {
  return awardsBySlug.get(slug) ?? [];
}

export function isGoty(slug: string): boolean {
  return awardsBySlug.has(slug);
}
