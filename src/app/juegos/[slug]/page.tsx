import { Suspense } from "react";
import type { Metadata } from "next";
import { GameDetail } from "@/components/game/game-detail";
import { GameSkeleton } from "@/components/game/game-skeleton";
import { getGame } from "@/lib/rawg/games";
import { gotySlugs } from "@/data/goty";

/**
 * Detalle de un juego.
 *
 * Igual que el catálogo, esta página es **síncrona**: no awaita `params`.
 * Con `cacheComponents` activo, awaitar aquí bloquea el prerender de la ruta
 * entera. La promesa se pasa a `<GameDetail>`, que la resuelve dentro del
 * `<Suspense>`.
 */
export default function GamePage(props: PageProps<"/juegos/[slug]">) {
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<GameSkeleton />}>
        <GameDetail params={props.params} />
      </Suspense>
    </article>
  );
}

/**
 * Título y portada reales, para que compartir el link se vea bien.
 *
 * Vuelve a llamar a `getGame`, pero no es una segunda petición a RAWG: la
 * función es un scope `use cache` y la llamada de `<GameDetail>` para el mismo
 * slug da un acierto de caché.
 *
 * El `title` es solo el nombre del juego porque el layout ya tiene el template
 * `"%s · Game Library"`.
 */
export async function generateMetadata(
  props: PageProps<"/juegos/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const game = await getGame(slug);

  // Sin juego no se inventa nada: el `notFound()` de `<GameDetail>` se encarga
  // del resto y ya inyecta `noindex`.
  if (!game) return { title: "Juego no encontrado" };

  return {
    title: game.name,
    description: resumen(game.synopsis) || `Ficha de ${game.name} en Game Library.`,
    openGraph: {
      title: game.name,
      type: "article",
      images: game.coverUrl ? [{ url: game.coverUrl }] : [],
    },
  };
}

/** Las descripciones largas las corta el buscador igual; mejor cortarlas bien. */
function resumen(synopsis: string, max = 160): string {
  const limpio = synopsis.replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max);
  return `${corte.slice(0, corte.lastIndexOf(" "))}…`;
}

/**
 * Prerenderiza en el build las fichas de los 23 ganadores del GOTY, que serán
 * las más visitadas. El resto de juegos se genera la primera vez que alguien los
 * abre y queda cacheado igual.
 *
 * Con Cache Components esto **no puede devolver un array vacío** o el build
 * falla: es la comprobación con la que Next valida que la ruta no lee
 * `cookies()`, `headers()` ni `searchParams` en tiempo de petición.
 */
export function generateStaticParams() {
  return gotySlugs.map((slug) => ({ slug }));
}
