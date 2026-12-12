import { MetacriticScore } from "./metacritic-score";
import { formatCommunityRating } from "@/lib/format";
import type { CommunityRatingBucket, GameDetail } from "@/types/game";

/**
 * Calificaciones. Son **dos fuentes, no más**: RAWG solo da Metacritic y su
 * propia comunidad. No hay OpenCritic, IGN ni prensa individual, así que el
 * panel tiene exactamente dos bloques y se mantienen separados: uno va de 0 a
 * 100 y el otro de 0 a 5, y mezclarlos sería inventarse una nota.
 *
 * `esrb_rating` no está aquí a propósito: es clasificación por edad, no una
 * calificación. Vive en `<MetaList>`.
 *
 * Todo es condicional porque casi nada está garantizado: `metacritic` viene
 * `null` en 2 de cada 3 juegos, y en la comunidad **`rating === 0` significa
 * "sin nota"**, no "nota cero" (RAWG devuelve 0 incluso en juegos con reseñas
 * contadas). Si no hay ninguna de las dos, la sección no se renderiza.
 */
export function RatingsPanel({ game }: { game: GameDetail }) {
  const nota = formatCommunityRating(game.rating);
  const hayMetacritic = game.metacritic !== null || game.metacriticPlatforms.length > 0;

  if (!hayMetacritic && !nota) return null;

  return (
    <section className="rounded-xl border border-foreground/10 p-4">
      <h2 className="text-lg font-semibold">Calificaciones</h2>

      {hayMetacritic && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-foreground/70">Metacritic</h3>
            {game.metacritic !== null ? (
              <MetacriticScore score={game.metacritic} className="text-sm" />
            ) : (
              <span className="text-xs text-foreground/40">sin nota global</span>
            )}
          </div>

          {game.metacriticPlatforms.length > 0 && (
            <ul className="mt-2 space-y-1">
              {game.metacriticPlatforms.map((plataforma) => (
                <li
                  key={plataforma.platformId}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="truncate text-foreground/70">{plataforma.name}</span>
                  {plataforma.url ? (
                    <a
                      href={plataforma.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <MetacriticScore score={plataforma.score} />
                      <span className="sr-only">
                        Ver {plataforma.name} en Metacritic
                      </span>
                    </a>
                  ) : (
                    <MetacriticScore score={plataforma.score} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {nota && (
        <div className="mt-5 border-t border-foreground/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-foreground/70">
              Comunidad RAWG
            </h3>
            <p className="text-sm">
              <span className="font-semibold">{nota}</span>
              <span className="text-foreground/50"> / {game.ratingTop}</span>
            </p>
          </div>

          <p className="mt-1 text-xs text-foreground/50">
            {game.ratingsCount.toLocaleString("es")} votos
          </p>

          {game.communityRatings.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {game.communityRatings.map((tramo) => (
                <DistribucionTramo key={tramo.id} tramo={tramo} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** Los títulos de los tramos llegan de RAWG en inglés. */
const TRAMOS: Record<string, string> = {
  exceptional: "Excepcional",
  recommended: "Recomendado",
  meh: "Regular",
  skip: "Mejor no",
};

function DistribucionTramo({ tramo }: { tramo: CommunityRatingBucket }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-2 text-xs">
      <span className="text-foreground/70">{TRAMOS[tramo.title] ?? tramo.title}</span>
      <span className="text-foreground/50">{Math.round(tramo.percent)}%</span>
      <span
        className="col-span-2 h-1.5 overflow-hidden rounded-full bg-foreground/10"
        aria-hidden="true"
      >
        <span
          className="block h-full rounded-full bg-foreground/40"
          style={{ width: `${tramo.percent}%` }}
        />
      </span>
    </li>
  );
}
