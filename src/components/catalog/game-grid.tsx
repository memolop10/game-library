import { GameCard } from "./game-card";
import type { GameWithAwards } from "@/types/game";

/**
 * Grilla de resultados del catálogo.
 *
 * Solo mapea: quién decide mostrar `<EmptyState>` cuando no hay nada es
 * `<CatalogResults>`. La grilla tiene que seguir cuadrando con
 * `<ResultsSkeleton>` para que no salte el layout al llegar los datos.
 */
export function GameGrid({ games }: { games: readonly GameWithAwards[] }) {
  return (
    <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </ul>
  );
}
