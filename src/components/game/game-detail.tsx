import { notFound } from "next/navigation";
import { getGame } from "@/lib/rawg/games";
import { getGotyAwards } from "@/data/goty";
import { GameHero } from "./game-hero";
import { Synopsis } from "./synopsis";
import { RatingsPanel } from "./ratings-panel";
import { MetaList } from "./meta-list";
import type { GameDetailWithAwards } from "@/types/game";

/**
 * Cuerpo del detalle. Es el único sitio que awaita `params`, y por eso vive
 * dentro del `<Suspense>` de la página: awaitarlo arriba bloquearía el prerender
 * de la ruta entera.
 *
 * Aquí también se resuelve el 404. `getGame` devuelve `null` cuando RAWG no
 * conoce el slug —no lanza, porque los errores no sobreviven a `use cache`— y
 * ese `null` se traduce a `notFound()`, que es lo que distingue "este juego no
 * existe" de "algo se rompió" (eso último sube al `error.tsx`).
 */
export async function GameDetail({
  params,
}: Pick<PageProps<"/juegos/[slug]">, "params">) {
  const { slug } = await params;
  const game = await getGame(slug);

  if (!game) notFound();

  // Los premios se buscan por el slug **canónico** de RAWG, no por el de la URL:
  // `/games/{idOrSlug}` también acepta el id numérico, y por ahí entraría un
  // juego cuyo premio no encontraríamos.
  const juego: GameDetailWithAwards = {
    ...game,
    awards: getGotyAwards(game.slug),
  };

  return (
    <>
      <GameHero game={juego} />
      <div className="mt-8 grid gap-8 md:grid-cols-[2fr_1fr]">
        <Synopsis synopsis={juego.synopsis} />
        <div className="space-y-6">
          <RatingsPanel game={juego} />
          <MetaList game={juego} />
        </div>
      </div>
    </>
  );
}
