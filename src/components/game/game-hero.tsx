import Image from "next/image";
import { GotyBadge } from "./goty-badge";
import { formatReleaseDate } from "@/lib/format";
import type { GameDetailWithAwards } from "@/types/game";

/**
 * Cabecera de la ficha: portada grande, premios, nombre y fecha.
 *
 * La portada es la imagen más grande y la primera que se ve, o sea el LCP de la
 * página. Por defecto `next/image` carga en diferido, lo cual está bien para lo
 * que hay más abajo y es contraproducente justo aquí: el propio Next avisa en el
 * log cuando detecta que la imagen del LCP se está cargando tarde.
 *
 * `loading="eager"` desactiva ese diferido y `fetchPriority="high"` le pide al
 * navegador que la baje antes que las demás. **No se usa `priority`**: está
 * deprecado desde Next 16. React, además, prelleva por su cuenta las imágenes
 * `eager` al renderizar en el servidor, así que no hace falta `preload`.
 *
 * Los premios ya son reales: salen del dataset local, no de RAWG, que no tiene
 * ningún campo de awards.
 */
export function GameHero({ game }: { game: GameDetailWithAwards }) {
  return (
    <header className="grid gap-6 sm:grid-cols-[minmax(0,320px)_1fr] sm:items-end">
      <div className="relative aspect-video overflow-hidden rounded-xl border border-foreground/10 bg-foreground/5 sm:aspect-[3/4]">
        {game.coverUrl ? (
          /* alt vacío: es decorativa, el <h1> de al lado ya dice qué juego es. */
          <Image
            src={game.coverUrl}
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 640px) 320px, 100vw"
            className="object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-foreground/40">
            Sin portada
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <GotyBadge awards={game.awards} detailed className="self-start" />
        <h1 className="text-3xl leading-tight font-semibold text-balance">
          {game.name}
        </h1>
        <p className="text-sm text-foreground/60">
          {formatReleaseDate(game.released, game.tba)}
        </p>
      </div>
    </header>
  );
}
