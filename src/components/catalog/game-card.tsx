import Image from "next/image";
import Link from "next/link";
import { GotyBadge } from "@/components/game/goty-badge";
import { MetacriticScore } from "@/components/game/metacritic-score";
import { formatCommunityRating, formatReleaseYear, splitGenres } from "@/lib/format";
import type { GameWithAwards } from "@/types/game";

/** Más de tres chips de género desbordan la card en la columna estrecha. */
const GENEROS_VISIBLES = 3;

/**
 * Card del catálogo: portada, nombre, año, nota, géneros y el badge de GOTY.
 *
 * Recibe el juego ya enriquecido con sus premios y no consulta nada. Es un
 * Server Component sin estado: el hover es CSS, no `motion`, para no arrastrar
 * un `"use client"` dentro del árbol que se prerenderiza.
 *
 * Toda la card es un solo enlace al detalle, así que dentro no puede haber otro
 * enlace (el link a Metacritic va en la vista de detalle, no aquí).
 */
export function GameCard({ game }: { game: GameWithAwards }) {
  const año = formatReleaseYear(game.released, game.tba);
  const nota = formatCommunityRating(game.rating);
  const { shown: generos, rest: generosRestantes } = splitGenres(
    game.genres,
    GENEROS_VISIBLES,
  );

  return (
    <li className="group">
      <Link
        href={`/juegos/${game.slug}`}
        className="flex h-full flex-col overflow-hidden rounded-xl border border-foreground/10 bg-foreground/5 transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/50"
      >
        <div className="relative aspect-video overflow-hidden bg-foreground/10">
          {game.coverUrl ? (
            /* alt vacío: es decorativa, el <h3> de debajo ya dice qué juego es. */
            <Image
              src={game.coverUrl}
              alt=""
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-foreground/40">
              Sin portada
            </span>
          )}
          <GotyBadge awards={game.awards} className="absolute top-2 left-2" />
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3">
          <h3 className="line-clamp-2 leading-snug font-medium">{game.name}</h3>

          <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/60">
            <span>{año}</span>
            <span aria-hidden="true">·</span>
            {nota ? (
              <span>
                <span aria-hidden="true">★ </span>
                {nota}
                <span className="text-xs"> / 5</span>
                <span className="sr-only"> en RAWG</span>
              </span>
            ) : (
              <span>Sin nota</span>
            )}
            <MetacriticScore score={game.metacritic} />
          </p>

          {generos.length > 0 && (
            <ul className="flex flex-wrap gap-1">
              {generos.map((genero) => (
                <li
                  key={genero.id}
                  className="rounded border border-foreground/15 px-1.5 py-0.5 text-xs text-foreground/70"
                >
                  {genero.name}
                </li>
              ))}
              {generosRestantes > 0 && (
                <li className="px-1 py-0.5 text-xs text-foreground/50">
                  +{generosRestantes}
                </li>
              )}
            </ul>
          )}
        </div>
      </Link>
    </li>
  );
}
