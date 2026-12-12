import { formatReleaseDate } from "@/lib/format";
import type { GameDetail } from "@/types/game";

/**
 * Los datos de la ficha: géneros, plataformas, fecha, quién lo hizo, quién lo
 * publicó, la clasificación por edad y la web oficial.
 *
 * **Cada fila se omite si su dato no viene.** No es precaución teórica: de todo
 * lo que trae RAWG, solo `id`, `slug` y `name` son fiables. Hay juegos sin
 * géneros (un 4%), sin ESRB y con `website` vacío —que además RAWG manda como
 * `""`, no como `null`, y el schema ya normaliza—. Pintar "Géneros: —" en media
 * ficha quedaría peor que no pintar la fila.
 *
 * Es un `<dl>` porque es exactamente eso: pares de etiqueta y valor.
 */
export function MetaList({ game }: { game: GameDetail }) {
  const generos = game.genres.map((genero) => genero.name).join(", ");
  const plataformas = game.platforms.map((plataforma) => plataforma.name).join(", ");
  const estudios = game.developers.map((estudio) => estudio.name).join(", ");
  const editoras = game.publishers.map((editora) => editora.name).join(", ");

  return (
    <section className="rounded-xl border border-foreground/10 p-4">
      <h2 className="text-lg font-semibold">Datos</h2>

      <dl className="mt-3 space-y-2.5 text-sm">
        <Dato etiqueta="Géneros" valor={generos} />
        <Dato etiqueta="Plataformas" valor={plataformas} />
        <Dato
          etiqueta="Lanzamiento"
          valor={game.released || game.tba ? formatReleaseDate(game.released, game.tba) : ""}
        />
        <Dato etiqueta="Estudio" valor={estudios} />
        <Dato etiqueta="Distribuidora" valor={editoras} />
        <Dato etiqueta="Edad" valor={game.esrbRating?.name ?? ""} />

        {game.website && (
          <div className="grid grid-cols-[7rem_1fr] gap-x-3">
            <dt className="text-foreground/50">Web oficial</dt>
            <dd className="min-w-0">
              <a
                href={game.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 break-words underline underline-offset-4 hover:text-foreground"
              >
                Visitar
                <span aria-hidden="true">↗</span>
                <span className="sr-only">(se abre en una pestaña nueva)</span>
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  if (!valor) return null;

  return (
    <div className="grid grid-cols-[7rem_1fr] gap-x-3">
      <dt className="text-foreground/50">{etiqueta}</dt>
      <dd className="min-w-0 text-foreground/80">{valor}</dd>
    </div>
  );
}
